import { langs, translate, industries, actual } from "./languages.js";
import { groupMap } from "./categories.js";
import { wording } from "./pages.js";
export const pagePath = (p) => "/page/" + p.slug;
export const sitePages = (o, all = false) =>
  (o.standalone || []).filter((p) => all || p.on);
export const titles = (p, code) => p.words[code]?.title || p.words.en.title;
export function defaultMenu(o) {
  const entry = (url, en, zh, key = "", children = []) => ({
    url,
    labels: Object.fromEntries(
      langs.map((c, i) => [
        c,
        o.visual?.text?.[c + ":" + key] ||
          (typeof en === "function"
            ? en(c, i)
            : c === "zh"
              ? zh
              : translate(en, c)),
      ]),
    ),
    children,
  });
  return [
    entry("", "Products", "产品中心", "nav-label", [
      entry("/products", "All products", "全部产品"),
      ...Object.entries(groupMap(o)).map(([k, x]) =>
        entry("/products/" + k, x.length > 2 ? (c, i) => x[i] : x[0], x[1]),
      ),
    ]),
    entry(
      "",
      "Solutions",
      "解决方案",
      "nav-solutions",
      industries.map(([key, en, zh]) =>
        entry("/solutions/" + key, en, zh, "use:" + key),
      ),
    ),
    entry("", "Resources", "资源中心", "nav-resources", [
      entry("/resources", "Display Guides", "选型指南"),
      entry(
        "/articles",
        (_, i) =>
          ["Articles", "文章中心", "Artikel", "Articles", "Artículos"][i],
      ),
      entry(
        "/news",
        (_, i) =>
          [
            "Industry news",
            "行业新闻",
            "Branchennachrichten",
            "Actualités du secteur",
            "Noticias del sector",
          ][i],
      ),
      entry("/downloads", "Downloads", "下载中心"),
      entry("/compare", "Compare", "对比"),
      entry("/list", "Quote list", "询价清单"),
      entry("/saved", (c) => wording(c).saved),
      entry("/policies", (c) => wording(c).legal),
      entry("/quote?intent=distributor", (c) => wording(c).distributor),
    ]),
    entry("/about", "About", "关于我们", "nav-about"),
    entry(
      "/contact",
      (_, i) => ["Contact", "联系我们", "Kontakt", "Contact", "Contacto"][i],
    ),
  ];
}
export function cleanStructure(x, str, fail) {
  const raw = x.standalone || [],
    ids = new Set();
  if (!Array.isArray(raw) || raw.length > 60)
    fail(400, "最多创建 60 个独立页面");
  const standalone = raw.map((p) => {
    const slug = str(p?.slug, 60);
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || ids.has(slug))
      fail(400, "短网址重复或格式不正确");
    ids.add(slug);
    const words = {};
    for (const lang of langs) {
      const title = str(p.words?.[lang]?.title),
        body = str(p.words?.[lang]?.body, 12000);
      if (title || body) words[lang] = { title, body };
    }
    if (!words.en?.title || (p.on && !words.en.body))
      fail(400, "请填写英文标题，发布前请补充英文正文");
    return { slug, on: p.on === true, words };
  });
  const read = (items, level) => {
    if (!Array.isArray(items) || items.length > (level ? 80 : 12))
      fail(400, level ? "每个下拉菜单最多 80 项" : "顶部最多 12 个栏目");
    return items.map((item) => {
      const url = str(item?.url, 600);
      const children = level ? [] : read(item?.children || [], true);
      if (level && item?.children?.length)
        fail(400, "仅支持一级栏目和一级下拉菜单");
      if (!url && !children.length)
        fail(400, "请选择目标页面，或给分组添加子栏目");
      if (url.startsWith("https://")) {
        let u;
        try {
          u = new URL(url);
        } catch {}
        if (
          !u ||
          u.username ||
          u.password ||
          !/^https:\/\/[^/]/.test(url) ||
          /[\x00-\x20\\<>"`]/.test(url)
        )
          fail(400, "外部网址需使用有效的 HTTPS 链接");
      } else if (
        url &&
        (!/^\/[a-z0-9/-]*(?:\?intent=[a-z-]+)?$/.test(url) ||
          url.includes("//") ||
          /^\/(?:api|admin|media|img)(?:\/|$)/.test(url))
      )
        fail(400, "请选择站内页面或填写完整的 HTTPS 网址");
      const labels = Object.fromEntries(
        langs.map((c) => [c, str(item?.labels?.[c], 90)]),
      );
      if (!labels.en) fail(400, "请填写每个栏目的英文名称");
      return { labels, url, hidden: item.hidden === true, children };
    });
  };
  return {
    standalone,
    topMenu: x.topMenu == null ? null : read(x.topMenu, false),
  };
}
export function menuHTML(rows, paths, code, pre, o, e, arrow) {
  const valid = new Set(paths);
  const href = (it) => {
    if (it.hidden || !it.url) return "";
    const external = it.url.startsWith("https://"),
      [path, query] = it.url.split("?");
    if (!external && !valid.has(path)) return "";
    const u = external
      ? it.url
      : actual(pre + path, o) + (query ? "?" + query : "");
    return `<a href="${e(u)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${e(it.labels[code] || it.labels.en)}</a>`;
  };
  return rows
    .filter((x) => !x.hidden)
    .map((it) => {
      const items = it.children.map(href).join(""),
        self = href(it);
      return items
        ? `<details><summary>${e(it.labels[code] || it.labels.en)}${arrow}</summary><div>${self}${items}</div></details>`
        : self;
    })
    .join("");
}
// When a page is permanently removed, discard only its own blocks and internal references.
export function prunePages(before, next) {
  for (const old of before.standalone || []) {
    if (next.standalone.some((p) => p.slug === old.slug)) continue;
    const path = pagePath(old);
    const layout = next.visual?.layouts?.[path];
    if (layout) {
      for (const row of layout.filter((b) => b.id.startsWith("b-")))
        for (const map of ["text", "images", "urls"])
          for (const key of Object.keys(next.visual[map] || {}))
            if (key.split(":").includes(row.id)) delete next.visual[map][key];
      delete next.visual.layouts[path];
    }
    for (const c of langs)
      delete next.seoPages[(c === "en" ? "" : "/" + c) + path];
    if (next.topMenu) {
      for (const node of next.topMenu) {
        node.children = node.children.filter((x) => x.url !== path);
        if (node.url === path) node.url = "";
      }
      next.topMenu = next.topMenu.filter((x) => x.url || x.children.length);
    }
  }
}
