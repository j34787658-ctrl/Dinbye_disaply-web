// Deploy separately as a scheduled Worker. No HTTP handler.
import { maintain, sendMail } from "../src/operations.js";
const to64 = (bytes) => {
  let text = "";
  for (let i = 0; i < bytes.length; i += 16384)
    text += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return btoa(text);
};
export async function seal(data, secret) {
  if (!/^[a-fA-F0-9]{64}$/.test(secret || ""))
    throw Error("Missing or invalid ARCHIVE_KEY");
  const key = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(secret.match(/../g), (s) => parseInt(s, 16)),
    "AES-GCM",
    false,
    ["encrypt"],
  );
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    new TextEncoder().encode(JSON.stringify(data)),
  );
  return JSON.stringify({
    format: "Dinbye-job-1",
    iv: to64(iv),
    data: to64(new Uint8Array(ciphertext)),
  });
}
async function backup(q, env, now) {
  const data = { version: 3, time: now.toISOString() };
  for (const t of [
    "content",
    "leads",
    "follow",
    "views",
    "traffic",
    "messages",
    "rights",
    "subscriptions",
    "consent",
    "erased",
    "missing",
  ])
    data[t] = (await q("SELECT * FROM " + t).all()).results;
  if (new TextEncoder().encode(JSON.stringify(data)).length > 7800000)
    throw Error("Metadata limit reached");
  data.assets = (await q("SELECT id,mime,remote FROM assets").all()).results;
  if (data.assets.length > 60) throw Error("Media count limit reached");
  let total = 0;
  for (const a of data.assets) {
    let bytes;
    if (a.remote) {
      const obj = await env.FILES.get(a.id);
      if (!obj) throw Error("Object unavailable");
      bytes = new Uint8Array(await obj.arrayBuffer());
    } else {
      const row = await q("SELECT data FROM assets WHERE id=?", a.id).first();
      if (!row?.data) throw Error("Asset missing");
      bytes =
        typeof row.data === "string"
          ? Uint8Array.from(atob(row.data), (c) => c.charCodeAt(0))
          : new Uint8Array(row.data);
    }
    total += bytes.byteLength;
    if (total > 8 * 1024 * 1024) throw Error("Media size limit reached");
    a.file = "data:" + a.mime + ";base64," + to64(bytes);
  }
  const sealed = await seal(data, env.ARCHIVE_KEY);
  const day = Math.floor(now.getTime() / 86400000);
  const names = ["daily-" + (day % 7)];
  if (now.getUTCDay() === 0) names.push("weekly-" + (Math.floor(day / 7) % 4));
  if (now.getUTCDate() === 1) names.push("monthly-" + now.getUTCMonth());
  for (const name of names)
    await env.ARCHIVES.put("dinbye/" + name + ".json", sealed, {
      customMetadata: { created: data.time },
    });
  return names.join(", ");
}
export async function run(env, now = new Date()) {
  const db = env.DB,
    q = (sql, ...args) => db.prepare(sql).bind(...args);
  const settings = JSON.parse(
    (
      await q(
        "SELECT body FROM content WHERE kind='options' AND id='main'",
      ).first()
    )?.body || "{}",
  );
  const note = (key, detail) =>
    q(
      "INSERT OR REPLACE INTO jobs VALUES(?,?,?)",
      key,
      now.toISOString(),
      detail,
    ).run();
  if (env.ARCHIVES) {
    try {
      await note("backup", await backup(q, env, now));
    } catch (err) {
      await note("backup", "FAILED · " + err.message.slice(0, 90));
      await sendMail(
        env,
        env.MAIL_TO,
        "Dinbye | Backup failed",
        "Review the scheduled worker and storage bindings.",
      );
      throw err;
    }
  }
  if (env.ALLOW_CLEANUP === "1") await maintain(q, db, env, settings.v3 || {});
  if (env.REMINDERS === "1") {
    const due = await q(
      "SELECT COUNT(*) AS n FROM follow WHERE done=0 AND due<=?",
      now.toISOString().slice(0, 10),
    ).first();
    if (due.n)
      await note(
        "reminder",
        (await sendMail(
          env,
          env.MAIL_TO,
          "Dinbye | Follow-up reminder",
          due.n + " inquiries due or overdue. Open the CRM panel to review.",
        ))
          ? "sent"
          : "failed",
      );
  }
}
export default {
  async scheduled(controller, env) {
    await run(env, new Date(controller.scheduledTime));
  },
};
