import { pagePath, sitePages, titles } from "./navigation.js";
import { publishedPaths } from "./pages.js";
import { postPath } from "./layout.js";
import { groupMap } from "./categories.js";
import { model, cleanVisual } from "./visual.js";
import { render, links } from "./render.js";
import { actual, splitPath } from "./languages.js";
import { snapshot } from "./services.js";

const editablePages = (d) => [...new Set([
  ...sitePages(d.options, true).map(pagePath),
  ...links(
    d.products.filter((p) => p.active),
    d.posts.filter((p) => p.active),
    groupMap(d.options),
  ),
  ...publishedPaths(d.options.v3),
])];
const ownerKey = (actor, role) => JSON.stringify([actor, role]);
const mismatch = "站点内容已更新，请刷新编辑器后再编辑，避免覆盖他人的更改。";
async function ensureDraft(db) {
  await db
    .prepare(
      "CREATE TABLE IF NOT EXISTS visual_drafts(owner TEXT PRIMARY KEY, version TEXT, saved TEXT, draft TEXT)",
    )
    .run();
}

import { entry } from "./entry.js";
export async function designAPI({
  r,
  u,
  p,
  db,
  query,
  actor,
  role,
  json,
  fail,
  clean,
  str,
  picture,
  digest,
  merge,
  env,
}) {
  if (!["admin", "editor"].includes(role)) fail(403, "仅限管理员和运营");
  if (p === "/api/visual-access") return json({ edit: true, entry });
  // Load only public content. No lead data or secrets ever go to the preview.
  const rows = (
    await db.prepare("SELECT kind,id,body FROM content ORDER BY kind,id").all()
  ).results;
  const rev = await digest(JSON.stringify(rows)),
    d = structuredClone(merge(rows)),
    owner = ownerKey(actor, role);
  if (r.method === "GET") {
    await ensureDraft(db);
    const saved = await query(
      "SELECT * FROM visual_drafts WHERE owner=?",
      owner,
    ).first();
    const pages = editablePages(d);
    const media = [
      ...(d.options.v3?.media || []),
      { url: d.settings.hero, alt: "原首页首图" },
      ...d.products
        .filter((p) => p.active)
        .map((x) => ({ url: x.image, alt: x.cn || x.name })),
      ...d.posts
        .filter((p) => p.active)
        .map((x) => ({ url: x.image, alt: x.cn || x.name })),
    ];
    // Only list public assets referenced by the site or this user's own draft.
    for (const item of [
      d.options.visual,
      saved ? JSON.parse(saved.draft).visual : null,
    ]) {
      if (!item) continue;
      for (const slide of item.slides) {
        for (const url of [slide.image, slide.mobile])
          if (url)
            media.push({
              url,
              alt: slide.words.zh.alt || slide.words.zh.title,
            });
      }
      for (const [key, url] of Object.entries(item.images))
        if (url) media.push({ url, alt: key });
    }
    const labels = Object.fromEntries([
      ...pages.filter(x=>x.startsWith("/guides/")).map(x=>[x,"选购指南 · "+x.slice(8)]),
      ...sitePages(d.options, true).map((p) => [
        pagePath(p),
        "独立页 · " + titles(p, "zh") + (p.on ? "" : " · 草稿"),
      ]),
      ...d.products
        .filter((x) => x.active)
        .map((x) => ["/product/" + x.id, "产品 · " + (x.cn || x.name)]),
      ...d.posts
        .filter((x) => x.active)
        .map((x) => [
          postPath(x),
          (x.channel === "news" ? "新闻 · " : "文章 · ") + (x.cn || x.name),
        ]),
    ]);
    const aliases = Object.fromEntries(
      Object.keys(d.options.seoPages || {}).map((k) => [
        actual(k, d.options),
        k,
      ]),
    );
    return json({
      rev,
      actor,
      pages,
      labels,
      aliases,
      media,
      groups: groupMap(d.options),
      homeBlocks: model(d.settings, d.options, d.products).layouts["/"],
      homepage: d.options.modules.includes("hero"),
      max: env.FILES ? 5000000 : 800000,
      saved: saved
        ? {
            time: saved.saved,
            stale: saved.version !== rev,
            draft: JSON.parse(saved.draft),
          }
        : null,
      design: { visual: model(d.settings, d.options, d.products), changes: {} },
    });
  }
  const { readonly, action, path = "/", design, version } = await r.json();
  if (version !== rev) fail(409, mismatch);
  if (action === "discard") {
    await ensureDraft(db);
    await query("DELETE FROM visual_drafts WHERE owner=?", owner).run();
    return json({ ok: true });
  }
  if (
    !design ||
    !design.changes ||
    typeof design.changes !== "object" ||
    !["preview", "draft", "publish"].includes(action)
  )
    fail();
  const vis = cleanVisual(design.visual, str, picture, fail),
    lead = vis.slides.find((s) => s.id === "lead");
  const originalDeck = model(d.settings, d.options, d.products);
  const beforeSettings = JSON.stringify(d.settings),
    pending = new Map();
  if (!vis.layouts["/"]) vis.layouts["/"] = originalDeck.layouts["/"];
  d.options.modules = vis.layouts["/"]
    .filter((x) => !x.hidden)
    .map((x) => x.id);
  d.options.visual = vis;
  if (lead) {
    const w = lead.words;
    Object.assign(d.settings, {
      title: w.en.title,
      subtitle: w.en.desc,
      cnTitle: w.zh.title,
      cnSubtitle: w.zh.desc,
      hero: lead.image,
    });
    for (const k of ["de", "fr", "es"]) {
      const prev = originalDeck.slides.find((x) => x.id === "lead")?.words[k];
      if (prev?.title !== w[k].title) d.options[k + "Title"] = w[k].title;
      if (prev?.desc !== w[k].desc) d.options[k + "Subtitle"] = w[k].desc;
    }
  }
  for (const [key, x] of Object.entries(design.changes)) {
    const [type, id, field, ...rest] = key.split(":");
    if (rest.length || !field || typeof x !== "string") fail();
    if (
      type === "settings" &&
      id === "main" &&
      ["logo", "about", "cnAbout", "email", "phone", "whatsapp"].includes(field)
    )
      d.settings[field] = x;
    else if (
      type === "options" &&
      id === "main" &&
      /^(?:banner|bannerCn|(?:de|fr|es)(?:About|Banner)|company|address|warranty|oem|certs)$/.test(
        field,
      )
    )
      d.options[field] = str(x, 4000);
    else if (
      type === "standalone" &&
      /^(en|zh|fr|de|es)-(title|body)$/.test(field)
    ) {
      const item = d.options.standalone?.find((p) => p.slug === id),
        [c, k] = field.split("-");
      if (!item) fail(409, "独立页面已被移除");
      const val = str(x, k === "body" ? 12000 : 150);
      if (!val && c === "en" && (item.on || k === "title"))
        fail(400, "英文标题及已发布的英文正文不能为空");
      item.words[c] ??= { title: "", body: "" };
      item.words[c][k] = val;
    } else if (
      ["products", "posts"].includes(type) &&
      [
        "name",
        "cn",
        "deName",
        "frName",
        "esName",
        "text",
        "zh",
        "de",
        "fr",
        "es",
        "image",
      ].includes(field)
    ) {
      const item = d[type].find((z) => z.id === id && z.active);
      if (!item) fail(409, "对应内容已下架");
      item[field] = x;
      pending.set(type + ":" + id, { kind: type, id, item });
    } else fail(400, "该字段请在原管理菜单中修改");
  }
  const entries = [];
  const prepare = (kind, id, obj) => {
    const cleaned = clean(kind, obj, groupMap(d.options));
    entries.push({ kind, id, body: JSON.stringify({ ...obj, ...cleaned }) });
    return cleaned;
  };
  if (JSON.stringify(d.settings) !== beforeSettings)
    d.settings = prepare("settings", "main", d.settings);
  for (const { kind, id, item } of pending.values())
    Object.assign(item, prepare(kind, id, item));
  if (JSON.stringify(d.options).length > 450000)
    fail(413, "网站设置容量不足，请精简文案或分批发布");
  // Preserve unrelated legacy settings, including consent version and hidden translations.
  entries.push({
    kind: "options",
    id: "main",
    body: JSON.stringify(d.options),
  });
  if (action === "preview") {
    if (
      !/^\/[a-z0-9/-]*$/.test(path) ||
      path.includes("//") ||
      !editablePages(d).includes(splitPath(path).path)
    )
      fail(400, "不支持此页面");
    const fields = {},
      url = new URL(path, u.origin);
    const page = render(
      url,
      d.products.filter((x) => x.active),
      d.posts.filter((x) => x.active),
      d.settings,
      true,
      !!env.FILES,
      {
        ...d.options,
        preview: false,
        editorPreview: true,
        editFields: readonly ? undefined : fields,
      },
    );
    return json({
      html: page.html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
        .replaceAll(" autofocus", ""),
      fields,
      live: actual(path, d.options),
    });
  }
  await ensureDraft(db);
  if (action === "draft") {
    const saved = new Date().toISOString();
    await query(
      "INSERT OR REPLACE INTO visual_drafts VALUES(?,?,?,?)",
      owner,
      rev,
      saved,
      JSON.stringify({ visual: vis, changes: design.changes }),
    ).run();
    return json({ saved });
  }
  // D1 batch runs the snapshot and guarded upsert together. Reject stale editors.
  const previous = entries.map(
    ({ kind, id }) =>
      rows.find((x) => x.kind === kind && x.id === id)?.body ?? null,
  );
  const writes = JSON.stringify(
    entries.map((entry, i) => ({ ...entry, previous: previous[i] })),
  );
  const result = await db.batch([
    ...snapshot(query, actor, "前台可视化编辑 · 发布前"),
    query(
      `WITH incoming AS MATERIALIZED (SELECT json_extract(value,'$.kind') kind,json_extract(value,'$.id') id,json_extract(value,'$.body') body,json_extract(value,'$.previous') previous FROM json_each(?)),
 ok AS MATERIALIZED (SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM incoming i LEFT JOIN content c ON c.kind=i.kind AND c.id=i.id WHERE c.body IS NOT i.previous))
 INSERT OR REPLACE INTO content SELECT kind,id,body FROM incoming CROSS JOIN ok RETURNING kind`,
      writes,
    ),
    query(
      "DELETE FROM visual_drafts WHERE owner=? AND version=? AND changes()>0",
      owner,
      rev,
    ),
  ]);
  if (!result.at(-2).results?.length) fail(409, mismatch);
  return json({ ok: true }, 200, { "X-Visual-Published": "1" });
}
