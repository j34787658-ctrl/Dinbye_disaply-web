import { recipients } from "./rfq.js";
import { drain, configured, launchData } from "./delivery.js";
import { sendMail, report } from "./operations.js";
export const schema62 = [
  "CREATE TABLE IF NOT EXISTS controls62(k TEXT PRIMARY KEY,body TEXT NOT NULL)",
];
export const read62 = async (q, k) =>
  JSON.parse(
    (await q("SELECT body FROM controls62 WHERE k=?", k).first())?.body ||
      "null",
  );
const write = (q, key, obj) =>
  q(
    "INSERT OR REPLACE INTO controls62 VALUES(?,?)",
    key,
    JSON.stringify(obj),
  ).run();
const defaultInbox = "info@dinbyedisplay.com";
function currentRoute(route) {
  return route?.verified64 || route?.to === defaultInbox ? route : null;
}
export async function salesEnv(q, env) {
  const last = await read62(q, "route"),
    active = currentRoute(last);
  return {
    ...env,
    MAIL_FROM: last?.from || env.MAIL_FROM,
    MAIL_TO: active?.to || defaultInbox,
  };
}
const endpoint = (env) => {
  try {
    let u = new URL(env.SITE_ORIGIN);
    if (u.protocol === "https:" && u.href === u.origin + "/") return u.origin;
  } catch {}
  return "";
};
const deployReady = (env) =>
  !!(
    endpoint(env) &&
    /^[0-9a-f]{32}$/i.test(env.DINBYE_CF_ACCOUNT || "") &&
    env.DINBYE_DEPLOY_TOKEN
  );
export const timerCode = `export default {async scheduled(event,env,ctx){
 const u=new URL(env.ORIGIN);
 const res=await fetch(u.origin+"/api/retry-tick",{method:"POST",redirect:"error",headers:{Origin:u.origin,Authorization:"Bearer "+env.SIGNAL}});
 if(!res.ok)throw Error("Dinbye timer "+res.status)
}};`;
export async function deploy62(env, q, digest, fail, request = fetch) {
  if (!deployReady(env))
    fail(409, "请先在 Cloudflare 生产环境配置正式网址、账户 ID 和部署密钥");
  const origin = endpoint(env),
    account = env.DINBYE_CF_ACCOUNT;
  const existing = await read62(q, "worker");
  if (existing && existing.account !== account) fail(409, "账户不匹配");
  if (existing?.active && existing.origin === origin)
    fail(409, "已经部署，暂停后才可重新配置");
  const name =
    existing?.name || "dinbye-retry-" + crypto.randomUUID().slice(0, 13);
  const path =
    "https://api.cloudflare.com/client/v4/accounts/" +
    account +
    "/workers/scripts/" +
    name;
  const secret = crypto.randomUUID() + crypto.randomUUID();
  const hash = await digest(secret);
  const meta = {
    main_module: "timer.mjs",
    compatibility_date: "2026-05-01",
    bindings: [
      { type: "secret_text", name: "SIGNAL", text: secret },
      { type: "plain_text", name: "ORIGIN", text: origin },
    ],
  };
  const form = new FormData();
  form.append(
    "metadata",
    new Blob([JSON.stringify(meta)], { type: "application/json" }),
    "metadata.json",
  );
  form.append(
    "timer.mjs",
    new Blob([timerCode], { type: "application/javascript+module" }),
    "timer.mjs",
  );
  const put = async (url, body, stage) => {
    let res;
    try {
      res = await request(url, {
        method: "PUT",
        headers: {
          Authorization: "Bearer " + env.DINBYE_DEPLOY_TOKEN,
          ...(typeof body === "string"
            ? { "Content-Type": "application/json" }
            : {}),
        },
        redirect: "error",
        signal: AbortSignal.timeout(12000),
        body,
      });
    } catch {}
    if (!res?.ok || !(await res.json().catch(() => null))?.success)
      fail(
        502,
        stage +
          "未成功，请核对账户、Worker 权限及网络。状态 " +
          (res?.status || "未响应"),
      );
  };
  const next = {
    name,
    origin,
    account,
    hash,
    active: false,
    stage: "upload",
    since: new Date().toISOString(),
  };
  // Reserve a unique, server-generated name. Never accept a script name or code from a client.
  if (!existing) {
    const inserted = await q(
      "INSERT OR IGNORE INTO controls62 VALUES('worker',?) RETURNING k",
      JSON.stringify(next),
    ).first();
    if (!inserted) fail(409, "请刷新状态后再试");
  }
  await put(path, form, "上传独立 Worker");
  await write(q, "worker", { ...next, stage: "schedule" });
  await put(
    path + "/schedules",
    JSON.stringify([{ cron: "*/15 * * * *" }]),
    "设置定时任务",
  );
  await write(q, "worker", { ...next, stage: "running", active: true });
}
export async function tick62({
  q,
  env,
  r,
  u,
  digest,
  secretMatch,
  fail,
  json,
}) {
  const a = r.headers.get("Authorization") || "";
  if (!/^Bearer [0-9a-f-]{72}$/.test(a) || u.origin !== endpoint(env))
    fail(403);
  const t = await read62(q, "worker");
  if (
    !t ||
    t.origin !== u.origin ||
    !(await secretMatch(t.hash, await digest(a.slice(7))))
  )
    fail(403);
  if (!t.active) return json();
  const now = Date.now();
  const claim = await q(
    "INSERT INTO controls62 VALUES('last',?) ON CONFLICT(k) DO UPDATE SET body=excluded.body WHERE CAST(body AS INTEGER)<? RETURNING k",
    String(now),
    now - 60000,
  ).first();
  if (!claim) return json();
  let detail,
    ok = false;
  try {
    const e = await salesEnv(q, env);
    if (!configured(e)) detail = "FAILED · mail credentials";
    else {
      detail = "processed " + (await drain(e, q, now));
      ok = true;
    }
  } catch {
    detail = "FAILED · queue";
  }
  const iso = new Date(now).toISOString();
  await q(
    "INSERT OR REPLACE INTO jobs VALUES('mail-retry',?,?)",
    iso,
    detail,
  ).run();
  await write(q, "heartbeat", { at: iso, detail, name: t.name });
  return json({}, ok ? 200 : 503);
}
export async function desk62(
  { q, env, u, r, post, actor, limit, json, fail, digest, secretMatch },
  send = sendMail,
  request = fetch,
) {
  const route = currentRoute(await read62(q, "route")),
    t = await read62(q, "worker"),
    mail = await salesEnv(q, env);
  if (!post) {
    const status = await launchData(q, mail, u),
      pending = await read62(q, "candidate");
    return json({
      from: mail.MAIL_FROM || "",
      to: mail.MAIL_TO || "",
      verified: route?.at,
      hasKey: !!env.RESEND_API_KEY,
      pending:
        pending && pending.v64 && pending.expires > Date.now()
          ? { to: pending.to, from: pending.from }
          : null,
      queue: status.queue,
      worker: t
        ? {
            name: t.name,
            origin: t.origin,
            active: t.active,
            stage: t.stage,
            since: t.since,
          }
        : null,
      origin: endpoint(env),
      ready: deployReady(env),
      beat: await read62(q, "heartbeat"),
      mailReady: configured(mail),
      last: await read62(q, "probe"),
    });
  }
  const x = await r.json();
  let notice;
  if (x.task === "probe") {
    await limit("mail62", 4, 600000);
    const from = String(x.from || "").trim(),
      addresses = recipients(x.to),
      to = addresses.join(",");
    if (!env.RESEND_API_KEY) fail(409, "请先设置 RESEND_API_KEY 并重新部署");
    if (
      !addresses.length ||
      ![from, ...addresses].every(
        (s) =>
          s.length <= 150 && /^[a-z0-9_.+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(s),
      )
    )
      fail(400, "请填写发件和收件邮箱，不加显示名");
    const codes = [];
    let ok = true;
    for (const address of addresses) {
      if (codes.length) await new Promise((done) => setTimeout(done, 610));
      const code = String(
        crypto.getRandomValues(new Uint32Array(1))[0] % 1000000,
      ).padStart(6, "0");
      codes.push(code);
      ok = await send(
        { ...env, MAIL_FROM: from },
        address,
        "Dinbye | Test RFQ · 收件验证",
        "Dinbye test inquiry / 测试询盘\nProduct · E Series V100\nSize · 86 inches\nQuantity · 2\n\n收件验证码 / Verification code: " +
          code +
          "\n请在 10 分钟内在管理后台填写。请勿转发。此邮件没有真实客户资料。",
      );
      if (!ok) break;
    }
    await write(q, "probe", { at: new Date().toISOString(), to, ok });
    if (!ok)
      fail(
        502,
        "服务商未接受测试信，请核对密钥、发件域名与额度。原收件设置保持不变",
      );
    const salt = crypto.randomUUID();
    await write(q, "candidate", {
      v64: true,
      salt,
      hash: await digest(salt + codes.join(",")),
      from,
      to,
      expires: Date.now() + 600000,
      actor,
    });
    notice = "服务商已接受测试询盘，请从收件箱获取验证码";
  } else if (x.task === "confirm") {
    await limit("confirm62", 6, 600000);
    const row = await q(
      "SELECT body FROM controls62 WHERE k='candidate'",
    ).first();
    const c = JSON.parse(row?.body || "null");
    if (
      !c?.v64 ||
      c.actor !== actor ||
      c.expires <= Date.now() ||
      !(await secretMatch(
        c.hash,
        await digest(c.salt + String(x.code || "").trim()),
      ))
    )
      fail(400, "验证码不正确或已过期");
    const claim = await q(
      "DELETE FROM controls62 WHERE k='candidate' AND body=? RETURNING k",
      row.body,
    ).first();
    if (!claim) fail(409, "验证已被更新，请重新测试");
    await write(q, "route", {
      verified64: true,
      from: c.from,
      to: c.to,
      at: new Date().toISOString(),
    });
    notice = "收件已验证，销售通知邮箱已生效";
  } else if (x.task === "reset") {
    await q("DELETE FROM controls62 WHERE k IN ('candidate','route')").run();
    notice = "已恢复默认询盘收件箱 info@dinbyedisplay.com";
  } else if (x.task === "run") {
    await limit("run62", 6, 600000);
    if (!configured(mail)) fail(409, "请先配置通知邮箱");
    notice =
      "本轮检查了 " + (await drain(mail, q)) + " 条到期邮件，结果请查客户询盘";
  } else if (x.task === "deploy") {
    await limit("deploy62", 3, 600000);
    if (
      !configured(mail) ||
      !route?.at ||
      x.confirm !== "DEPLOY" ||
      env.PREVIEW_READONLY === "1"
    )
      fail(409, "请先验证收件并确认部署");
    await deploy62(env, q, digest, fail, request);
    notice = "Worker 和定时任务已创建，请等待首条运行记录";
  } else if (x.task === "pause" || x.task === "resume") {
    if (t?.stage !== "running") fail(409, "尚未完成部署");
    await write(q, "worker", { ...t, active: x.task === "resume" });
    notice =
      x.task === "resume"
        ? "已恢复处理"
        : "已暂停队列处理。Cloudflare 定时触发仍保留";
  } else fail();
  await report(q, actor, "邮件工作台", x.task);
  return json({ notice });
}
