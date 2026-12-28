import { sendRFQ } from "./rfq.js";
// The outbox references leads, never stores a second copy of the message or files.
export const schema61 = [
  "CREATE TABLE IF NOT EXISTS installed61(version INTEGER PRIMARY KEY)",
  "CREATE TABLE IF NOT EXISTS submitted61(ticket TEXT PRIMARY KEY, id TEXT, until INTEGER, outcome TEXT)",
  "CREATE INDEX IF NOT EXISTS expires61 ON submitted61(until)",
  "CREATE TABLE IF NOT EXISTS mail61(id TEXT PRIMARY KEY, attempts INTEGER, due INTEGER, state TEXT, owner TEXT, followDate TEXT)",
  "CREATE INDEX IF NOT EXISTS pending61 ON mail61(state,due)",
  "CREATE TRIGGER IF NOT EXISTS forget61 AFTER DELETE ON leads BEGIN DELETE FROM mail61 WHERE id=OLD.id; DELETE FROM submitted61 WHERE id=OLD.id; END",
];
export const configured = (e) =>
  !!(e.MAIL_FROM && e.MAIL_TO && e.RESEND_API_KEY);
export async function sendRetry(env, q, id, now = Date.now(), sender = fetch) {
  if (!configured(env)) return;
  const claim = await q(
    "UPDATE mail61 SET state='sending',due=?,attempts=attempts+1 WHERE id=? AND state IN ('pending','sending') AND due<=? RETURNING attempts,owner,followDate",
    now + 180000,
    id,
    now,
  ).first();
  if (!claim) return;
  const item = await q(
    "SELECT created,body,attachment FROM leads WHERE id=?",
    id,
  ).first();
  if (!item) {
    await q("DELETE FROM mail61 WHERE id=?", id).run();
    return;
  }
  let status = 0,
    info = "";
  if (claim.attempts <= 4)
    try {
      const result = await sendRFQ(
        env,
        q,
        id,
        item,
        claim,
        sender,
        "dinbye-rfq/" + id,
      );
      status = result.status;
      info = result.detail || "";
    } catch {}
  const ok = status >= 200 && status < 300;
  const retry =
    !ok &&
    claim.attempts < 4 &&
    (!status || status === 408 || status === 429 || status >= 500);
  const state = ok ? "accepted" : retry ? "pending" : "failed";
  const detail = ok
    ? "邮件 已接受" + info
    : retry
      ? "邮件 待重试"
      : "邮件 失败，请核实后重发";
  await q(
    "UPDATE mail61 SET state=?,due=? WHERE id=? AND attempts=? AND state='sending'",
    state,
    now + ([0, 60000, 900000, 3600000][claim.attempts] || 0),
    id,
    claim.attempts,
  ).run();
  await q(
    "UPDATE leads SET notify=(CASE WHEN notify LIKE 'CRM%' THEN substr(notify,1,instr(notify||' / ',' / ')-1)||' / ' ELSE '' END)||? WHERE id=? AND EXISTS(SELECT 1 FROM mail61 WHERE id=? AND state=? AND attempts=?)",
    detail + " · " + claim.attempts + (status ? " · HTTP " + status : ""),
    id,
    id,
    state,
    claim.attempts,
  ).run();
  return state;
}
export async function drain(env, q, now = Date.now(), sender = fetch) {
  if (!configured(env)) return 0;
  const list = (
    await q(
      "SELECT id FROM mail61 WHERE state IN ('pending','sending') AND due<=? ORDER BY due LIMIT 3",
      now,
    ).all()
  ).results;
  for (const a of list) await sendRetry(env, q, a.id, now, sender);
  return list.length;
}
export async function launchData(q, env, u) {
  const now = Date.now(),
    cfg = env.SITE_ORIGIN || "";
  let canonical = "";
  try {
    const x = new URL(cfg);
    if (x.protocol === "https:" && x.href === x.origin + "/")
      canonical = x.origin;
  } catch {}
  const host = canonical && new URL(canonical).hostname;
  const queue = await q(
    "SELECT COUNT(CASE WHEN state IN ('pending','sending') THEN 1 END) waiting,COUNT(CASE WHEN state='failed' THEN 1 END) failed,COUNT(CASE WHEN state='accepted' THEN 1 END) accepted FROM mail61",
  ).first();
  const leads = await q(
    "SELECT COUNT(CASE WHEN stage='new' AND created<=? THEN 1 END) late,COUNT(CASE WHEN notify='未配置通知' THEN 1 END) silent FROM leads",
    new Date(now - 86400000).toISOString(),
  ).first();
  const jobs = (await q("SELECT key,at,detail FROM jobs").all()).results;
  return {
    site: u.origin,
    canonical,
    domain:
      !!host &&
      !/(^|\.)(pages\.dev|workers\.dev|localhost|example\.(org|com|net)|invalid)$/.test(
        host,
      ) &&
      !host.startsWith("127."),
    queue,
    leads,
    jobs,
    from: !!env.MAIL_FROM,
    to: !!env.MAIL_TO,
    key: !!env.RESEND_API_KEY,
    ack: env.ACK_MAIL === "1",
    crm: !!env.CRM_WEBHOOK,
    preview: env.PREVIEW_READONLY === "1",
  };
}
