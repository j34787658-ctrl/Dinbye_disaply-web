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
  assert.equal(data.products.length, 53);
  const post = { ...data.posts[0], id: "preview-check", active: false };
  await call("/api/save", { kind: "posts", items: [post], insert: true });
  await call("/resources/preview-check", undefined, 404);
  post.active = true;
  await call("/api/save", { kind: "posts", items: [post] });
  await call("/zh/resources/preview-check");
  await call("/api/delete", { kind: "posts", id: post.id });
  await call("/resources/preview-check", undefined, 404);
  const form = new FormData();
  const bytes = readFileSync("public/img/pic17.webp");
  const upload = new FormData();
  upload.append("file", new Blob([bytes]), "panel.webp");
  const image = (await (await call("/api/upload", upload)).json()).image;
  assert.ok(bytes.equals(Buffer.from(await (await call(image)).arrayBuffer())));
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
  assert.equal(await (await call(link)).text(), pdf);
  await call("/api/logout", {});
  await call(link, undefined, 401);
  await call("/dingbaiyiD5214/login", { password: pass });
  await call("/api/reauth", { password: pass });
  await call("/api/lead", { id, remove: true });
  await call(link, undefined, 404);
  console.log(
    "OK · sessions, articles, publication, binary image, inquiry, private attachment and deletion",
  );
} finally {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  rmSync(dir, { recursive: true, force: true });
}
