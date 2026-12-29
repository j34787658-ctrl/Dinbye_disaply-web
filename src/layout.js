// The server only renders known blocks. Authored text and images live in the V4 visual maps.
export const core = [
  "hero",
  "categories",
  "featured",
  "industries",
  "articles",
  "news",
  "cta",
  "banner",
];
const types = [
  "split",
  "text",
  "picture",
  "gallery",
  "catalog",
  "stories",
  "press",
  "action",
  "faq",
  "features",
  "links",
];
export const postPath = (p) =>
  (p.channel === "news" ? "/news/" : "/resources/") + p.id;
export const latest = (a, b) =>
  Number(!!b.pinned) - Number(!!a.pinned) ||
  (b.date || "").localeCompare(a.date || "") ||
  a.rank - b.rank;
export function homeLayout(o) {
  const saved = o.visual?.layouts?.["/"] || [];
  const keys = [...o.modules];
  if (!o.newsConfigured && !saved.length && !keys.includes("news"))
    keys.splice(
      keys.includes("cta") ? keys.indexOf("cta") : keys.length,
      0,
      "news",
    );
  const defaults = keys.map((id) => ({ id, type: id, hidden: false }));
  const on = new Set(keys);
  if (
    saved.length &&
    keys.join() ==
      saved
        .filter((x) => !x.hidden)
        .map((x) => x.id)
        .join()
  )
    return structuredClone(saved);
  const all = new Map([...defaults, ...saved].map((x) => [x.id, x]));
  return [...new Set([...keys, ...all.keys()])].map((k) => ({
    ...all.get(k),
    hidden: !on.has(k),
  }));
}
export function normalizeLayouts(raw, fail) {
  const seen = new Set(),
    result = {};
  let total = 0;
  for (const [path, list] of Object.entries(raw || {})) {
    if (
      !/^\/(?:products|solutions|product|resources|page|news|articles|quote|downloads|about|contact|guides|markets|company|policy|compare|list|privacy|privacy-settings|cookies|site-map|saved|policies)?(?:\/[a-z0-9-]{1,80})?$/.test(
        path,
      ) ||
      path.includes("//") ||
      !Array.isArray(list) ||
      !list.length ||
      list.length > 48 ||
      (total += list.length) > 320
    )
      fail(400, "每页最多 48 个模块，全站最多 320 个，请检查布局");
    const ids = new Set();
    result[path] = list.map((x) => {
      const { type, id } = x || {};
      if (!type || !id || typeof id !== "string" || ids.has(id))
        fail(400, "模块编号重复或缺失");
      ids.add(id);
      const fixed =
        type === id && (path === "/" ? core.includes(id) : id === "main");
      if (!fixed) {
        if (
          !/^b-[a-z0-9-]{1,50}$/.test(id) ||
          seen.has(id) ||
          !types.includes(type)
        )
          fail(400, "模块无效");
        seen.add(id);
      }
      const pick = (v, opts, f) => (opts.includes(v) ? v : f);
      return {
        id,
        type,
        hidden: x.hidden === true && (id !== "main" ||
          /^\/(?:about|contact|solutions|page|company|markets)(?:\/|$)/.test(path)),
        tone: pick(x.tone, ["white", "mist", "ink", "sand"], "white"),
        space: pick(x.space, ["small", "regular", "large"], "regular"),
        side: pick(x.side, ["left", "right", "center"], "left"),
        cols: pick(+x.cols, [1, 2, 3, 4], 3),
        count: pick(
          +x.count,
          [1, 2, 3, 4, 5, 6, 8, 9, 12],
          type === "articles" ? 2 : 3,
        ),
        group:
          typeof x.group === "string" && /^[a-z0-9-]{1,50}$/.test(x.group)
            ? x.group
            : "",
        link: x.link !== false,
      };
    });
    if (path !== "/" && !ids.has("main")) fail(400, "内页需要保留正文");
    if (result[path].some(x=>x.id==="main" && x.hidden) &&
        !result[path].some(x=>!x.hidden && !["catalog","press","stories"].includes(x.type)))
      fail(400, "请先添加图文等固定内容，再隐藏原正文");
    if (!result[path].some((x) => !x.hidden))
      fail(400, "请至少保留一个可见模块");
  }
  return result;
}
export function extension(row, ctx) {
  const {
    e,
    txt,
    text,
    image,
    mark,
    button,
    pre,
    arrow,
    products,
    posts,
    news,
    grid,
    articles,
    L,
    edit,
    code,
    rich,
  } = ctx;
  const {
    id,
    type,
    link = true,
    tone = "white",
    space = "regular",
    side = "left",
    count = 3,
    cols = 3,
  } = row;
  const key = (k) => "block:" + id + ":" + k,
    title = (k, f) => txt(key(k), f, "模块标题");
  const body = (k, f) => {
    const v = text(key(k), f);
    return `<div class="x-body"${mark("text:" + code + ":" + key(k), "模块正文", v, "rich")}>${rich(v)}</div>`;
  };
  const art = (n) => {
    const k = key("img" + n),
      src = image(k, "/img/pic" + [17, 11, 13, 14, 15, 16][n % 6] + ".webp");
    return `<img loading="lazy" src="${e(src)}"${mark("images:" + k, "模块图片", src, "image")} alt="${e(text(key("caption" + n), text(key("title"), "Dinbye")))}">`;
  };
  const action = (
    url = pre + "/quote",
    caption = L(
      "Get a quote|获取报价|Angebot anfordern|Demander un devis|Solicitar presupuesto",
    ),
  ) => (link ? button(key("action"), caption, url, arrow) : "");
  const h = (f) => `<h2>${title("title", f)}</h2>`;
  const base = L(
    "Commercial displays|商用显示设备|Professionelle Displays|Écrans professionnels|Pantallas comerciales",
  );
  const intro = L(
    "Tell us about your project, installation site and screen size.|告诉我们您的项目、安装场景与屏幕尺寸。|Beschreiben Sie Ihr Projekt, den Installationsort und die Bildschirmgröße.|Décrivez votre projet, le lieu et la taille de l’écran.|Cuéntenos el proyecto, la ubicación y el tamaño de la pantalla.",
  );
  let content = "";
  if (["split", "action", "text"].includes(type)) {
    content = `<div class="x-copy">${h(base)}${body("body", intro)}${action()}</div>`;
    if (type === "split") content += art(0);
  } else if (type === "picture" || type === "gallery") {
    content =
      h(base) +
      `<div class="x-grid">${Array.from({ length: type === "picture" ? 1 : count }, (_, n) => `<figure>${art(n)}<figcaption>${txt(key("caption" + n), "Dinbye", "图片说明及 ALT")}</figcaption></figure>`).join("")}</div>`;
  } else if (type === "features" || type === "links") {
    const cards = type === "features";
    content = h(base) + `<div class="x-grid">${Array.from({length:count},(_,i)=>
      `<div class="d7entry">${cards ? art(i) : ""}<h3>${title("caption"+i,base)}</h3>${body("detail"+i,intro)}${link ? button(key("go"+i),L("Learn more|了解更多|Mehr erfahren|En savoir plus|Más información"),pre+"/contact",arrow,"more") : ""}</div>`
    ).join("")}</div>`;
  } else if (type === "faq") {
    content =
      h(
        L(
          "Common questions|常见问题|Häufige Fragen|Questions fréquentes|Preguntas frecuentes",
        ),
      ) +
      Array.from(
        { length: count },
        (_, i) =>
          `<details ${edit ? "open" : ""}><summary>${title("q" + i, L("What details should I send?|需要提供哪些信息？|Welche Angaben benötigen Sie?|Quelles informations fournir ?|¿Qué datos debo enviar?"))}</summary>${body("a" + i, intro)}</details>`,
      ).join("");
  } else {
    const catalog = type === "catalog",
      press = type === "press";
    const list = (
      catalog
        ? products.filter((p) => !row.group || p.group === row.group)
        : press
          ? news
          : posts
    ).slice(0, count);
    if (!list.length && !edit) return "";
    content =
      `<div class="x-row">${h(catalog ? base : press ? ctx.newsLabel : ctx.postLabel)}${action(pre + (catalog ? "/products" + (row.group ? "/" + row.group : "") : press ? "/news" : "/articles"), L("View all|查看全部|Alle ansehen|Voir tout|Ver todo"))}</div>` +
      (list.length
        ? catalog
          ? grid(list)
          : `<div class="x-stories">${articles(list)}</div>`
        : '<p class="x-empty">尚无已发布内容。发布后自动更新，空栏目不向访客显示。</p>');
  }
  return `<section data-block="${id}" class="x-section x-${type} x-${tone} x-${space} x-${side}" style="--xc:${type === "picture" ? 1 : cols}"><div class="wrap x-inner">${content}</div></section>`;
}
