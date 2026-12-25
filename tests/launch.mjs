// Run against an isolated temporary local preview, never a live tenant.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { once } from "node:events";
const dir = mkdtempSync(join(tmpdir(), "dinbye-"));
const proc = spawn(process.execPath, ["local.mjs"], {
  env: { ...process.env, HOME: dir, USERPROFILE: dir },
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
  const data = await state();
  const html = async (path) => (await call(path)).text();
  for (const prefix of ["", "/zh", "/de", "/fr", "/es"])
    assert.ok(
      (await html(prefix + "/contact")).includes("mailto:") ||
        (await html(prefix + "/contact")).includes("d61contact"),
    );
  assert.ok(!(await html("/")).includes('href="/news"'));
  const model = await html("/product/e-series?size=86");
  for (const intent of ["sample", "meeting"])
    assert.ok(
      model.includes("?intent=" + intent + "&amp;id=e-series&amp;size=86"),
      intent,
    );
  assert.equal(new Set(data.products.map((x) => x.text)).size, 53);
  await call("/api/launch");
  const scheduled = {
    ...data.posts[0],
    id: "launch-test",
    channel: "news",
    publishAt: "2099-01-01T00:00:00.000Z",
    author: "Test author",
    topic: "Test",
    text: "## One\nParagraph\n## Two\nNext section",
    active: true,
  };
  await call("/api/save", { kind: "posts", items: [scheduled], insert: true });
  await call("/news/launch-test", undefined, 404);
  assert.ok(!(await html("/sitemap.xml")).includes("launch-test"));
  scheduled.publishAt = "2025-12-01T00:00:00.000Z";
  await call("/api/save", { kind: "posts", items: [scheduled] });
  assert.ok((await html("/sitemap.xml")).includes("launch-test"));
  const article = await html("/news/launch-test");
  for (const value of ["Test author", 'id="section-2"'])
    assert.ok(article.includes(value), value);
  const opts = {
    ...data.options,
    showcase: {
      hours: "Weekdays",
      office: "Test office",
      operator: "Trial Ltd",
      city: "Test city",
      lineup: "factory",
    },
    v3: {
      ...data.options.v3,
      pages: {
        "en/factory": {
          title: "Sample plant",
          body: "Company structure",
          rev: "1",
          at: "2026-01-01",
          on: true,
        },
      },
    },
  };
  await call("/api/save", {
    kind: "options",
    items: [opts],
    settingsVersion: data.settingsVersion,
  });
  assert.ok((await html("/contact")).includes("Weekdays"));
  assert.ok((await html("/about")).includes("Sample plant"));
  for (const path of ["/", "/about", "/contact"])
    assert.ok((await html(path)).includes("Trial Ltd · Test city"));
  const form = new FormData();
  for (const [key, value] of Object.entries({
    name: "QA",
    email: "test@example.org",
    message: "Test",
    size: "86",
    consent: "on",
    requestId: crypto.randomUUID(),
  }))
    form.append(key, value);
  const submit = async () =>
    (await (await call("/api/quote", form, 201)).json()).id;
  const id = await submit();
  assert.equal(await submit(), id);
  const leads = (await state()).leads;
  assert.equal(leads.length, 1);
  assert.equal(leads[0].size, "86");
  const { DatabaseSync } = await import("node:sqlite");
  const sqlite = new DatabaseSync(
    join(dir, ".dinbye-preview", "preview.sqlite"),
  );
  const q = (sql, ...args) => {
    const s = sqlite.prepare(sql);
    return {
      first: async () => s.get(...args),
      run: async () => s.run(...args),
      all: async () => ({ results: s.all(...args) }),
    };
  };
  const env = {
    RESEND_API_KEY: "test",
    MAIL_FROM: "from@example.org",
    MAIL_TO: "to@example.org",
  };
  sqlite
    .prepare(
      "INSERT INTO mail61 SELECT id,0,0,'pending',owner,due FROM follow WHERE id=?",
    )
    .run(id);
  const { drain } = await import("../src/delivery.js");
  const keys = [],
    now = Date.now(),
    sender = async (url, opt) => {
      keys.push(opt.headers["Idempotency-Key"]);
      return new Response(null, { status: keys.length === 1 ? 503 : 200 });
    };
  assert.equal(await drain(env, q, now, sender), 1);
  assert.equal(await drain(env, q, now + 5000, sender), 0);
  assert.equal(await drain(env, q, now + 61000, sender), 1);
  assert.equal(keys.length, 2);
  assert.equal(keys[0], keys[1]);
  assert.equal(
    sqlite.prepare("select state from mail61").get().state,
    "accepted",
  );
  await call("/api/lead", { id, remove: true });
  for (const table of ["mail61", "submitted61"])
    assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM " + table).get().n, 0);
  sqlite.close();
  console.log(
    "OK · contact, language links, schedules, company, sizes, duplicate submission, simulated 503 recovery and queue deletion",
  );
} finally {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  rmSync(dir, { recursive: true, force: true });
}
