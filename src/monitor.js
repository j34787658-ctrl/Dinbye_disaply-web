// Shared between Pages and the independent scheduled observer. No browser credentials.
import { report, sendMail } from "./operations.js";
export const schema63 = [
  "CREATE TABLE IF NOT EXISTS monitor63(key TEXT PRIMARY KEY,value TEXT NOT NULL)",
  "CREATE TABLE IF NOT EXISTS incident63(id INTEGER PRIMARY KEY AUTOINCREMENT,at TEXT NOT NULL,level TEXT,kind TEXT,detail TEXT,ray TEXT,delivery TEXT,ack TEXT)",
  "CREATE INDEX IF NOT EXISTS incident63_time ON incident63(at)",
];
export const get63 = async (q, k) =>
  (await q("SELECT value FROM monitor63 WHERE key=?", k).first())?.value;
export const set63 = (q, k, v) =>
  q(
    "INSERT INTO monitor63(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
    k,
    v,
  ).run();
export const iso63 = () => new Date().toISOString();
function weKey(env) {
  const x = String(env.WECOM_WEBHOOK || "");
  return /^https:\/\/qyapi\.weixin\.qq\.com\/cgi-bin\/webhook\/send\?key=[a-z0-9_-]{12,120}$/i.test(
    x,
  )
    ? x
    : "";
}
export function channels63(env) {
  return {
    mail: !!(
      env.RESEND_API_KEY &&
      env.MAIL_FROM &&
      (env.SECURITY_TO || env.MAIL_TO)
    ),
    wecom: !!weKey(env),
    enabled: env.SECURITY_ALERT === "1" || env.LOGIN_ALERT === "1",
    signin: env.LOGIN_ALERT === "1",
  };
}
async function wecom(env, text) {
  try {
    const reply = await fetch(weKey(env), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        msgtype: "text",
        text: { content: text.slice(0, 560) },
      }),
      redirect: "error",
      signal: AbortSignal.timeout(7000),
    });
    return reply.ok && (await reply.json()).errcode === 0;
  } catch {
    return false;
  }
}
export async function deliver63(env, kind, detail, level, test = false) {
  const opts = channels63(env);
  if (!test && !opts.enabled) return "未开启";
  const subject =
    "Dinbye | " +
    ({ high: "紧急", warn: "注意", info: "通知" }[level] || "安全") +
    " · " +
    kind;
  const msg = [
    subject,
    env.SITE_ORIGIN || "Dinbye",
    detail,
    iso63(),
    "请登录安全监控中心核实。",
  ].join("\n");
  const [mail, wx] = await Promise.all([
    opts.mail
      ? sendMail(env, env.SECURITY_TO || env.MAIL_TO, subject, msg)
      : null,
    opts.wecom ? wecom(env, msg) : null,
  ]);
  const flag = (v) => (v === null ? "未配置" : v ? "已接受" : "失败");
  return "邮件" + flag(mail) + " · 企微" + flag(wx);
}
export async function signal63(
  q,
  env,
  kind,
  detail,
  level = "warn",
  request,
  test = false,
) {
  const ray = (request?.headers.get("CF-Ray") || "").slice(0, 60);
  const row = await q(
    "INSERT INTO incident63(at,level,kind,detail,ray,delivery) VALUES(?,?,?,?,?,'处理中') RETURNING id",
    iso63(),
    level,
    kind,
    String(detail).slice(0, 250),
    ray,
  ).first();
  const delivery = await deliver63(env, kind, detail, level, test);
  await q(
    "UPDATE incident63 SET delivery=? WHERE id=?",
    delivery,
    row.id,
  ).run();
  return delivery;
}
const getJSON = async (q, key) => JSON.parse((await get63(q, key)) || "null");
export async function monitorApi({
  q,
  env,
  r,
  actor,
  post,
  fail,
  json,
  limit,
  db,
}) {
  const now = Date.now(),
    cutoff = new Date(now - 86400000).toISOString();
  if (!post) {
    const url = new URL(r.url);
    const before =
      Number(url.searchParams.get("before")) || Number.MAX_SAFE_INTEGER;
    const filter = url.searchParams.get("filter") || "all";
    const clause = {
      all: "",
      high: " AND level='high'",
      open: " AND level!='info' AND ack IS NULL",
      failed: " AND delivery LIKE '%失败%'",
    }[filter];
    if (typeof clause !== "string" || !Number.isSafeInteger(before)) fail();
    const [rows, open, activity, stats, backup] = await db.batch([
      q(
        "SELECT * FROM incident63 WHERE id<?" +
          clause +
          " ORDER BY id DESC LIMIT 41",
        before,
      ),
      q(
        "SELECT count(*) n FROM incident63 WHERE level!='info' AND ack IS NULL",
      ),
      q(
        "SELECT at,event,actor,detail FROM audit WHERE event IN ('登录失败','动态验证失败','登录成功','再次验证失败','再次验证成功') ORDER BY id DESC LIMIT 10",
      ),
      q(
        "SELECT substr(at,1,13) hour,event,count(*) n FROM audit WHERE at>=? AND event IN ('登录失败','动态验证失败','登录成功','完成 files') GROUP BY hour,event",
        cutoff,
      ),
      q("SELECT at,detail FROM jobs WHERE key='backup'"),
    ]);
    const [paused, probe, approved] = await Promise.all([
      get63(q, "maintenance"),
      getJSON(q, "probe"),
      get63(q, "approved"),
    ]);
    return json({
      time: now,
      items: rows.results.slice(0, 40),
      more: rows.results.length > 40,
      open: open.results[0].n,
      activity: activity.results,
      stats: stats.results,
      backup: backup.results[0] || null,
      paused: paused === "on",
      probe,
      approved,
      channels: channels63(env),
      mfa: ["admin", "all"].includes(env.REQUIRE_OTP),
    });
  }
  const input = await r.json().catch(() => null);
  if (!input || typeof input.op !== "string") fail();
  if (input.op === "probe-test") {
    await limit("probe-test", 3, 600000);
    const probe = await getJSON(q, "probe");
    if (!probe || now - probe.at > 180000)
      fail(409, "监测任务尚未连接，请先核对部署");
    await set63(q, "test-until", String(now + 300000));
    await report(q, actor, "请求监测任务测试");
    return json({ message: "已排队，下次定时检查后请核对安全事件和收件箱。" });
  }
  if (input.op === "test") {
    await limit("security-test", 3, 600000);
    return json({
      message: await signal63(
        q,
        env,
        "测试通知",
        "请确认手机和邮箱收到此消息。",
        "info",
        r,
        true,
      ),
    });
  }
  if (input.op === "ack" && Number.isSafeInteger(input.id)) {
    const found = await q(
      "UPDATE incident63 SET ack=? WHERE id=? AND ack IS NULL RETURNING id",
      actor + " · " + iso63(),
      input.id,
    ).first();
    if (!found) fail(409, "记录已处理或已清理");
    await report(q, actor, "确认安全事件", String(input.id));
    return json({ message: "已标记为已核查" });
  }
  if (input.op === "pause" && typeof input.value === "boolean") {
    const value = input.value ? "on" : "off";
    await set63(q, "maintenance", value);
    const label = input.value ? "开启维护" : "恢复网站";
    await report(q, actor, label);
    await signal63(q, env, label, actor, "warn", r);
    return json({ message: label + "成功" });
  }
  if (input.op === "approve") {
    const probe = await getJSON(q, "probe");
    if (
      !probe?.hash ||
      input.hash !== probe.hash ||
      now - probe.at > 180000 ||
      (await get63(q, "maintenance")) === "on"
    )
      fail(409, "首页样本过期或已变化，请先刷新监控数据");
    await set63(q, "approved", probe.hash);
    await report(q, actor, "更新首页基准", probe.hash);
    await signal63(q, env, "更新首页基准", actor, "warn", r);
    return json({ message: "已保存该次首页 HTML 的 SHA-256 基准" });
  }
  if (input.op === "evidence") {
    await limit("security-export", 6, 600000);
    const days = Number(input.days);
    if (![1, 7, 30].includes(days)) fail();
    const start = new Date(now - days * 86400000).toISOString();
    const batch = await db.batch(
      ["incident63", "audit"].map((t) =>
        q(
          "SELECT * FROM " + t + " WHERE at>=? ORDER BY id DESC LIMIT 2001",
          start,
        ),
      ),
    );
    await report(q, actor, "导出安全记录", days + " 天");
    await signal63(
      q,
      env,
      "导出安全记录",
      actor + " · " + days + " 天",
      "warn",
      r,
    );
    return json({
      site: new URL(r.url).hostname,
      version: "6.3.0",
      from: start,
      until: iso63(),
      limitPerTable: 2000,
      truncated: batch.some((x) => x.results.length > 2000),
      events: batch[0].results.slice(0, 2000),
      audit: batch[1].results.slice(0, 2000),
      probe: await getJSON(q, "probe"),
    });
  }
  fail(400, "无效的安全操作");
}
// No passwords, OTP seeds, or password-derived material in the comparison.
export async function policy63(q, env, members, r) {
  const signature = JSON.stringify([
    members.map((x) => [x.name, x.role, !!x.otp]).sort(),
    env.REQUIRE_OTP || "",
    !!env.ACCESS_AUD,
    env.ADMIN_HOSTS || "",
    env.LOGIN_TURNSTILE === "1",
  ]);
  const old = await get63(q, "policy");
  if (old === signature) return;
  await set63(q, "policy", signature);
  if (old)
    await signal63(
      q,
      env,
      "后台权限配置变化",
      "账号、角色、验证方式或管理域名配置有变化，请核对最近部署。",
      "high",
      r,
    );
}
