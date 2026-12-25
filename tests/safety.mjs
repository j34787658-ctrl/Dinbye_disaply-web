// Run against an isolated temporary local preview, never a live tenant.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { once } from "node:events";
import { randomBytes } from "node:crypto";
import { run } from "../maintenance/worker.js";
import { DatabaseSync } from "node:sqlite";
import { runInNewContext } from "node:vm";
import { access, mode, scan } from "../src/guard.js";
const dir = mkdtempSync(join(tmpdir(), "dinbye-"));
const proc = spawn(process.execPath, ["local.mjs"], {
  env: {
    ...process.env,
    DINBYE_TEST_SCAN: "pending",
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

  const other = cookie;
  await call("/dingbaiyiD5214/login", { password: pass });
  const admin = cookie;
  const state = async () => await (await call("/api/state")).json();
  const guard = async () => await (await call("/api/guard")).json();
  assert.equal((await guard()).active, true);
  assert.equal(
    (await (await call("/api/export", undefined, 428)).json()).step,
    true,
  );
  await call("/api/reauth", { password: "invalid" }, 403);
  await call("/api/revoke-others", {}, 428);
  await call("/api/reauth", { password: pass });
  await call("/api/export");
  await call("/api/revoke-others", {});
  cookie = other;
  await call("/api/state", undefined, 401);
  cookie = admin;
  const form = new FormData();
  for (const [key, value] of Object.entries({
    name: "QA",
    email: "test@example.org",
    message: "Test",
    consent: "on",
  }))
    form.append(key, value);
  const pdf = "%PDF-1.4\n% TEST\n%%EOF";
  form.append("file", new Blob([pdf]), "sample.pdf");
  const { id } = await (await call("/api/quote", form, 201)).json();
  const lead = (await state()).leads[0];
  assert.equal(lead.id, id);
  const link = "/api/files/" + lead.attachment;

  await call(link, undefined, 423);
  assert.equal((await guard()).queue[0].status, "pending");
  await call("/api/rescan", { id: lead.attachment });
  await call(link, undefined, 423);
  await call("/api/upload-policy", { value: "off" });
  assert.equal((await guard()).active, false);
  await call("/api/quote", form, 409);
  form.delete("file");
  await call("/api/quote", form, 201);
  assert.equal((await state()).leads.length, 2);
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

  const env = {
    DB,
    ARCHIVE_KEY: secret,
    ARCHIVE_MODE: "parts",
    ARCHIVES: {
      put: async (k, v) => {
        files[k] = v;
      },
    },
  };
  const date = new Date("2026-02-01T00:00:00Z");
  await assert.rejects(run(env, date), /quarantined/);
  assert.equal(Object.keys(files).length, 0);
  await call("/api/lead", { id, remove: true });
  const body = Buffer.alloc(148000, 41);
  for (let i = 0; i < 64; i++)
    sqlite
      .prepare("INSERT INTO assets VALUES(?,?,?,0)")
      .run(crypto.randomUUID(), "image/jpeg", body);
  for (let i = 0; i < 10; i++) await run(env, date);
  assert.equal(Object.keys(files).length, 60);
  await run(env, date);
  assert.equal(Object.keys(files).length, 67);
  const open = runInNewContext(
    readFileSync("public/studio.js", "utf8") + "\nprotect3",
    { crypto, TextEncoder, TextDecoder, atob, btoa },
  );

  const manifest = await open(
    JSON.parse(Object.entries(files).find(([k]) => k.includes("daily-"))[1]),
    secret,
    "open",
  );
  assert.equal(manifest.parts, true);
  assert.equal(manifest.assets.length, 64);
  const a = manifest.assets[0];
  const encrypted = files["dinbye/parts/" + a.part];
  const decrypted = await open(JSON.parse(encrypted), secret, "open");
  assert.equal(a.id, decrypted.id);
  assert.equal(decrypted.file.split(",")[1], body.toString("base64"));
  await run(env, new Date("2026-02-02T00:00:00Z"));
  assert.equal(Object.keys(files).length, 68);
  assert.equal(sqlite.prepare("SELECT COUNT(*) n FROM archive6").get().n, 64);
  sqlite.exec("UPDATE guard6 SET seen=1");
  await call("/api/state", undefined, 401);
  sqlite.close();
  const u = new URL("https://example.invalid/dingbaiyiD5214"),
    fail = (n) => {
      throw Error(String(n));
    };
  await assert.rejects(
    access({ PREVIEW_READONLY: "1" }, new Request(u), "/dingbaiyiD5214", u, fail),
    /403/,
  );
  await assert.rejects(
    access({ ADMIN_HOSTS: "other.invalid" }, new Request(u), "/dingbaiyiD5214", u, fail),
    /403/,
  );
  await assert.rejects(
    access(
      { ACCESS_TEAM: "sample", ACCESS_AUD: "example" },
      new Request(u),
      "/dingbaiyiD5214",
      u,
      fail,
    ),
    /403/,
  );
  await access(
    { ACCESS_TEAM: "sample", ACCESS_AUD: "example" },
    new Request(u),
    "/api/quote",
    u,
    fail,
  );
  assert.equal(mode({}), "off");
  for (const clean of [true, false])
    assert.equal(
      await scan(
        { SCANNER: { fetch: async () => Response.json({ clean }) } },
        "image/png",
        body,
      ),
      clean ? "clean" : "blocked",
    );
  console.log(
    "OK · V6 reauthentication, idle timeout, session revocation, access policy, quarantine, text inquiry, 64 files >8 MiB, encrypted manifest, part recovery and reuse",
  );
} finally {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  rmSync(dir, { recursive: true, force: true });
}
