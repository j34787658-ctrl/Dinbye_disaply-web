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

  const path = "/page/factory-tour",
    doc = {
      slug: "factory-tour",
      on: false,
      words: {
        en: { title: "Factory Tour", body: "Confidential draft" },
        zh: { title: "工厂介绍", body: "生产流程" },
      },
    };
  const html = async (path) => (await call(path)).text();
  const save = async (fields, expected = 200) => {
    const current = await state();
    return call(
      "/api/save",
      {
        kind: "options",
        items: [{ ...current.options, ...fields }],
        settingsVersion: current.settingsVersion,
      },
      expected,
    );
  };
  const menu = data.menuDefaults;
  const entry = { url: path, labels: { en: "Factory Tour", zh: "工厂介绍" } };
  menu.at(-1).children.push(entry);
  await save({ standalone: [doc, doc] }, 400);
  await save({ topMenu: [{ ...entry, url: "javascript:alert(1)" }] }, 400);
  await save({ topMenu: [{ ...entry, url: "//example.org/" }] }, 400);
  await save({ standalone: [doc], topMenu: menu });
  await call(path, undefined, 404);
  for (const url of ["/", "/zh/", "/site-map", "/sitemap.xml"])
    assert.doesNotMatch(await html(url), /factory-tour|Confidential draft/);
  const { rev: version, design } = await (await call("/api/visual")).json();
  design.visual.layouts[path] = [
    { type: "main", id: "main" },
    { type: "gallery", id: "b-samples" },
  ];
  design.changes["standalone:factory-tour:en-body"] = "New production tour";
  await call("/api/visual", { version, design, path, action: "publish" });
  await call(path, undefined, 404);
  const draft = (await state()).options.standalone[0];
  assert.equal(draft.words.en.body, "New production tour");
  await save({ standalone: [{ ...draft, on: true }] });
  assert.match(await html("/"), /href="\/page\/factory-tour"/);
  assert.match(await html("/zh/"), /href="\/zh\/page\/factory-tour">工厂介绍/);
  assert.match(await html(path), /New production tour[^]*x-gallery/);
  assert.match(await html("/site-map"), /factory-tour/);
  assert.match(await html("/sitemap.xml"), /zh\/page\/factory-tour/);
  assert.doesNotMatch(await html("/sitemap.xml"), /fr\/page\/factory-tour/);
  assert.match(await html("/fr" + path), /noindex/);
  await save({ topMenu: [{ ...entry, hidden: true }] });
  assert.doesNotMatch(await html("/"), /factory-tour/);
  await call(path);
  await save({
    topMenu: menu,
    seoPages: { [path]: { slug: "showroom", title: "Showroom overview" } },
  });
  assert.match(await html("/"), /href="\/p\/showroom"/);
  assert.match(await html("/p/showroom"), /<title>Showroom overview<\/title>/);
  const archive = await (await call("/api/export")).json();
  await save({ standalone: [] });
  const cleaned = (await state()).options;
  assert.ok(
    !cleaned.visual.layouts[path] &&
      !cleaned.seoPages[path] &&
      !JSON.stringify(cleaned.topMenu).includes(path),
  );
  await call(path, undefined, 404);
  await call("/api/restore", { ...archive, confirm: "RESTORE" });
  assert.match(await html("/p/showroom"), /New production tour/);
  console.log(
    "OK · V5.2 menus, drafts, visual layouts, translated pages, noindex, aliases, removal and restore",
  );
} finally {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  rmSync(dir, { recursive: true, force: true });
}
