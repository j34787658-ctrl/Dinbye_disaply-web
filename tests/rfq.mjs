// Entire request runs in memory. No DNS, SMTP, R2 or real mail API calls.
import { DatabaseSync } from "node:sqlite";
import assert from "node:assert/strict";
import { zipSync, strToU8 } from "fflate";
import { onRequest } from "../functions/[[path]].js";
import { drain } from "../src/delivery.js";
import { removeLead } from "../src/operations.js";
import { quoteKind, filename } from "../src/rfq.js";
const sqlite = new DatabaseSync(":memory:");
const DB = {
  prepare(sql) {
    const stmt = {
      get: (...params) => sqlite.prepare(sql).get(...params),
      all: (...params) => sqlite.prepare(sql).all(...params),
      run: (...params) => sqlite.prepare(sql).run(...params),
    };
    let args = [];
    return {
      bind(...a) {
        args = a;
        return this;
      },
      async first() {
        return stmt.get(...args) || null;
      },
      all() {
        return { results: stmt.all(...args) };
      },
      async run() {
        return stmt.run(...args);
      },
    };
  },
  async batch(batch) {
    sqlite.exec("BEGIN");
    try {
      const values = batch.map((x) => x.all());
      sqlite.exec("COMMIT");
      return values;
    } catch (err) {
      sqlite.exec("ROLLBACK");
      throw err;
    }
  },
};
const q = (sql, ...args) => DB.prepare(sql).bind(...args);
const env = {
  DB,
  ADMIN_PASSWORD: crypto.randomUUID(),
  ATTACHMENT_MODE: "basic",
  RESEND_API_KEY: "local",
  MAIL_FROM: "quotes@notify.example.org",
  MAIL_TO: "old@example.org",
};
const mail = [],
  statuses = [],
  inbox = "info@dinbyedisplay.com";
globalThis.fetch = async (url, opts) => {
  assert.equal(url, "https://api.resend.com/emails");
  mail.push({ ...JSON.parse(opts.body), key: opts.headers["Idempotency-Key"] });
  return new Response(null, { status: statuses.shift() || 200 });
};
let ip = 0;
async function hit(path, body, expected = 200) {
  const tasks = [],
    origin = "https://test.example.org";
  const response = await onRequest({
    request: new Request(origin + path, {
      method: body ? "POST" : "GET",
      headers: { Origin: origin, "CF-Connecting-IP": "192.0.2." + ++ip },
      body,
    }),
    env,
    waitUntil: (p) => tasks.push(p),
  });
  await Promise.all(tasks);
  assert.equal(
    response.status,
    expected,
    path + " " + (await response.clone().text()).slice(0, 80),
  );
  return response;
}
function form(files) {
  const data = new FormData();
  for (const [key, value] of Object.entries({
    name: "Buyer",
    email: "buyer@example.net",
    product: "Panel",
    message: "Please quote price.",
    company: "Sample",
    quantity: "9",
    size: "86",
    consent: "on",
    requestId: crypto.randomUUID(),
    to: "outsider@example.net",
  }))
    data.set(key, value);
  for (const [name, bytes] of files)
    data.append("file", new Blob([bytes]), name);
  return data;
}
const submit = async (fd) => await (await hit("/api/quote", fd, 201)).json();
const pdf = ["brief.pdf", "%PDF-1.4\n%%EOF"];
const ole = Uint8Array.of(208, 207, 17, 224, 161, 177, 26, 225);
for (const ext of ["msg", "doc", "ppt", "xls"])
  assert.ok(quoteKind("file." + ext, ole.buffer));
for (const [name, buf] of [
  ["q.7z", [55, 122, 188, 175, 39, 28]],
  ["q.rar", [82, 97, 114, 33, 26, 7, 0]],
  ["q.jpg", [255, 216, 255]],
  ["q.png", [137, 80, 78, 71, 13, 10, 26, 10]],
])
  assert.ok(quoteKind(name, Uint8Array.from(buf).buffer));
assert.equal(filename("a/b.example.exe"), "");
const office = (n) =>
  zipSync({
    "[Content_Types].xml": strToU8("<Types/>"),
    [n]: strToU8("<doc/>"),
  });
assert.ok(quoteKind("a.xlsx", office("xl/workbook.xml").buffer));
const files = [
  pdf,
  ["需求说明.docx", office("word/document.xml")],
  ["slides.pptx", office("ppt/presentation.xml")],
  ["old.eml", "From: buyer@example.net\r\nSubject: Demo\r\n\r\nHello"],
  ["drawings.zip", zipSync({ "demo.txt": strToU8("sample") })],
];
for (const path of [
  "/",
  "/contact",
  "/quote",
  "/zh/quote",
  "/de/quote",
  "/fr/quote",
  "/es/quote",
]) {
  const html = await (await hit(path)).text();
  for (const h of [
    "mailto:" + inbox,
    "mailto:jeff.jiang@dinbyedisplay.com",
    "tel:+8619280678695",
  ])
    assert.ok(html.includes(h), path + " " + h);
  const address = html.match(
    /<footer>[^]*?<\/p><address class="footerContact">([^]*?)<\/address>/,
  )?.[1];
  assert.ok(address, path);
  assert.equal(address.split('class="contactCircle"').length, 3);
  assert.match(
    address,
    /tel:\+8619280678695[^]*mailto:info@dinbyedisplay\.com[^]*mailto:jeff\.jiang@dinbyedisplay\.com/,
  );
  if (["/", "/contact", "/quote"].includes(path))
    assert.match(
      address,
      /<small>Call Us<\/small>[^]*<small>Our Mail<\/small>/,
    );
  if (path.endsWith("quote")) assert.ok(html.includes('multiple accept="'));
}
await q(
  "INSERT INTO controls62 VALUES('route',?)",
  JSON.stringify({ from: env.MAIL_FROM, to: "old@example.org", at: "2025" }),
).run();
const fd = form(files),
  { id } = await submit(fd);
assert.equal((await submit(fd)).id, id);
assert.equal(mail.length, 1);
assert.deepEqual(mail[0].to, [inbox]);
assert.ok(!mail[0].bcc);
assert.equal(mail[0].reply_to, "buyer@example.net");
assert.ok(mail[0].text.includes("Please quote price."));
assert.ok(mail[0].text.includes(id));
assert.equal(mail[0].attachments.length, 5);
for (const [i, [name, bytes]] of files.entries()) {
  assert.equal(mail[0].attachments[i].filename, name);
  assert.equal(
    mail[0].attachments[i].content,
    Buffer.from(bytes).toString("base64"),
  );
}
const lead = async (id) =>
  JSON.parse((await q("SELECT body FROM leads WHERE id=?", id).first()).body);
for (const f of (await lead(id)).files)
  await hit("/api/files/" + f.id, undefined, 401);
await removeLead(q, DB, env, id);
assert.equal((await q("select count(*) n from assets").first()).n, 0);
assert.equal((await q("select count(*) n from file6").first()).n, 0);
await hit("/api/quote", form([...files, pdf]), 413);
await hit("/api/quote", form([["big.pdf", new Uint8Array(800001)]]), 413);
await hit("/api/quote", form([pdf, ["wrong.docx", files[2][1]]]), 400);
assert.equal((await q("select count(*) n from assets").first()).n, 0);
statuses.push(422, 200);
const fallback = await submit(form([pdf]));
assert.ok(mail.at(-2).attachments);
assert.ok(!mail.at(-1).attachments);
assert.ok(mail.at(-1).text.includes("附件投递被拒"));
assert.ok(
  (
    await q("SELECT notify FROM leads WHERE id=?", fallback.id).first()
  ).notify.includes("改发正文"),
);
const storage = new Map();
env.FILES = {
  put: async (k, v) => storage.set(k, v),
  get: async (k) => ({ arrayBuffer: async () => storage.get(k) }),
  delete: async (k) => storage.delete(k),
};
env.SCANNER = {
  fetch: async (_, opt) =>
    opt.headers["Content-Type"] === "application/zip"
      ? new Response(null, { status: 503 })
      : Response.json({
          clean: opt.headers["Content-Type"] !== "message/rfc822",
        }),
};
const quarantined = await submit(form(files));
assert.equal(quarantined.disposition, "blocked");
assert.equal(mail.at(-1).attachments.length, 3);
assert.ok(mail.at(-1).text.includes("未附送"));
assert.ok(mail.at(-1).text.includes("已拦截"));
assert.equal(storage.size, 4);
await removeLead(q, DB, env, quarantined.id);
assert.equal(storage.size, 0);
statuses.push(503, 200);
const large = Buffer.alloc(4900000);
large.write("%PDF-1.5");
await submit(form([["big.pdf", large]]));
assert.equal(
  Buffer.from(mail.at(-1).attachments[0].content, "base64").length,
  large.length,
);
const { salesEnv } = await import("../src/dispatch.js");
await drain(await salesEnv(q, env), q, Date.now() + 62000);
assert.equal(mail.at(-1).key, mail.at(-2).key);
assert.deepEqual(mail.at(-1), mail.at(-2));
assert.equal(
  (await q("SELECT COUNT(*) n FROM mail61 WHERE state!='accepted'").first()).n,
  0,
);
env.ATTACHMENT_MODE = "off";
await hit("/api/quote", form([pdf]), 409);
await submit(form([]));
assert.ok(!mail.at(-1).attachments);
sqlite.close();
console.log(
  "OK · 6.4 public contacts, info-only delivery, Reply-To, multi-file RFQs, D1/R2 simulation, content validation, rollback, access control, erasure, quarantine, fallback, retry and upload switch",
);
