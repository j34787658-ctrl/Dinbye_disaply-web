import { createRemoteJWKSet, jwtVerify } from "./access-lib.js";
import { report, sendMail, verifyOtp } from "./operations.js";
import { staff } from "./services.js";
import { entry, previewPaths } from "./entry.js";
import { signal63 } from "./monitor.js";
export const securitySchema = [
  "CREATE TABLE IF NOT EXISTS guard6(id TEXT PRIMARY KEY, seen INTEGER NOT NULL, proof INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS file6(id TEXT PRIMARY KEY, size INTEGER, status TEXT, at TEXT)",
  "CREATE TABLE IF NOT EXISTS switches6(id TEXT PRIMARY KEY, value TEXT)",
  "CREATE INDEX IF NOT EXISTS audit_recent ON audit(at,event)",
  "CREATE TABLE IF NOT EXISTS v6installed(version INTEGER PRIMARY KEY)",
];
const publicRoutes = new Set(
  [
    "retry-tick",
    "catalog",
    "choice",
    "confirm",
    "rights",
    "visit",
    "chat",
    "quote",
  ].map((s) => "/api/" + s),
);
let jwks, issuer;
export async function access(env, r, p, u, fail) {
  const privateRoute =
    [entry, entry + "/edit", entry + "/login", ...previewPaths].includes(p) ||
    (p.startsWith("/api/") && !publicRoutes.has(p));
  if (env.PREVIEW_READONLY === "1" && (privateRoute || r.method === "POST"))
    fail(403, "只读预览环境", "Read-only preview.");
  if (!privateRoute) return;
  if (
    env.ADMIN_HOSTS &&
    !env.ADMIN_HOSTS.toLowerCase()
      .split(",")
      .map((x) => x.trim())
      .includes(u.hostname)
  )
    fail(403, "请从正式管理域名访问");
  if (!env.ACCESS_TEAM && !env.ACCESS_AUD) return;
  const jwt = r.headers.get("Cf-Access-Jwt-Assertion");
  if (!/^[a-z0-9-]+$/.test(env.ACCESS_TEAM || "") || !env.ACCESS_AUD)
    fail(503, "请核对 Access 团队名称与 AUD");
  if (!jwt) fail(403, "请先通过 Cloudflare Access 验证");
  const iss = "https://" + env.ACCESS_TEAM + ".cloudflareaccess.com";
  if (!jwks || issuer !== iss) {
    issuer = iss;
    jwks = createRemoteJWKSet(new URL(iss + "/cdn-cgi/access/certs"));
  }
  try {
    const { payload } = await jwtVerify(jwt, jwks, {
      issuer: iss,
      audience: env.ACCESS_AUD,
      algorithms: ["RS256"],
      requiredClaims: ["exp", "iat", "sub"],
    });
    if (!payload.email) throw Error();
    return payload.sub;
  } catch {
    fail(403, "Access 身份未通过，请重新登录");
  }
}
export function mode(env) {
  return env.ATTACHMENT_MODE === "off"
    ? "off"
    : env.SCANNER
      ? "scan"
      : env.ATTACHMENT_MODE === "basic"
        ? "basic"
        : "off";
}
export async function enabled(env, q) {
  return (
    mode(env) !== "off" &&
    (await q("SELECT value FROM switches6 WHERE id='uploads'").first())
      ?.value !== "off"
  );
}
export async function scan(env, mime, buf) {
  try {
    let res = await env.SCANNER.fetch("https://scanner.internal/scan", {
      method: "POST",
      headers: { "Content-Type": mime },
      body: buf,
      signal: AbortSignal.timeout(8500),
    });
    if (!res.ok) return "pending";
    const v = await res.json();
    return v.clean === true
      ? "clean"
      : v.clean === false
        ? "blocked"
        : "pending";
  } catch {
    return "pending";
  }
}
export async function alert6(q, env, kind, detail, request) {
  const id = "alert6:" + kind + ":" + Math.floor(Date.now() / 900000);
  const send = await q(
    "INSERT OR IGNORE INTO limits VALUES(?,1,?) RETURNING n",
    id,
    Date.now() + 900000,
  ).first();
  if (!send) return;
  await report(q, "系统", "提醒 " + kind, detail);
  const critical =
    ["登录异常", "备份异常", "restore", "delete", "upload-policy"].includes(
      kind,
    ) || detail.includes("15 次");
  await signal63(q, env, kind, detail, critical ? "high" : "warn", request);
}
export const idle = 1800000;
export async function trackLogin(
  q,
  env,
  device,
  region,
  actor,
  hash,
  waitUntil,
  request,
) {
  const key = "known:" + (await hash(JSON.stringify([actor, device, region])));
  const seen = await q(
    "SELECT n FROM limits WHERE id=? AND expires>?",
    key,
    Date.now(),
  ).first();
  await q(
    "INSERT OR REPLACE INTO limits VALUES(?,1,?)",
    key,
    Date.now() + 30 * 86400000,
  ).run();
  if (env.BACKUP_ALERT === "1") {
    const prior = await q(
      "SELECT at,detail FROM jobs WHERE key='backup'",
    ).first();
    if (
      !prior ||
      prior.detail.startsWith("FAILED") ||
      Date.now() - Date.parse(prior.at) > 36 * 3600000
    )
      waitUntil(
        alert6(
          q,
          env,
          "备份异常",
          "登录检查未找到 36 小时内成功的维护归档，请检查任务和存储容量",
        ),
      );
  }
  if (!seen)
    waitUntil(alert6(q, env, "新设备或地区", actor + " / " + region, request));
}
export async function police({
  q,
  env,
  r,
  p,
  actor,
  role,
  sid,
  fail,
  json,
  post,
  member,
  limit,
  secretMatch,
  db,
  waitUntil,
  ctx,
}) {
  const now = Date.now(),
    row = await q("SELECT seen,proof FROM guard6 WHERE id=?", sid).first();
  if (!member || !row || row.seen <= now - idle) {
    await db.batch([
      q("DELETE FROM team_sessions WHERE id=?", sid),
      q("DELETE FROM guard6 WHERE id=?", sid),
      q("DELETE FROM devices WHERE id=?", sid),
    ]);
    fail(401, "登录已过期，请重新登录");
  }
  if (
    ![
      "/api/monitor",
      "/api/visual-access",
      "/api/thread",
      "/api/rooms",
      "/api/session-status",
    ].includes(p) &&
    now - row.seen > 15000
  )
    await q("UPDATE guard6 SET seen=max(seen,?) WHERE id=?", now, sid).run();
  if (p === "/api/session-status")
    return json({ left: Math.max(0, row.seen + idle - now) });
  if (post && p === "/api/pulse") return json({ ok: true });
  if (post && p === "/api/reauth") {
    await limit("step", 6, 600000);
    const x = await r.json();
    try {
      if (
        !(await secretMatch(
          String(x.password || "").slice(0, 512),
          member.password,
        ))
      )
        fail(403, "密码不正确");
      await verifyOtp(member.otp, x.otp, actor, q, fail);
    } catch (e) {
      await report(q, actor, "再次验证失败");
      throw e;
    }
    await q("UPDATE guard6 SET proof=? WHERE id=?", now + 180000, sid).run();
    await report(q, actor, "再次验证成功", "3 分钟有效");
    return json({ ok: true });
  }
  const admin = role === "admin";
  if (
    [
      "/api/monitor",
      "/api/guard",
      "/api/upload-policy",
      "/api/revoke-others",
      "/api/rescan",
      "/api/export-log",
      "/api/mail-test",
    ].includes(p) &&
    !admin
  )
    fail(403, "需要管理员权限");
  const readBody =
    post &&
    ["/api/save", "/api/lead", "/api/manage-request", "/api/crm"].includes(p);
  const b = readBody ? await r.clone().json() : {};
  const action = p.slice(5).split("/")[0];
  let policyChanged = false;
  if (
    action === "save" &&
    admin &&
    b?.kind === "options" &&
    Array.isArray(b.items)
  ) {
    const previous = JSON.parse(
      (
        await q(
          "SELECT body FROM content WHERE kind='options' AND id='main'",
        ).first()
      )?.body || "{}",
    );
    const old = previous.v3 || {};
    policyChanged =
      b.items.some((x) =>
        ["operator", "support"].some(
          (k) => (x?.showcase?.[k] || "") !== (previous.showcase?.[k] || ""),
        ),
      ) ||
      b.items.some((x) =>
        [
          "privacyEmail",
          "controller",
          "address",
          "leadDays",
          "chatDays",
          "requestDays",
          "logDays",
          "ga",
          "gtm",
          "ads",
          "pixel",
        ].some((k) => String(x?.v3?.[k] || "") !== String(old[k] || "")),
      );
  }
  const sensitive =
    (post && ["workspace", "dispatch", "monitor"].includes(action)) ||
    policyChanged ||
    [
      "export",
      "restore",
      "cleanup",
      "import-asset",
      "upload-policy",
      "export-log",
      "revoke-others",
      "delete",
      "rescan",
      "mail-test",
      "resend",
    ].includes(action) ||
    (action === "lead" && b?.remove) ||
    (action === "save" && b?.kind === "settings") ||
    action === "manage-request" ||
    (action === "crm" && post);
  if (
    sensitive &&
    (admin || (role === "editor" && ["save", "delete"].includes(action)))
  ) {
    if (row.proof <= now)
      return json(
        { error: "请再次验证身份", otp: !!member.otp, step: true },
        428,
      );
  }
  if (
    (post && !["thread", "pulse", "chat", "visual"].includes(action)) ||
    ["export", "files", "privacy-admin"].includes(action)
  ) {
    ctx.log6 = {
      q,
      actor,
      action,
      sensitive,
      detail:
        action === "files"
          ? p.split("/").pop()
          : ["settings", "products", "posts", "options"].includes(b?.kind)
            ? b.kind
            : "",
    };
  }
  if (p === "/api/guard" && !post) {
    const since = new Date(now - 86400000).toISOString();
    const [totals, counts, recent, queue, jobs] = await db.batch([
      q(
        "SELECT COUNT(*) n,COALESCE(SUM(COALESCE(f.size,length(a.data),0)),0) bytes,COUNT(CASE WHEN f.size IS NULL AND a.remote=1 THEN 1 END) unknown FROM assets a LEFT JOIN file6 f ON a.id=f.id",
      ),
      q(
        "SELECT event,count(*) n FROM audit WHERE at>=? GROUP BY event ORDER BY n DESC LIMIT 100",
        since,
      ),
      q(
        "SELECT at,event,detail FROM audit WHERE event LIKE '提醒 %' ORDER BY id DESC LIMIT 10",
      ),
      q(
        "SELECT f.id,f.at,f.status FROM file6 f JOIN assets a ON a.id=f.id WHERE status IN ('pending','blocked') ORDER BY f.at LIMIT 50",
      ),
      q("SELECT * FROM jobs"),
    ]);
    const members = staff(env);
    return json({
      totals: totals.results[0],
      events: Object.fromEntries(counts.results.map((x) => [x.event, x.n])),
      recent: recent.results,
      queue: queue.results,
      jobs: jobs.results,
      access: !!(env.ACCESS_AUD && env.ACCESS_TEAM),
      hosts: !!env.ADMIN_HOSTS,
      active: await enabled(env, q),
      mode: mode(env),
      turnstile: !!(env.TURNSTILE_SECRET && env.TURNSTILE_SITE_KEY),
      loginCheck: env.LOGIN_TURNSTILE === "1",
      members: members.map((x) => ({
        name: x.name,
        role: x.role,
        mfa: !!x.otp,
      })),
      enforce: env.REQUIRE_OTP || "optional",
      alerts: env.LOGIN_ALERT === "1" || env.SECURITY_ALERT === "1",
      mail: !!(
        env.MAIL_FROM &&
        (env.SECURITY_TO || env.MAIL_TO) &&
        env.RESEND_API_KEY
      ),
    });
  }
  if (!post) return;
  if (p === "/api/mail-test") {
    await limit("mailtest", 3, 600000);
    if (
      !(await sendMail(
        env,
        env.SECURITY_TO || env.MAIL_TO,
        "Dinbye | Security test",
        "This is a test from your Dinbye security center.",
      ))
    )
      fail(503, "邮件服务未接受，请检查发件域名及收件配置");
    return json({ ok: true });
  }
  if (p === "/api/upload-policy") {
    const x = await r.json();
    if (!["off", "on"].includes(x.value)) fail();
    if (x.value === "on" && mode(env) === "off")
      fail(409, "请先绑定扫描服务或确认附件策略");
    await q(
      "INSERT OR REPLACE INTO switches6 VALUES('uploads',?)",
      x.value,
    ).run();
    return json({ ok: true });
  }
  if (p === "/api/revoke-others") {
    await db.batch(
      ["guard6", "devices", "team_sessions"].map((t) =>
        q("DELETE FROM " + t + " WHERE id<>?", sid),
      ),
    );
    return json({ ok: true });
  }
  if (p === "/api/export-log") {
    await report(q, actor, "申请导出客户数据");
    return json({ ok: true });
  }
}
export async function outcome(ctx, response) {
  const x = ctx.log6;
  if (!x) return;
  const { q, actor, action, detail } = x,
    ok = response.ok;
  try {
    await report(
      q,
      actor,
      (ok ? "完成 " : "失败 ") + action,
      detail + " " + response.status,
    );
    if (
      ok &&
      x.sensitive &&
      action !== "import-asset" &&
      action !== "monitor" &&
      action !== "mail-test"
    )
      ctx.waitUntil(
        alert6(q, ctx.env, action, actor + " / " + action, ctx.request63),
      );
    if (ok && action === "files") {
      const a = await q(
        "SELECT count(*) n FROM audit WHERE actor=? AND event='完成 files' AND at>=?",
        actor,
        new Date(Date.now() - 600000).toISOString(),
      ).first();
      if (a.n >= 15)
        ctx.waitUntil(
          alert6(
            q,
            ctx.env,
            "密集下载",
            actor + " / 10 分钟内至少 15 次私有文件读取，含备份",
          ),
        );
    }
  } catch {
    console.error("Audit unavailable");
  }
}
