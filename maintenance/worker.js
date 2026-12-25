// Deploy separately as a scheduled Worker. No HTTP handler.
import { salesEnv, read62 } from "../src/dispatch.js";
import { drain, configured } from "../src/delivery.js";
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
async function readAsset(a, q, env) {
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
  return bytes;
}
async function hash(v) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(v)),
    ),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
}
async function backup(q, env, now) {
  const split = env.ARCHIVE_MODE === "parts";
  if (!/^[a-fA-F0-9]{64}$/.test(env.ARCHIVE_KEY || ""))
    throw Error("Check ARCHIVE_KEY");
  const blocked = await q(
    "SELECT COUNT(*) n FROM assets a JOIN file6 f ON a.id=f.id WHERE f.status IN ('blocked','pending')",
  ).first();
  if (blocked.n) throw Error("Review quarantined files before backup");
  let generation, files;
  const assetSQL =
    "SELECT a.id,a.mime,a.remote,COALESCE(f.at,'legacy') stamp,b.part,b.stamp previous FROM assets a LEFT JOIN file6 f ON a.id=f.id LEFT JOIN archive6 b ON a.id=b.id ORDER BY a.id";
  if (split) {
    await q(
      "CREATE TABLE IF NOT EXISTS archive6(id TEXT PRIMARY KEY,stamp TEXT,part TEXT)",
    ).run();
    generation = await hash(
      "Dinbye:archive:" +
        env.ARCHIVE_KEY +
        ":" +
        (env.ARCHIVE_GENERATION || "1"),
    );
    const todo = (await q(assetSQL).all()).results.filter(
      (a) => !a.part || generation + a.stamp !== a.previous,
    );
    for (const a of todo.slice(0, 6)) {
      const bytes = await readAsset(a, q, env);
      const encrypted = await seal(
        {
          id: a.id,
          mime: a.mime,
          file: "data:" + a.mime + ";base64," + to64(bytes),
        },
        env.ARCHIVE_KEY,
      );
      const part = (await hash(encrypted)) + ".json";
      await env.ARCHIVES.put("dinbye/parts/" + part, encrypted);
      await q(
        "INSERT OR REPLACE INTO archive6 VALUES(?,?,?)",
        a.id,
        generation + a.stamp,
        part,
      ).run();
    }
    if (todo.length > 6)
      return "PENDING · " + (todo.length - 6) + " files left";
  }

  const data = { version: 3, time: now.toISOString() };
  const tables = [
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
  ];
  const sql = [
    ...tables.map((t) => "SELECT * FROM " + t),
    split ? assetSQL : "SELECT id,mime,remote FROM assets",
    "SELECT COUNT(*) n FROM assets a JOIN file6 f ON a.id=f.id WHERE f.status IN ('blocked','pending')",
  ];
  const result = env.DB.batch
    ? await env.DB.batch(sql.map((stmt) => q(stmt)))
    : await Promise.all(sql.map((stmt) => q(stmt).all()));
  if (result.pop().results[0].n)
    throw Error("Review quarantined files before backup");
  files = result.pop().results;
  tables.forEach((t, i) => (data[t] = result[i].results));
  if (
    split &&
    files.some((a) => !a.part || generation + a.stamp !== a.previous)
  )
    return "PENDING · content changed";
  data.assets = files.map(({ id, mime, remote, part }) => ({
    id,
    mime,
    remote,
    part,
  }));
  if (split) data.parts = true;
  if (new TextEncoder().encode(JSON.stringify(data)).length > 7800000)
    throw Error("Metadata limit reached");
  if (!split) {
    if (data.assets.length > 60) throw Error("Media count limit reached");
    let total = 0;
    for (const a of data.assets) {
      const bytes = await readAsset(a, q, env);
      total += bytes.byteLength;
      if (total > 8 * 1024 * 1024) throw Error("Media size limit reached");
      a.file = "data:" + a.mime + ";base64," + to64(bytes);
    }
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
  return names.join(", ") + (split ? " · parts " + files.length : "");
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
  const job = (key) => q("SELECT at,detail FROM jobs WHERE key=?", key).first();
  const today = now.toISOString().slice(0, 10);
  const sameDate = (x) => x?.at?.slice(0, 10) === today;
  const daily = env.ARCHIVE_MODE === "parts";
  if (env.SITE_URL) {
    const url = new URL(env.SITE_URL);
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    )
      throw Error("Use an HTTPS site origin");
    const before = await job("site");
    try {
      const start = Date.now(),
        response = await fetch(url, {
          method: "HEAD",
          redirect: "manual",
          signal: AbortSignal.timeout(8000),
        });
      if (!response.ok) throw Error("status " + response.status);
      await note("site", response.status + " · " + (Date.now() - start) + "ms");
    } catch {
      await note("site", "FAILED · homepage check");
      if (!before?.detail.startsWith("FAILED"))
        await sendMail(
          env,
          env.MAIL_TO,
          "Dinbye | Homepage check failed",
          "Please review the site URL and availability.",
        );
    }
  }
  if (env.RETRY_MAIL === "1") {
    try {
      const timer = await read62(q, "worker");
      const sales = await salesEnv(q, env);
      if (timer?.stage === "running") {
        /* Dedicated timer owns the queue, including pause/resume. */
      } else if (!configured(sales))
        await note("mail-retry", "FAILED · missing mail settings");
      else {
        const sent = await drain(sales, q, now.getTime());
        await note("mail-retry", "processed " + sent);
      }
    } catch {
      await note("mail-retry", "FAILED · check database and deployment");
    }
  }
  const prior = await job("backup");
  if (daily && sameDate(prior) && !prior.detail.startsWith("FAILED")) return;
  if (env.ARCHIVES) {
    try {
      const status = await backup(q, env, now);
      if (status.startsWith("PENDING")) {
        await note("progress", status);
        if (
          (!prior || now - Date.parse(prior.at) > 129600000) &&
          !sameDate(await job("delay"))
        ) {
          await note("delay", "No recent completed backup");
          await sendMail(
            env,
            env.MAIL_TO,
            "Dinbye | Backup pending",
            "No recent successful archive. Check progress and capacity.",
          );
        }
        return;
      }
      await note("backup", status);
      if (daily) await note("progress", "Complete");
    } catch (err) {
      await note("backup", "FAILED · " + err.message.slice(0, 90));
      if (!sameDate(prior) || !prior.detail.startsWith("FAILED"))
        await sendMail(
          env,
          env.MAIL_TO,
          "Dinbye | Backup failed",
          "Review the scheduled worker and storage bindings.",
        );
      throw err;
    }
  }
  if (daily && !env.ARCHIVES && sameDate(await job("daily-run"))) return;
  if (daily) await note("daily-run", "Maintenance");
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
