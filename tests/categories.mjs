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
  const opts = async (fields, status = 200) => {
    const d = await state();
    return call(
      "/api/save",
      {
        kind: "options",
        items: [{ ...d.options, ...fields }],
        settingsVersion: d.settingsVersion,
      },
      status,
    );
  };
  const item = {
    ...data.products.find((p) => p.id !== "e-series"),
    id: "qa-poster",
    group: "led-posters",
    name: "QA Poster",
    active: false,
  };
  const c = {
    id: item.group,
    parent: Object.keys(data.groups)[0],
    labels: { en: "LED Posters", zh: "LED 海报屏", de: "LED Plakate" },
  };
  const path = "/products/" + c.id;
  const saveP = (p, status = 200) =>
    call("/api/save", { kind: "products", items: [p] }, status);
  await saveP(item, 400);
  await opts({ categories: [c, c] }, 400);
  await opts({ categories: [{ ...c, id: "constructor" }] }, 400);
  await opts({ categories: [{ ...c, parent: c.id }] }, 400);
  await opts({ categories: [c] });
  assert.equal((await state()).groups[c.id][0], c.labels.en);
  await saveP(item);
  await call(path, undefined, 404);
  assert.doesNotMatch(await html("/"), /led-posters/);
  assert.doesNotMatch(await html("/sitemap.xml"), /led-posters/);
  await opts({ categories: [] }, 409);
  item.active = true;
  await saveP(item);
  assert.match(await html(path), /QA Poster/);
  assert.match(await html("/products/" + c.parent), /QA Poster/);
  assert.match(await html("/de" + path), /LED Plakate/);
  assert.match(await html("/zh/"), /LED 海报屏/);
  assert.match(await html("/"), /href="\/products\/led-posters"/);
  assert.match(await html("/sitemap.xml"), /products\/led-posters/);
  const catalog = await (await call("/api/catalog")).json();
  assert.equal(catalog.groups[c.id][0], c.labels.en);
  assert.equal(catalog.products.find((p) => p.id === item.id).group, c.id);
  assert.match(await html("/product/" + item.id), /LED Posters/);
  const {
    design,
    rev: version,
    pages,
    groups,
  } = await (await call("/api/visual")).json();
  assert(pages.includes(path));
  assert(groups[c.id]);
  design.changes["products:qa-poster:name"] = "Edited Poster";
  await call("/api/visual", { version, design, path, action: "publish" });
  const archive = await (await call("/api/export")).json();
  await call("/api/delete", { kind: "products", id: item.id });
  await opts({ categories: [] });
  assert(!(await state()).groups[c.id]);
  await call("/api/restore", { ...archive, confirm: "RESTORE" });
  assert.match(await html(path), /Edited Poster/);
  assert.equal((await state()).groups[c.id][0], c.labels.en);
  assert.equal((await state()).products.length, data.products.length + 1);
  console.log(
    "OK · V5.3 categories, draft visibility, validation, translations, sitemap, visual editing, catalog, removal protection and restore",
  );
} finally {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  rmSync(dir, { recursive: true, force: true });
}
