import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { products } from "../src/catalog.js";
// Run against an isolated temporary local preview, never a live tenant.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { once } from "node:events";
const dir = mkdtempSync(join(tmpdir(), "dinbye-"));
const folder = join(dir, ".dinbye-preview");
mkdirSync(folder);
const old = new DatabaseSync(join(folder, "preview.sqlite"));
old.exec(`CREATE TABLE content(kind TEXT,id TEXT,body TEXT NOT NULL,PRIMARY KEY(kind,id));
CREATE TABLE leads(id TEXT PRIMARY KEY,created TEXT,body TEXT,stage TEXT,notes TEXT,attachment TEXT,notify TEXT);
CREATE TABLE assets(id TEXT PRIMARY KEY,mime TEXT,data BLOB,remote INTEGER);
CREATE TABLE sessions(id TEXT PRIMARY KEY,expires INTEGER);
CREATE TABLE limits(id TEXT PRIMARY KEY,n INTEGER,expires INTEGER);
CREATE TABLE views(day TEXT PRIMARY KEY,n INTEGER);`);
const leadId = crypto.randomUUID(),
  attachment = "private-" + crypto.randomUUID();
const original = { ...products[0], name: "V1 custom name" };
old
  .prepare("INSERT INTO content VALUES('products',?,?)")
  .run(original.id, JSON.stringify(original));
old
  .prepare("INSERT INTO assets VALUES(?,'application/pdf',?,0)")
  .run(attachment, Buffer.from("%PDF-test"));
old
  .prepare("INSERT INTO leads VALUES(?,?,?,'open','previous',?,'{}')")
  .run(
    leadId,
    new Date().toISOString(),
    JSON.stringify({ name: "Test", email: "qa@example.org", message: "V1" }),
    attachment,
  );
old.close();
const sales = crypto.randomUUID(),
  editor = crypto.randomUUID();
const proc = spawn(process.execPath, ["local.mjs"], {
  env: {
    ...process.env,
    DINBYE_TEST_EDITOR: editor,
    DINBYE_TEST_SALES: sales,
    HOME: dir,
    USERPROFILE: dir,
  },
  stdio: ["ignore", "pipe", "inherit"],
});
const base = "http://127.0.0.1:8788";
let cookie = "";
async function call(url, body, status = 200) {
  const response = await fetch(base + url, {
    method: body ? "POST" : "GET",
    body: body instanceof FormData ? body : JSON.stringify(body),
    headers: { Origin: base, Cookie: cookie },
  });
  assert.equal(response.status, status, url);
  if (response.headers.has("set-cookie"))
    cookie = response.headers.get("set-cookie").split(";")[0];
  return response;
}
try {
  const log = await Promise.race([
    once(proc.stdout, "data"),
    once(proc, "exit").then(() => {
      throw Error("Close the existing local preview before testing.");
    }),
  ]);
  const pass = String(log[0]).match(/[0-9a-f-]{36}/)[0];
  await call("/api/state", undefined, 401);
  await call("/dingbaiyiD5214/login", { password: "wrong" }, 401);
  await call("/dingbaiyiD5214/login", { password: pass });
  await call("/api/reauth", { password: pass });
  const state = async () => await (await call("/api/state")).json();

  const oldState = await state();
  const title = async () =>
    (await state()).products.find((x) => x.id === original.id).name;
  assert.equal(await title(), original.name);
  assert.equal(oldState.leads[0].owner, "管理员");
  assert.equal(oldState.leads[0].notes, "previous");
  const fileURL = "/api/files/" + attachment;
  assert.equal(await (await call(fileURL)).text(), "%PDF-test");
  const archive = await (await call("/api/export")).json();
  const save = () =>
    call("/api/save", {
      kind: "products",
      items: [{ ...original, name: "V2 test" }],
    });
  await save();
  assert.equal(await title(), "V2 test");
  const { list } = await (await call("/api/snapshots")).json();
  await call("/api/restore", { snapshot: list[0].id });
  assert.equal(await title(), original.name);
  await save();
  await call("/api/restore", { ...archive, confirm: "RESTORE" });
  assert.equal(await title(), original.name);
  await call("/api/logout", {});
  await call("/dingbaiyiD5214/login", { password: editor });
  assert.equal((await state()).role, "editor");
  assert.equal((await state()).leads.length, 0);
  await call(fileURL, undefined, 403);
  await call("/api/crm", undefined, 403);
  await call("/api/export", undefined, 403);
  await save();
  await call("/api/logout", {});
  await call("/dingbaiyiD5214/login", { password: sales });
  assert.equal((await state()).role, "sales");
  await call("/api/save", {}, 403);
  await call("/api/lead", { id: leadId, remove: true }, 403);
  await call("/api/restore", {}, 403);
  await call(fileURL, undefined, 403);
  const form = new FormData();
  for (const [k, v] of Object.entries({
    name: "New",
    email: "qa@example.org",
    message: "New RFQ",
    consent: "on",
  }))
    form.append(k, v);
  await call("/api/quote", form, 201);
  const own = await (await call("/api/crm")).json();
  assert.equal(own.list.length, 1);
  assert.equal(own.list[0].owner, "业务员");
  await call("/api/logout", {});
  await call("/dingbaiyiD5214/login", { password: pass });
  await call("/api/reauth", { password: pass });
  const { list: rows } = await (await call("/api/crm")).json();
  assert.equal(rows.length, 2);
  assert.equal(rows[0].owner, "业务员");
  globalThis.window = {};
  await import("../public/crm.js");
  const originalBackup = {
    customers: [],
    tasks: [],
    orders: [{ id: "kept" }],
    quotes: [],
    products: [],
  };
  const merged = window.dinbyeMerge(originalBackup, rows);
  assert.equal(merged.customers.length, 1);
  assert.equal(merged.tasks.length, 2);
  assert.deepEqual(merged.orders, originalBackup.orders);
  assert.equal(originalBackup.customers.length, 0);
  assert.deepEqual(window.dinbyeMerge(merged, rows), merged);
  console.log(
    "OK · V1 content, inquiries, attachment, roles, snapshots, restore, lead assignment and CRM deduplication",
  );
} finally {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  rmSync(dir, { recursive: true, force: true });
}
