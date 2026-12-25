// Run against an isolated temporary local preview, never a live tenant.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createHmac, randomBytes } from "node:crypto";
import { run } from "../maintenance/worker.js";
import { DatabaseSync } from "node:sqlite";
import { runInNewContext } from "node:vm";
const agent = crypto.randomUUID(),
  seed = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
const dir = mkdtempSync(join(tmpdir(), "dinbye-"));
const proc = spawn(process.execPath, ["local.mjs"], {
  env: {
    ...process.env,
    DINBYE_TEST_SUPPORT: agent,
    DINBYE_TEST_OTP: seed,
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

  const get = async (path, body) => (await call(path==="login"?"/dingbaiyiD5214/login":"/api/" + path, body)).json();
  await call("/dingbaiyiD5214/login", { password: pass }, 401);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000)));
  const sig = createHmac("sha1", "12345678901234567890")
    .update(counter)
    .digest();
  const otp = String(
    (sig.readUInt32BE(sig[19] & 15) & 0x7fffffff) % 1000000,
  ).padStart(6, "0");
  await get("login", { password: pass, otp });
  await call("/dingbaiyiD5214/login", { password: pass, otp }, 401);
  const admin = cookie;
  counter.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30000) + 1));
  const next = createHmac("sha1", "12345678901234567890")
    .update(counter)
    .digest();
  const fresh = String(
    (next.readUInt32BE(next[19] & 15) & 0x7fffffff) % 1000000,
  ).padStart(6, "0");
  await get("reauth", { password: pass, otp: fresh });
  const a = await get("choice", { analytics: true, version: "3.0" });
  await get("visit", {
    receipt: a.receipt,
    path: "/product/e-series",
    source: "test",
  });
  await get("choice", {
    previous: a.receipt,
    analytics: false,
    version: "3.0",
  });
  await get("visit", {
    receipt: a.receipt,
    path: "/product/e-series",
    source: "test",
  });
  assert.equal((await get("state")).views[0].n, 1);
  const email = "nobody@example.org";
  const form = new FormData();
  for (const [name, val] of Object.entries({
    name: "QA",
    email,
    message: "Request",
    consent: "on",
    intent: "sample",
    receipt: a.receipt,
    source: "test",
    marketing: "on",
  }))
    form.append(name, val);
  form.append("file", new Blob(["%PDF-test"]), "doc.pdf");
  await call("/api/quote", form, 201);
  const lead = (await get("state")).leads[0];
  assert.equal(lead.source, undefined);
  const chat = crypto.randomUUID();
  await get("chat", { token: chat, text: "Demo" });
  await get("login", { password: agent });
  assert.equal((await get("state")).leads.length, 0);
  assert.equal((await get("rooms")).list.length, 1);
  await call("/api/files/" + lead.attachment, undefined, 403);
  await call("/api/security", undefined, 403);
  const support = cookie;
  cookie = admin;
  const session = (await get("security")).sessions.find(
    (x) => x.actor === "客服",
  );
  await get("revoke", { id: session.id });
  cookie = support;
  await call("/api/state", undefined, 401);
  cookie = admin;
  const { id } = await get("rights", { kind: "delete", email, chat });
  const request = { id, act: "delete", confirm: "DELETE" };
  await call("/api/manage-request", request, 403);
  const old = await get("export");
  assert.equal(old.subscriptions.length, 1);
  const sqlite = new DatabaseSync(
    join(dir, ".dinbye-preview", "preview.sqlite"),
  );
  const DB = {
    prepare(sql) {
      const s = sqlite.prepare(sql);
      return {
        bind(...args) {
          return {
            all: async () => ({ results: s.all(...args) }),
            first: async () => s.get(...args),
            run: async () => s.run(...args),
          };
        },
      };
    },
  };
  const files = {},
    secret = randomBytes(32).toString("hex");
  await run(
    {
      DB,
      ARCHIVE_KEY: secret,
      ARCHIVES: { put: async (k, v) => (files[k] = v) },
    },
    new Date("2026-02-01T00:00:00Z"),
  );
  assert.equal(Object.keys(files).length, 3);
  const open = runInNewContext(
    readFileSync("public/studio.js", "utf8") + "\nprotect3",
    { crypto, TextEncoder, TextDecoder, atob, btoa },
  );
  const restored = await open(
    JSON.parse(Object.values(files)[0]),
    secret,
    "open",
  );
  assert.ok(restored.assets[0].file.startsWith("data:application/pdf;base64,"));
  assert.equal(restored.leads.length, 1);
  sqlite.close();
  await get("manage-request", { act: "verify", id, reference: "TEST-001" });
  await get("manage-request", request);
  await get("restore", { ...old, confirm: "RESTORE" });
  const after = await get("export");
  for (const k of [
    "leads",
    "follow",
    "rights",
    "messages",
    "subscriptions",
    "assets",
  ])
    assert.equal(after[k].length, 0, k);
  await call("/api/files/" + lead.attachment, undefined, 404);
  const d = await get("state");
  await get("save", {
    kind: "options",
    items: [
      {
        ...d.options,
        v3: {
          pages: {
            "en/privacy": {
              title: "Privacy updated",
              body: "Policy text",
              at: "2026-12-01",
              rev: "1",
              on: true,
            },
          },
        },
      },
    ],
  });
  assert.ok(
    (await (await call("/privacy")).text()).includes("Privacy updated"),
  );
  await get("restore", { ...after, version: 2, confirm: "RESTORE" });
  console.log(
    "OK · OTP, consent withdrawal, support scope, revocation, verified erasure, restore suppression, encrypted scheduled backup and V2 import",
  );
} finally {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  rmSync(dir, { recursive: true, force: true });
}
