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
  const save = (item, status = 200) =>
    call("/api/save", { kind: "posts", items: [item] }, status);
  const news = {
    ...data.posts[0],
    id: "press-one",
    name: "Press A",
    cn: "行业新闻甲",
    channel: "news",
    date: "2026-10-25",
    source: "https://example.org/report",
    pinned: true,
    active: false,
  };
  const route = "/news/press-one";
  await save({ ...news, source: "javascript:alert(1)" }, 400);
  await save({ ...news, date: "2026-02-30" }, 400);
  await save(news);
  await call(route, undefined, 404);
  assert.doesNotMatch(await html("/sitemap.xml"), /\/news(?:<|\/)/);
  news.active = true;
  await save(news);
  await save({
    ...news,
    name: "Press B",
    date: "2026-11-01",
    id: "press-two",
    pinned: false,
  });
  const index = await html("/news");
  assert.ok(
    index.includes("Press A") &&
      index.indexOf("Press A") < index.indexOf("Press B"),
  );
  assert.match(await html("/zh/"), /行业新闻甲/);
  assert.doesNotMatch(await html("/articles"), /Press A/);
  assert.match(await html("/sitemap.xml"), /\/news\/press-one/);
  const detail = await html(route);
  for (const target of [
    "NewsArticle",
    "2026-10-25",
    "https://example.org/report",
  ])
    assert.ok(detail.includes(target), target);
  const prefs = {
    kind: "options",
    settingsVersion: data.settingsVersion,
    items: [
      {
        ...data.options,
        seoPages: {
          ...data.options.seoPages,
          [route]: {
            focus: "admin-only",
            related: ["other-private-term"],
            title: "News for specifiers",
            desc: "Latest reports from the display industry.",
          },
        },
      },
    ],
  };
  await call("/api/save", prefs);
  await call("/api/save", prefs, 409);
  assert.match(await html(route), /<title>News for specifiers<\/title>/);
  assert.doesNotMatch(await html(route), /admin-only|other-private-term/);
  const { design, rev: version } = await (await call("/api/visual")).json(),
    vis = design.visual;
  const run = (action, status = 200) =>
    call("/api/visual", { design, version, action }, status);
  vis.layouts["/about"] = [{ id: "b-news", type: "press" }];
  await run("preview", 400);
  vis.layouts["/about"].push({ id: "main", type: "main" });
  vis.layouts["/"].unshift(
    { id: "b-demo", type: "split", tone: "ink" },
    { id: "b-hide", type: "text", hidden: true },
  );
  vis.text["en:block:b-demo:title"] = "Custom layout";
  vis.images["block:b-demo:img0"] = "/img/pic11.webp";
  vis.urls["en:block:b-demo:action"] = "/about";
  const profile = "https://www.linkedin.com/company/example/";
  for (const url of [
    "javascript:alert(1)",
    "http://example.com",
    "https://user:pass@example.com/",
    "/about",
  ]) {
    vis.social = { links: [{ label: "LinkedIn", url }] };
    await run("preview", 400);
  }
  vis.social = {
    position: "brand",
    links: [
      { label: "LinkedIn", url: profile },
      { label: "Test <tag>", url: "https://example.org/about" },
    ],
  };
  const preview = await (await run("preview")).json();
  assert.ok(preview.html.includes(profile));
  assert.match(preview.html, /Test &lt;tag&gt;/);
  assert.doesNotMatch(await html("/about"), /linkedin.com/);
  assert.match(preview.html, /Custom layout/);
  await run("draft");
  assert.doesNotMatch(await html("/"), /Custom layout/);
  await run("publish");
  const check = async () => {
    const home = await html("/");
    assert.match(
      home,
      /data-block="b-demo"[^]*?Custom layout[^]*?src="\/img\/pic11.webp"/,
    );
    assert.doesNotMatch(home, /data-block="b-hide"/);
    for (const path of [
      "/",
      "/about",
      "/zh/news",
      "/fr/products",
      "/privacy",
    ]) {
      const page = await html(path);
      assert.ok(
        page.includes(
          'target="_blank" rel="noopener noreferrer" href="' + profile + '"',
        ),
      );
      assert.doesNotMatch(page, /insertArea|manageNetworks/);
    }
    assert.match(await html("/about"), /Press A/);
    const options = (await state()).options;
    assert.equal(options.seoPages[route].focus, "admin-only");
    assert.equal(options.visual.layouts["/"][0].id, "b-demo");
  };
  await check();
  await call("/api/save", {
    kind: "options",
    items: [(await state()).options],
  });
  await check();
  const archive = await (await call("/api/export")).json();
  await call("/api/delete", { kind: "posts", id: news.id });
  await call(route, undefined, 404);
  assert.doesNotMatch(await html("/about"), /Press A/);
  await call("/api/restore", { ...archive, confirm: "RESTORE" });
  await check();
  console.log(
    "OK · V5.1 social links, layouts, news, drafts, publication, keywords, conflicts, sitemap and backup restoration",
  );
} finally {
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  rmSync(dir, { recursive: true, force: true });
}
