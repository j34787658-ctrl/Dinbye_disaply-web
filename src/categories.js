import { groups as original } from "./catalog.js";
import { langs } from "./languages.js";
// Pass the visible products to omit empty custom categories in public listings.
// The editor needs every category, even before its first product is published.
export function groupMap(options = {}, products) {
  const groups = { ...original };
  const live =
    products &&
    new Set(products.filter((p) => p.active !== false).map((p) => p.group));
  for (const c of options.categories || []) {
    if (live && !live.has(c.id)) continue;
    groups[c.id] = langs.map((lang) => c.labels[lang] || c.labels.en);
  }
  return groups;
}
export function cleanCategories(rows, str, fail) {
  if (!Array.isArray(rows) || rows.length > 60)
    fail(400, "最多 60 个自定义产品分类");
  const used = new Set(Object.keys(original));
  return rows.map((item) => {
    const id = str(item?.id, 50);
    if (
      !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(id) ||
      used.has(id) ||
      Object.hasOwn(Object.prototype, id) ||
      id === "prototype"
    )
      fail(400, "分类代码已使用或格式错误。请以小写字母开头，可用数字和连字符");
    used.add(id);
    const labels = Object.fromEntries(
      langs.map((lang) => [lang, str(item.labels?.[lang], 70)]),
    );
    if (!labels.en) fail(400, "请输入英文分类名称");
    const parent = str(item.parent, 50);
    if (parent && !Object.hasOwn(original, parent))
      fail(400, "上级必须为内置分类");
    return { id, labels, ...(parent ? { parent } : {}) };
  });
}
export function checkRemoval(current, next, products, fail) {
  for (const old of current.categories || []) {
    if (next.categories.some((c) => c.id === old.id)) continue;
    if (products.some((p) => p.group === old.id))
      fail(409, "该分类仍有产品或草稿，请先将它们移至其他分类");
    const path = "/products/" + old.id;
    const layouts = next.visual?.layouts || {};
    if (
      layouts[path]?.some((b) => b.id !== "main") ||
      Object.values(layouts).some((list) =>
        list.some((b) => b.group === old.id),
      )
    )
      fail(409, "有页面布局正在使用此分类，请先在页面布局中移除关联模块");
    delete layouts[path];
    for (const lang of langs) {
      delete next.seoPages[(lang === "en" ? "" : "/" + lang) + path];
      if (next.visual?.text)
        delete next.visual.text[lang + ":head-products:" + old.id];
    }
    if (next.topMenu) {
      for (const root of next.topMenu) {
        root.children = root.children.filter((child) => child.url !== path);
        if (root.url === path) root.url = "";
      }
      next.topMenu = next.topMenu.filter(
        (root) => root.url || root.children.length,
      );
    }
  }
}
