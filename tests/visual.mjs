// Isolated DB. DINBYE_PREVIOUS_DIR can point to an unpacked previous build to exercise a real in-place upgrade.
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import assert from "node:assert/strict";
const dir = mkdtempSync(join(tmpdir(), "dinbye-4-")),
  base = "http://127.0.0.1:8788";
const editor = crypto.randomUUID(),
  sales = crypto.randomUUID();
let cookie = "",
  proc;
async function start(cwd) {
  cookie = "";
  proc = spawn(process.execPath, ["local.mjs"], {
    cwd,
    env: {
      ...process.env,
      HOME: dir,
      USERPROFILE: dir,
      DINBYE_TEST_EDITOR: editor,
      DINBYE_TEST_SALES: sales,
    },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const [msg] = await Promise.race([
    once(proc.stdout, "data"),
    once(proc, "exit").then(() => {
      throw Error("Close the preview before running this test");
    }),
  ]);
  return String(msg).match(/[0-9a-f-]{36}/)[0];
}
async function stop() {
  if (proc && proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
}
async function call(path, body, status = 200) {
  const r = await fetch(base + path, {
    headers: { Origin: base, Cookie: cookie },
    method: body ? "POST" : "GET",
    body: body instanceof FormData ? body : JSON.stringify(body),
  });
  if (r.status !== status)
    throw Error(
      path +
        " " +
        r.status +
        " instead of " +
        status +
        " " +
        (await r.text()).slice(0, 150),
    );
  if (r.headers.has("set-cookie"))
    cookie = r.headers.get("set-cookie").split(";")[0];
  return r;
}
const json = async (...args) => (await call(...args)).json(),
  state = () => json("/api/state"),
  visual = () => json("/api/visual"),
  home = async () => (await call("/")).text(),
  save = (kind, item) => call("/api/save", { kind, items: [item] });
try {
  const previous = await start(
    process.env.DINBYE_PREVIOUS_DIR ||
      process.env.DINBYE_V31_DIR ||
      process.cwd(),
  );
  await call(process.env.DINBYE_PREVIOUS_DIR||process.env.DINBYE_V31_DIR?"/api/login":"/dingbaiyiD5214/login", { password: previous });
  const old = await state();
  if (old.features.stepUp) await call("/api/reauth", { password: previous });
  const bytes = readFileSync("public/img/pic17.webp");
  const file = new FormData();
  file.append("file", new Blob([bytes]), "test.webp");
  const { image } = await json("/api/upload", file);
  await save("settings", {
    ...old.settings,
    title: "V31 original",
    hero: image,
  });
  await save("options", {
    ...old.options,
    banner: "Keep this",
    deTitle: "Deutsche Anzeige",
  });
  await save("products", { ...old.products[0], name: "Legacy product" });
  const quote = new FormData();
  for (const [k, v] of Object.entries({
    name: "QA",
    email: "test@example.org",
    message: "Example",
    consent: "on",
  }))
    quote.append(k, v);
  const pdf = "%PDF-1.4\n% TEST\n%%EOF";
  quote.append("file", new Blob([pdf]), "sample.pdf");
  await call("/api/quote", quote, 201);
  const original = await state(),
    archive = await json("/api/export");
  await stop();
  const current = await start(process.cwd());
  await call("/api/visual", undefined, 401);
  await call("/dingbaiyiD5214/login", { password: current });
  await call("/api/reauth", { password: current });
  const init = await visual(),
    after = await state();
  // Only product 0 was saved to D1. The remaining seed records inherit the updated copy and wireless terminology.
  const { products: defaults } = await import("../src/catalog.js");
  assert.deepEqual(
    after.products,
    original.products.map((p, i) => {
      if (i === 0) return p;
      const seed = defaults.find((d) => d.id === p.id);
      return {
        ...p,
        text: seed.text,
        zh: seed.zh,
        specs: p.specs.replaceAll("Wireless / 无线", "Wireless"),
      };
    }),
  );
  for (const key of ["posts", "settings", "options", "leads"])
    assert.deepEqual(after[key], original[key], key);
  const keep = async () => {
    const now = await state();
    assert.deepEqual(now.leads, original.leads);
    assert.equal(now.options.banner, "Keep this");
    assert.equal(
      await (await call("/api/files/" + original.leads[0].attachment)).text(),
      pdf,
    );
    assert.deepEqual(
      Buffer.from(await (await call(image)).arrayBuffer()),
      bytes,
    );
  };
  await keep();
  for (const path of init.pages) {
    const preview = await json("/api/visual", {
      design: init.design,
      version: init.rev,
      action: "preview",
      path,
    });
    assert.match(preview.html, /data-v=/, path);
    assert.doesNotMatch(preview.html, /<script\b/i, path);
  }
  const { design, rev: version } = init,
    slides = design.visual.slides;
  const action = (action, status = 200, extra = {}) =>
    json("/api/visual", { design, version, action, ...extra }, status);
  assert.equal(slides.length, 3);
  assert.equal(slides[0].image, image);
  assert.equal(slides[0].words.de.title, "Deutsche Anzeige");
  slides[0].words.en.title = "V4 public";
  slides[1].hidden = true;
  design.changes["products:" + original.products[0].id + ":name"] =
    "V4 product";
  design.visual.text["en:nav-label"] = "New Menu";
  slides[0].words.en.url = "javascript:alert(1)";
  await action("publish", 400);
  slides[0].words.en.url = "//bad.invalid";
  await action("draft", 400);
  slides[0].words.en.url = "/products";
  const preview = await action("preview");
  assert.match(preview.html, /data-v=/);
  assert.doesNotMatch(preview.html, /<script\b/i);
  assert.match(preview.html, /V4 public/);
  assert.match(preview.html, /New Menu/);
  await action("draft");
  assert.equal(
    (await visual()).saved.draft.visual.slides[0].words.en.title,
    "V4 public",
  );
  assert.doesNotMatch(await home(), /V4 public|V4 product|data-v=/);
  await call("/api/logout", {});
  await call("/dingbaiyiD5214/login", { password: editor });
  assert.equal((await visual()).saved, null);
  await call("/api/logout", {});
  await call("/dingbaiyiD5214/login", { password: sales });
  await call("/api/visual", undefined, 403);
  await call("/api/visual-access", undefined, 403);
  await call("/api/logout", {});
  await call("/dingbaiyiD5214/login", { password: current });
  await call("/api/reauth", { password: current });
  await action("publish");
  await action("publish", 409);
  const published = await visual();
  assert.equal(published.saved, null);
  const live = await home();
  assert.match(live, /V4 public/);
  assert.match(live, /New Menu/);
  assert.doesNotMatch(live, /data-v=|data-slide="signage"/);
  assert.equal(
    (await state()).products.find((x) => x.id === original.products[0].id).name,
    "V4 product",
  );
  await keep();
  const inclusive = await json("/api/export");
  const snapshot = (await json("/api/snapshots")).list[0];
  await save("options", original.options);
  assert.match(await home(), /New Menu/);
  const next = await visual();
  for (const n of [1, 0]) {
    next.design.visual.slides = slides.slice(0, n);
    const { html } = await action("preview", 200, {
      version: next.rev,
      design: next.design,
      readonly: true,
    });
    assert.equal((html.match(/data-slide=/g) || []).length, n);
    assert.equal((html.match(/<h1\b/g) || []).length, 1);
  }
  await call("/api/restore", { snapshot: snapshot.id });
  assert.match(await home(), /V31 original/);
  await keep();
  await call("/api/restore", { ...inclusive, confirm: "RESTORE" });
  assert.match(await home(), /V4 public/);
  await keep();
  await call("/api/restore", { ...archive, confirm: "RESTORE" });
  await keep();
  console.log(
    "OK · " +
      (process.env.DINBYE_PREVIOUS_DIR || process.env.DINBYE_V31_DIR
        ? "previous → V6.3"
        : "V6") +
      " content, uploads, inquiry, attachment, URL rules, roles, drafts, publish, conflict, legacy settings, slides and recovery",
  );
} finally {
  await stop();
  rmSync(dir, { recursive: true, force: true });
}
