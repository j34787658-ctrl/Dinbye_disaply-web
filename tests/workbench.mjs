// Run against an isolated temporary local preview, never a live tenant.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { once } from "node:events";
const dir = mkdtempSync(join(tmpdir(), "dinbye-"));
const editor = crypto.randomUUID();
const proc = spawn(process.execPath, ["local.mjs"], {
  env: {
    ...process.env,
    HOME: dir,
    USERPROFILE: dir,
    DINBYE_TEST_EDITOR: editor,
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
  const data = await state();
  const html = async (path) => (await call(path)).text();
  const desk = async () => await (await call("/api/workspace")).json();
  const post = async (x, n = 200) =>
    call("/api/workspace", { ver: (await desk()).ver, ...x }, n);
  const initial = await desk();
  await post({
    task: "company",
    operator: "Test Firm",
    email: "sales@example.org",
    office: "Test address",
    privacyEmail: "privacy@example.org",
    city: "LA",
    sync: true,
  });
  assert.ok((await html("/contact")).includes("Test address"));
  assert.ok((await html("/about")).includes("Test Firm"));
  await post({ task: "company", ver: initial.ver }, 409);
  const testPolicy = {
    task: "policy",
    key: "en/warranty",
    title: "Warranty",
    body: "No example commitment",
    rev: "1",
    at: "2026-01-01",
  };
  await post({ ...testPolicy, op: "draft" });
  assert.ok(!(await html("/about")).includes(testPolicy.body));
  await post({ ...testPolicy, op: "publish" }, 400);
  await post(
    { ...testPolicy, op: "publish", body: "[[ Missing ]] ", checked: true },
    400,
  );
  await post({ ...testPolicy, op: "publish", checked: true });
  assert.ok((await html("/policy/warranty")).includes(testPolicy.body));
  assert.ok((await desk()).approved["en/warranty"]);
  await post({ ...testPolicy, op: "draft", body: "Different draft" });
  assert.ok(!(await html("/policy/warranty")).includes("Different draft"));
  assert.ok((await html("/policy/warranty")).includes(testPolicy.body));
  const uploads = [];
  for (const pdf of [false, true]) {
    const f = new FormData();
    f.append("ver", (await desk()).ver);
    f.append("kind", pdf ? "certificate" : "factory");
    f.append("task", "upload");
    f.append(
      "file",
      new Blob(
        [pdf ? "%PDF-1.4\n%%EOF" : readFileSync("public/img/pic17.webp")],
        { type: pdf ? "application/pdf" : "image/webp" },
      ),
      pdf ? "test.pdf" : "test.webp",
    );
    const id = (await (await call("/api/workspace", f)).json()).newId;
    uploads.push(id);
    await call("/api/showfile/" + id);
    await call("/media/" + id, undefined, 404);
    const item = {
      task: "media",
      id,
      title: "Photo or certificate",
      op: "save",
      on: true,
      rights: false,
    };
    await post(item, 400);
    await post({ ...item, rights: true });
    assert.ok((await html("/about")).includes("/media/" + id));
    assert.equal(
      (await call("/media/" + id)).headers.get("content-type"),
      pdf ? "application/pdf" : "image/webp",
    );
    await post({ ...item, rights: true, on: false });
    await call("/media/" + id, undefined, 404);
  }
  const item = data.products.find((x) => x.id === "accessory-0");
  const change = {
    kind: "products",
    items: [{ ...item, specs: "Test|测试|USB" }],
    baseProducts: { [item.id]: item },
  };
  await call("/api/save", change);
  await call("/api/save", change, 409);
  const archive = await (await call("/api/export")).json();
  await post({ ...testPolicy, op: "unpublish" });
  await call("/api/restore", { ...archive, confirm: "RESTORE" });
  assert.equal((await desk()).w.gallery.length, 2);
  assert.ok((await html("/policy/warranty")).includes(testPolicy.body));
  await call(
    "/api/dispatch",
    { task: "probe", to: "to@example.com", from: "from@example.com" },
    409,
  );
  await call("/api/retry-tick", {}, 403);
  await call("/api/logout", {});
  await call("/api/showfile/" + uploads[0], undefined, 401);
  await call("/api/workspace", undefined, 401);
  await call("/api/dispatch", undefined, 401);
  await call("/dingbaiyiD5214/login", { password: editor });
  await call("/api/workspace", undefined, 403);
  await call("/api/dispatch", undefined, 403);
  await call("/api/showfile/" + uploads[1], undefined, 403);
  assert.equal((await state()).options.work62, undefined);
  const { DatabaseSync } = await import("node:sqlite"),
    { createHash } = await import("node:crypto");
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
  const { desk62, tick62, read62 } = await import("../src/dispatch.js");
  const env = {
    RESEND_API_KEY: "fake",
    SITE_ORIGIN: "https://shop.example.org",
    DINBYE_CF_ACCOUNT: "1".repeat(32),
    DINBYE_DEPLOY_TOKEN: "testing-only",
  };
  const ctx = {
    q,
    env,
    u: new URL(env.SITE_ORIGIN),
    actor: "QA",
    post: true,
    digest: async (x) => createHash("sha256").update(x).digest("hex"),
    limit: async () => {},
    json: (x) => x,
    secretMatch: async (x, y) => x === y,
    fail: (n, msg) => {
      throw Error(n + " " + msg);
    },
  };
  let code, signal;
  const records = [];
  const run = (x, ok = true) =>
    desk62(
      { ...ctx, r: { json: async () => x } },
      async (e, to, subject, body) => {
        code = body.match(/\d{6}/)[0];
        return ok;
      },
      async (url, opt) => {
        records.push(url);
        assert.equal(opt.method, "PUT");
        if (url.endsWith("/schedules"))
          assert.equal(JSON.parse(opt.body)[0].cron, "*/15 * * * *");
        else {
          const meta = JSON.parse(await opt.body.get("metadata").text());
          assert.ok(
            (await opt.body.get(meta.main_module).text()).includes("scheduled"),
          );
          signal = meta.bindings[0].text;
        }
        return Response.json({ success: true });
      },
    );
  const test = {
    task: "probe",
    from: "from@example.org",
    to: "sales@example.org",
  };
  await assert.rejects(run(test, false), /502/);
  await run(test);
  assert.equal(await read62(q, "route"), null);
  await assert.rejects(run({ task: "confirm", code: "incorrect" }), /400/);
  await run({ task: "confirm", code });
  assert.equal((await read62(q, "route")).to, test.to);
  await run({ task: "deploy", confirm: "DEPLOY" });
  assert.equal(records.length, 2);
  const trigger = () =>
    tick62({
      ...ctx,
      u: new URL(env.SITE_ORIGIN),
      r: { headers: new Headers({ Authorization: "Bearer " + signal }) },
    });
  await trigger();
  assert.ok((await read62(q, "heartbeat")).at);
  await run({ task: "pause" });
  assert.equal((await read62(q, "worker")).active, false);
  await run({ task: "resume" });
  assert.equal((await read62(q, "worker")).active, true);
  const config = JSON.stringify(await desk62({ ...ctx, post: false }));
  for (const s of ["testing-only", signal, env.RESEND_API_KEY])
    assert.ok(!config.includes(s));
  sqlite.close();
  console.log(
    "OK · 6.2 company, private gallery, certificate, policy drafts & rollback, gear conflict, simulated mail verification and scheduled Worker",
  );
} finally {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  rmSync(dir, { recursive: true, force: true });
}
