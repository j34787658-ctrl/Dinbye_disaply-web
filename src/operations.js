import {fromName,rename,identity} from "./identity.js";
import { fileList, privateId } from "./rfq.js";
// V3 keeps the V1/V2 content and business tables intact.
export const schema3 = [
  "CREATE TABLE IF NOT EXISTS consent(receipt TEXT PRIMARY KEY,at TEXT,version TEXT,choices TEXT)",
  "CREATE TABLE IF NOT EXISTS rights(id TEXT PRIMARY KEY,at TEXT,kind TEXT,email TEXT,note TEXT,room TEXT,state TEXT,proof TEXT,until INTEGER)",
  "CREATE TABLE IF NOT EXISTS subscriptions(email TEXT PRIMARY KEY,at TEXT,state TEXT,version TEXT,proof TEXT,until INTEGER,stop TEXT)",
  "CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY AUTOINCREMENT,at TEXT,actor TEXT,event TEXT,detail TEXT)",
  "CREATE TABLE IF NOT EXISTS devices(id TEXT PRIMARY KEY,at TEXT,device TEXT,region TEXT)",
  "CREATE TABLE IF NOT EXISTS otp_used(actor TEXT,step INTEGER,PRIMARY KEY(actor,step))",
  "CREATE TABLE IF NOT EXISTS missing(path TEXT PRIMARY KEY,hits INTEGER,last TEXT)",
  "CREATE TABLE IF NOT EXISTS erased(id TEXT PRIMARY KEY,at TEXT)",
  "CREATE TABLE IF NOT EXISTS jobs(key TEXT PRIMARY KEY,at TEXT,detail TEXT)",
  "CREATE TABLE IF NOT EXISTS v3installed(version INTEGER PRIMARY KEY)",
];
export const policyKeys =
  "privacy cookies terms legal disclaimer copyright warranty returns shipping support accessibility".split(
    " ",
  );
export const brandKeys =
  "story factory capacity research markets after-sales quality certificates oem projects reviews team exhibitions faq technical distributors".split(
    " ",
  );
export const intentKeys = [
  "quote",
  "sample",
  "distributor",
  "meeting",
  "catalog",
  "support",
];
const stamp = () => new Date().toISOString();
const encode = (x) => new TextEncoder().encode(x);
const uid = () => crypto.randomUUID();
export const sha = async (text) =>
  Array.from(
    new Uint8Array(await crypto.subtle.digest("SHA-256", encode(text))),
    (n) => n.toString(16).padStart(2, "0"),
  ).join("");
const emailOk = (x) =>
  typeof x === "string" &&
  x.length <= 150 &&
  /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(x);
export const cleanSource = (s) =>
  /^[a-z0-9._-]{1,60}$/i.test(s || "") ? s : "";
export function cleanV(x = {}, str, picture, fail) {
  const v = { pages: {}, redirects: [], nav: [], media: [], replies: [] };
  for (const k of [
    "privacyEmail",
    "controller",
    "address",
    "searchCode",
    "version",
    "announcement",
  ])
    v[k] = str(x[k], 350);
  if (v.version.length > 80) fail(400, "版本号请少于 80 个字符");
  if (v.privacyEmail && !emailOk(v.privacyEmail)) fail(400, "请核对隐私邮箱");
  if (v.searchCode && !/^[a-zA-Z0-9_-]+$/.test(v.searchCode)) fail();
  for (const [key, re] of Object.entries({
    ga: /^G-[A-Z0-9]+$/,
    ads: /^AW-\d+$/,
    pixel: /^\d{5,24}$/,
    gtm: /^GTM-[A-Z0-9]+$/,
  })) {
    v[key] = str(x[key], 35);
    if (v[key] && !re.test(v[key])) fail(400, "跟踪 ID 格式错误 " + key);
  }
  for (const [k, val] of Object.entries(x.pages || {})) {
    if (!/^(en|zh|fr|de|es)\/[a-z0-9-]{1,50}$/.test(k)) fail();
    const slug = k.split("/")[1];
    if (slug === "market-") fail();
    if (
      ![...policyKeys, ...brandKeys].includes(slug) &&
      !/^market-[a-z0-9-]+$/.test(slug)
    )
      fail();
    const page = {
      title: str(val.title),
      body: str(val.body, 15000),
      image: val.image ? picture(val.image) : "",
      at: str(val.at, 25),
      rev: str(val.rev, 50),
      on: val.on === true,
    };
    if (
      page.on &&
      (!page.title ||
        !page.body ||
        /\[\[|\]\]/.test(page.body + page.title) ||
        !page.rev ||
        !/^\d{4}-\d\d-\d\d$/.test(page.at))
    )
      fail(400, "发布前请完整填写标题和正文");
    v.pages[k] = page;
  }
  const safePath = (p) =>
    /^\/[a-z0-9/-]*$/.test(p) &&
    !p.includes("//") &&
    !/^\/(admin|api|media|img)(\/|$)/.test(p);
  for (const item of (x.redirects || []).slice(0, 100)) {
    const [from, to] = item.map((y) => str(y, 180));
    if (
      !safePath(from) ||
      !safePath(to) ||
      /^\/(zh\/|fr\/|es\/|de\/)?(privacy|privacy-settings|cookies|quote|policies|p)(\/|$)/.test(
        from,
      ) ||
      from === "/" ||
      from === to ||
      v.redirects.some(([a, b]) => a === from || b === from || a === to)
    )
      fail(400, "请使用不重复、不串联的站内路径");
    v.redirects.push([from, to]);
  }
  for (const [name, url] of (x.nav || []).slice(0, 10)) {
    if (!safePath(url) || !name) fail(400, "菜单请使用站内路径");
    v.nav.push([str(name, 45), url]);
  }
  v.media = (x.media || [])
    .slice(0, 120)
    .map((a) => ({ url: picture(a.url), alt: str(a.alt) }));
  v.replies = (x.replies || [])
    .slice(0, 16)
    .map((y) => str(y, 500))
    .filter(Boolean);
  for (const k of ["leadDays", "chatDays", "requestDays", "logDays"]) {
    const n = Number(x[k] || 0);
    if (!Number.isInteger(n) || n < 0 || n > 3650) fail();
    v[k] = n;
  }
  v.catalogCTA = !!x.catalogCTA;
  return v;
}
export const report = (q, actor, event, detail = "") =>
  q(
    "INSERT INTO audit(at,actor,event,detail) VALUES(?,?,?,?)",
    stamp(),
    actor,
    event,
    String(detail).slice(0, 220),
  ).run();
export async function verifyOtp(secret, code, name, q, fail) {
  if (!secret) return;
  const reject = () => fail(401, "请检查动态验证码或等待下一组验证码");
  if (!/^\d{6}$/.test(code || "")) reject();
  const base32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const s = secret.toUpperCase().replace(/[\s=]/g, "");
  if (!/^[A-Z2-7]{26,}$/.test(s)) fail(503, "请检查动态验证码密钥");
  const bits = Array.from(s, (c) =>
    base32.indexOf(c).toString(2).padStart(5, "0"),
  ).join("");
  const key = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(bits.match(/.{8}/g), (b) => parseInt(b, 2)),
    { name: "HMAC", hash: "SHA-1" },
    false,
    ["sign"],
  );
  const step = Math.floor(Date.now() / 30000);
  for (const time of [step, step - 1, step + 1]) {
    const b = new ArrayBuffer(8);
    new DataView(b).setBigUint64(0, BigInt(time));
    const h = new Uint8Array(await crypto.subtle.sign("HMAC", key, b)),
      offset = h[19] & 15;
    const check = String(
      (new DataView(h.buffer).getUint32(offset) & 0x7fffffff) % 1000000,
    ).padStart(6, "0");
    if (check === code) {
      const used = await q(
        "INSERT OR IGNORE INTO otp_used VALUES(?,?) RETURNING step",
        name,
        time,
      ).first();
      if (!used) reject();
      await q("DELETE FROM otp_used WHERE step<?", step - 2).run();
      return;
    }
  }
  reject();
}
export async function sendMail(env, to, subject, text) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM || !emailOk(to)) return false;
  try {
    return (
      await fetch("https://api.resend.com/emails", {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(7500),
        headers: {
          Authorization: "Bearer " + env.RESEND_API_KEY,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: fromName(env.MAIL_FROM, env.siteBrand || identity()),
          to:[to], subject:rename(subject,env.siteBrand || identity()),
          text:rename(text,env.siteBrand || identity())
        }),
      })
    ).ok;
  } catch {
    return false;
  }
}
export async function subscribe(q, env, email, version, origin) {
  const confirm = uid(),
    stop = uid();
  const row = await q(
    "INSERT INTO subscriptions VALUES(?,?,'pending',?,?,?,?) ON CONFLICT(email) DO UPDATE SET state='pending',at=excluded.at,version=excluded.version,proof=excluded.proof,until=excluded.until,stop=excluded.stop WHERE subscriptions.state!='active' RETURNING email",
    email,
    stamp(),
    version,
    await sha(confirm),
    Date.now() + 86400000,
    await sha(stop),
  ).first();
  if (row)
    await sendMail(
      env,
      email,
      "Dinbye | Confirm your subscription",
      "To confirm product news from Dinbye, open this link within 24 hours and select Confirm.\n" +
        origin +
        "/privacy-settings#confirm=" +
        confirm +
        "\nIf you did not request updates, ignore this email. Unsubscribe at any time:\n" +
        origin +
        "/privacy-settings#stop=" +
        stop,
    );
}
export async function public3({
  p,
  r,
  u,
  q,
  env,
  json,
  fail,
  limit,
  str,
  waitUntil,
  verify,
}) {
  const x = await r.json();
  if (p === "/api/choice") {
    await limit("preference", 60, 600000);
    const choices = Object.fromEntries(
      ["analytics", "marketing", "media", "remember"].map((k) => [
        k,
        x[k] === true,
      ]),
    );
    if (r.headers.get("Sec-GPC") === "1") choices.marketing = false;
    if (/^[a-f0-9-]{36}$/.test(x.previous))
      await q(
        "UPDATE consent SET choices=json_set(choices,'$.revoked',1) WHERE receipt=?",
        x.previous,
      ).run();
    const receipt = uid();
    await q(
      "INSERT INTO consent VALUES(?,?,?,?)",
      receipt,
      stamp(),
      str(x.version, 80),
      JSON.stringify(choices),
    ).run();
    return json({ receipt, choices });
  }
  if (p === "/api/confirm") {
    await limit("confirm", 12, 600000);
    if (!/^[0-9a-f-]{36}$/.test(x.token)) fail();
    const h = await sha(x.token);
    let rec;
    if (x.action === "verify")
      rec = await q(
        "UPDATE rights SET state='verified',proof='' WHERE proof=? AND until>? AND state='pending' RETURNING id",
        h,
        Date.now(),
      ).first();
    else if (x.action === "confirm")
      rec = await q(
        "UPDATE subscriptions SET state='active',proof='',at=? WHERE proof=? AND until>? AND state='pending' RETURNING email",
        stamp(),
        h,
        Date.now(),
      ).first();
    else if (x.action === "stop")
      rec = await q(
        "UPDATE subscriptions SET state='off',proof='',stop='',at=? WHERE stop=? RETURNING email",
        stamp(),
        h,
      ).first();
    if (!rec) fail(400, "链接已使用或已过期", "Link expired or already used.");
    return json({ ok: true });
  }
  await limit("rights", 6, 600000);
  await verify(env, r, x.proof, fail);
  const email = str(x.email, 150).toLowerCase(),
    kind = x.kind,
    note = str(x.note, 1200);
  if (
    !emailOk(email) ||
    ![
      "access",
      "export",
      "change",
      "delete",
      "object",
      "complaint",
      "stop",
    ].includes(kind)
  )
    fail();
  const id = uid(),
    token = uid(),
    room = /^[a-f0-9-]{36}$/.test(x.chat) ? await sha(x.chat) : "";
  if (kind === "stop")
    await q(
      "UPDATE subscriptions SET state='off',at=?,proof='',stop='' WHERE email=?",
      stamp(),
      email,
    ).run();
  await q(
    "INSERT INTO rights VALUES(?,?,?,?,?,?,?,?,?)",
    id,
    stamp(),
    kind,
    kind === "stop" ? "" : email,
    kind === "stop" ? "" : note,
    kind === "stop" ? "" : room,
    kind === "stop" ? "done" : "pending",
    await sha(token),
    Date.now() + 86400000,
  ).run();
  if (kind !== "stop")
    waitUntil(
      sendMail(
        env,
        email,
        "Dinbye | Verify your privacy request",
        "Request " +
          id +
          " (" +
          kind +
          "). If this was you, verify your email within 24 hours.\n" +
          u.origin +
          "/privacy-settings#verify=" +
          token +
          "\nVerification does not automatically delete or release any records.",
      ),
    );
  waitUntil(
    sendMail(
      env,
      env.MAIL_TO,
      "Dinbye | Privacy request",
      kind + " · " + id + "\nReview in the admin privacy center.",
    ),
  );
  return json({ id });
}
export async function removeLead(q, db, env, id) {
  const row = await q(
    "SELECT attachment,body FROM leads WHERE id=?",
    id,
  ).first();
  if (!row) return;
  const commands = [];
  for (const { id: file } of fileList(JSON.parse(row.body), row.attachment)) {
    if (!privateId.test(file)) continue;
    const a = await q("SELECT remote FROM assets WHERE id=?", file).first();
    if (a?.remote) {
      if (!env.FILES) throw Error("FILES missing");
      await env.FILES.delete(file);
    }
    commands.push(
      q("DELETE FROM assets WHERE id=?", file),
      q("DELETE FROM file6 WHERE id=?", file),
      q("INSERT OR IGNORE INTO erased VALUES(?,?)", file, stamp()),
    );
  }
  await db.batch([
    ...commands,
    q("DELETE FROM leads WHERE id=?", id),
    q("DELETE FROM follow WHERE id=?", id),
    q("INSERT OR IGNORE INTO erased VALUES(?,?)", id, stamp()),
  ]);
}
export async function maintain(q, db, env, v) {
  const cutoff = (n) => new Date(Date.now() - n * 86400000).toISOString();
  const result = { leads: 0, rooms: 0 };
  if (v.leadDays) {
    const rows = (
      await q(
        "SELECT id FROM leads WHERE stage='closed' AND created<? LIMIT 8",
        cutoff(v.leadDays),
      ).all()
    ).results;
    for (const { id } of rows) {
      await removeLead(q, db, env, id);
      result.leads++;
    }
  }
  if (v.chatDays) {
    const rooms = (
      await q(
        "SELECT room FROM messages GROUP BY room HAVING MAX(sent)<? LIMIT 10",
        cutoff(v.chatDays),
      ).all()
    ).results;
    for (const { room } of rooms) {
      await db.batch([
        q("DELETE FROM messages WHERE room=?", room),
        q("INSERT OR IGNORE INTO erased VALUES(?,?)", room, stamp()),
      ]);
      result.rooms++;
    }
  }
  if (v.requestDays)
    await q(
      "DELETE FROM rights WHERE state='done' AND at<?",
      cutoff(v.requestDays),
    ).run();
  if (v.logDays)
    for (const table of ["audit", "consent", "incident63"])
      await q("DELETE FROM " + table + " WHERE at<?", cutoff(v.logDays)).run();
  await db.batch([
    q(
      "DELETE FROM devices WHERE id NOT IN (SELECT id FROM team_sessions WHERE expires>?)",
      Date.now(),
    ),
    q(
      "DELETE FROM subscriptions WHERE state='pending' AND until<?",
      Date.now(),
    ),
    q("DELETE FROM missing WHERE last<?", cutoff(90)),
    q("DELETE FROM traffic WHERE day<?", cutoff(90).slice(0, 10)),
    q(
      "INSERT OR REPLACE INTO jobs VALUES('cleanup',?,?)",
      stamp(),
      JSON.stringify(result),
    ),
  ]);
  return result;
}

export async function admin3({
  q,
  p,
  db,
  env,
  actor,
  role,
  post,
  r,
  json,
  fail,
  data,
  str,
  sessionId,
}) {
  const rows = async (sql, ...args) => (await q(sql, ...args).all()).results;
  const x = post ? await r.json() : {};
  const current = (await data()).options.v3 || {};
  if (p === "/api/seo-report" && ["editor", "admin"].includes(role))
    return json({
      missing: await rows("SELECT * FROM missing ORDER BY hits DESC LIMIT 60"),
    });
  if (role !== "admin") fail(403);
  if (p === "/api/security" && !post) {
    return json({
      events: await rows("SELECT * FROM audit ORDER BY id DESC LIMIT 100"),
      sessions: await rows(
        "SELECT s.id,actor,expires,device,at,region FROM team_sessions s JOIN guard6 g ON s.id=g.id LEFT JOIN devices d ON d.id=s.id WHERE expires>? AND g.seen> (strftime('%s','now')*1000-1800000)",
        Date.now(),
      ),
      self: sessionId,
      jobs: await rows("SELECT * FROM jobs"),
    });
  }
  if (p === "/api/privacy-admin" && !post) {
    return json({
      requests: await rows(
        "SELECT id,kind,at,email,note,state,room FROM rights ORDER BY state='done',at DESC LIMIT 200",
      ),
      receipts: await rows("SELECT * FROM consent ORDER BY at DESC LIMIT 50"),
      subs: await rows(
        "SELECT email,state,at,version FROM subscriptions ORDER BY at DESC LIMIT 500",
      ),
    });
  }
  if (!post) fail(405);
  if (p === "/api/revoke") {
    await db.batch([
      q("DELETE FROM team_sessions WHERE id=?", x.id),
      q("DELETE FROM devices WHERE id=?", x.id),
      q("DELETE FROM guard6 WHERE id=?", x.id),
    ]);
    return json();
  }
  if (p === "/api/cleanup") return json(await maintain(q, db, env, current));
  if (p === "/api/opt-out") {
    await q(
      "UPDATE subscriptions SET state='off',at=?,proof='',stop='' WHERE email=?",
      stamp(),
      x.email,
    ).run();
    return json();
  }
  if (p === "/api/manage-request") {
    const a = await q("SELECT * FROM rights WHERE id=?", x.id).first();
    if (!a || a.state === "done") fail(409, "申请已处理");
    if (x.act === "verify") {
      if (a.state !== "pending" || str(x.reference, 150).length < 4)
        fail(400, "请填写线下核验凭证编号");
      await q(
        "UPDATE rights SET state='verified', proof='' WHERE id=?",
        a.id,
      ).run();
      await report(q, actor, "人工核验", a.id + " · " + str(x.reference, 150));
      return json();
    }
    if (x.act === "reject" || (x.act === "resolve" && a.state === "verified")) {
      await q(
        "UPDATE rights SET state='done',proof='',note='',room='',email='' WHERE id=?",
        a.id,
      ).run();
      return json();
    }
    if (a.state !== "verified") fail(403, "请先核验身份");
    const matches = await rows(
      "SELECT id,created,body,attachment FROM leads WHERE lower(json_extract(body,'$.email'))=?",
      a.email,
    );
    if (x.act === "export" && ["export", "access"].includes(a.kind)) {
      return json({
        requests: matches.map((l) => ({
          created: l.created,
          id: l.id,
          ...JSON.parse(l.body),
          hasAttachment: !!l.attachment,
        })),
        chat: a.room
          ? await rows(
              "SELECT sent,speaker,text FROM messages WHERE room=?",
              a.room,
            )
          : [],
        subscriptions: await rows(
          "SELECT state,at,version FROM subscriptions WHERE email=?",
          a.email,
        ),
      });
    }
    if (x.act === "correct" && a.kind === "change") {
      const name = str(x.name),
        company = str(x.company);
      if (!name) fail();
      await q(
        "UPDATE leads SET body=json_set(body,'$.name',?,'$.company',?) WHERE lower(json_extract(body,'$.email'))=?",
        name,
        company,
        a.email,
      ).run();
      return json();
    }
    if (x.act === "delete" && a.kind === "delete" && x.confirm === "DELETE") {
      for (const l of matches.slice(0, 8)) await removeLead(q, db, env, l.id);
      if (matches.length > 8) return json({ more: true });
      const keys = await rows("SELECT id FROM rights WHERE email=?", a.email);
      const ids = keys.map((k) => k.id);
      ids.push("sub-" + (await sha(a.email)));
      if (a.room) ids.push(a.room);
      await db.batch([
        q("DELETE FROM subscriptions WHERE email=?", a.email),
        q("DELETE FROM rights WHERE email=?", a.email),
        q("DELETE FROM messages WHERE room=?", a.room),
        q(
          "INSERT OR IGNORE INTO erased SELECT value,? FROM json_each(?)",
          stamp(),
          JSON.stringify(ids),
        ),
      ]);
      return json();
    }
    fail(400, "申请类型不匹配");
  }
  fail(404);
}
