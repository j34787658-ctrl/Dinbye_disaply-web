import { normalizeLayouts, homeLayout } from "./layout.js";
// Dinbye 5.0 · Single source of truth for both HTML and the editor.
import {
  langs,
  prefix,
  regional,
  translate,
  industries,
  actual,
} from "./languages.js";

const fields = {
  tag: 100,
  title: 180,
  desc: 500,
  btn: 100,
  url: 900,
  alt: 220,
};
export function validURL(value, fail) {
  if (!value) return "";
  if (
    /[\x00-\x20\\<>"`]/.test(value) ||
    !/^(?:\/(?!\/)|https:\/\/|#)/i.test(value)
  )
    fail(400, "链接请填写 / 开头的站内路径、#锚点，或完整 HTTPS 网址");
  let url;
  try {
    url = new URL(value, "https://dinbye.invalid/");
  } catch {
    fail(400, "跳转链接格式无效");
  }
  if (url.protocol !== "https:" || url.username || url.password)
    fail(400, "不支持此网址");
  return value;
}
function cleanSocial(value, fail) {
  const { links = [], position = "brand" } = value || {};
  if (!Array.isArray(links) || links.length > 12)
    fail(400, "页脚最多放 12 条社交链接");
  const used = new Set();
  return {
    position: position === "bottom" ? "bottom" : "brand",
    links: links.map((row) => {
      const label = typeof row?.label === "string" ? row.label.trim() : "",
        url = typeof row?.url === "string" ? row.url.trim() : "";
      if (
        !label ||
        label.length > 40 ||
        url.length > 900 ||
        !/^https:\/\/[^/]/i.test(url)
      )
        fail(400, "请检查社交平台名称及 HTTPS 网址");
      validURL(url, fail);
      const href = new URL(url).href;
      if (href.length > 900 || used.has(href)) fail(400, "社交链接重复或过长");
      used.add(href);
      return { label, url: href, ...(row.hidden ? { hidden: true } : {}) };
    }),
  };
}
function cleanThemes(value, fail) {
  const pairs = Object.entries(value ?? {});
  if (pairs.length > 400) fail(400, "单页模板设置过多");
  for (const [scope,key] of pairs) {
    if ((scope !== "site" && !/^\/(?:[a-z0-9-]{1,80}(?:\/[a-z0-9-]{1,80})?)?$/.test(scope)) ||
        !["classic","studio","catalog","journal"].includes(key))
      fail(400, "无效的模板或页面");
  }
  return Object.fromEntries(pairs);
}
export function cleanVisual(raw, str, picture, fail) {
  if (!raw || !Array.isArray(raw.slides) || raw.slides.length > 40)
    fail(400, "每个首页可配置 0–40 张轮播图");
  const image = (x) => (x ? picture(str(x, 250)) : "");
  const ids = new Set();
  const slides = raw.slides.map((s) => {
    if (
      !s ||
      typeof s.id !== "string" ||
      !/^[a-z0-9-]{1,60}$/.test(s.id) ||
      ids.has(s.id)
    )
      fail(400, "轮播编号重复或无效");
    ids.add(s.id);
    const words = {};
    for (const code of langs) {
      const input = s.words?.[code] || {},
        w = {};
      for (const [k, n] of Object.entries(fields))
        w[k] = str(
          input[k],
          s.id === "lead" && ["title", "desc"].includes(k)
            ? ["en", "zh"].includes(code)
              ? 350
              : 4000
            : n,
        );
      validURL(w.url, fail);
      if (!w.title) fail(400, "轮播主标题不能为空，请检查 " + code);
      words[code] = w;
    }
    const scene = [1, 3].includes(s.scene) ? s.scene : null,
      src = image(s.image);
    if (!src && (scene === null || s.id === "lead"))
      fail(400, "请上传轮播图片");
    const focus = Number(s.focus ?? 42);
    return {
      id: s.id,
      image: src,
      mobile: image(s.mobile),
      scene,
      words,
      focus: Number.isFinite(focus)
        ? Math.min(100, Math.max(0, Math.round(focus)))
        : 42,
      tone: ["light", "dark", "plain"].includes(s.tone) ? s.tone : "plain",
      blank: s.blank === true,
      hidden: s.hidden === true,
    };
  });
  const map = (obj, fn) => {
    const items = Object.entries(obj || {});
    if (items.length > 1500) fail(400, "自定义项目过多");
    return Object.fromEntries(
      items.map(([k, v]) => {
        if (
          !/^[a-z][a-z0-9-]{0,18}(:[a-z0-9-]{1,90}){0,4}$/.test(k) ||
          ["constructor", "prototype"].includes(k)
        )
          fail(400, "编辑位置无效");
        return [k, fn(v)];
      }),
    );
  };
  return {
    slides,
    themes: cleanThemes(raw.themes, fail),
    social: cleanSocial(raw.social, fail),
    layouts: normalizeLayouts(raw.layouts, fail),
    seconds: [0, 3, 5, 7, 10].includes(raw.seconds) ? raw.seconds : 0,
    text: map(raw.text, (x) => str(x, 4000)),
    images: map(raw.images, image),
    urls: map(raw.urls, (x) => validURL(str(x, 900), fail)),
  };
}
const langOf = (s, o, k) =>
  k === "en"
    ? [s.title, s.subtitle]
    : k === "zh"
      ? [s.cnTitle, s.cnSubtitle]
      : [
          o[k + "Title"] || regional[k][0],
          o[k + "Subtitle"] ||
            (o.visual?.slides?.find((x) => x.id === "lead")?.words[k].desc ===
            ""
              ? ""
              : regional[k][1]),
        ];
function initialSlides(s, o, products) {
  const has = products.some((p) => p.id === "e-series" && p.active !== false);
  return ["lead", "signage", "walls"].map((id, i) => {
    const words = {};
    for (const lang of langs) {
      const t = (en, zh) => (lang === "zh" ? zh : translate(en, lang)),
        p = prefix(lang),
        use = industries[i === 1 ? 2 : 5];
      const [h, sub] = langOf(s, o, lang);
      const [tag, title, desc, btn, url] = [
        [
          has ? "E Series  /  V100" : "Dinbye",
          h,
          sub,
          has
            ? t("Explore E Series", "探索 E 系列")
            : t("All products", "全部产品"),
          p + (has ? "/product/e-series" : "/products"),
        ],
        [
          t("Commercial LCD", "商用液晶屏"),
          t("Digital\nSignage", "数字标牌"),
          lang === "zh"
            ? use[6]
            : lang === "en"
              ? use[5]
              : use[langs.indexOf(lang) + 5] || use[5],
          t("Explore signage", "查看数字标牌"),
          p + "/products/signage",
        ],
        [
          t("Large format", "大型显示"),
          t("Video Walls\n& LED", "拼接屏与 LED"),
          lang === "zh"
            ? use[6]
            : lang === "en"
              ? use[5]
              : use[langs.indexOf(lang) + 5] || use[5],
          t("Explore video walls", "查看拼接屏"),
          p + "/products/walls",
        ],
      ][i];
      words[lang] = { tag, title, desc, btn, url, alt: "" };
    }
    return {
      id,
      words,
      image: i ? "" : s.hero,
      mobile: "",
      scene: [null, 1, 3][i],
      focus: 42,
      tone: "plain",
      blank: false,
      hidden: false,
    };
  });
}
export function model(s, o, products) {
  const base = o.visual
    ? structuredClone(o.visual)
    : {
        slides: initialSlides(s, o, products),
        text: {},
        images: {},
        urls: {},
        seconds: 0,
      };
  base.layouts ||= {};
  base.layouts["/"] = homeLayout(o);
  const lead = base.slides.find((x) => x.id === "lead");
  if (lead) {
    lead.image = s.hero;
    for (const k of langs)
      [lead.words[k].title, lead.words[k].desc] = langOf(s, o, k);
  }
  return base;
}
// The preview contains field descriptors, never stored HTML or runnable code.
export function editable({ options, code, e }) {
  const fields = options.editFields,
    vis = options.visual;
  const mark = (key, label, value, kind = "text", url = "") => {
    if (!fields) return "";
    fields[key] = { label, value, kind, url };
    return ` data-v="${e(key)}"`;
  };
  const text = (key, fallback) => vis?.text?.[code + ":" + key] ?? fallback;
  const txt = (key, fallback, label = "文字") => {
    const value = text(key, fallback);
    return `<span${mark("text:" + code + ":" + key, label, value)}>${e(value)}</span>`;
  };
  const image = (key, fallback) => vis?.images?.[key] || fallback;
  const button = (key, label, url, icon = "", cls = "btn") => {
    const value = text(key, label),
      href = vis?.urls?.[code + ":" + key] || url;
    return `<a class="${cls}" href="${e(href)}"${mark("text:" + code + ":" + key, "按钮与跳转", value, "button", href)}>${e(value)}${icon}</a>`;
  };
  const item = (type, p, attr, value, label) =>
    mark(
      type +
        ":" +
        p.id +
        ":" +
        (attr === "name"
          ? code === "en"
            ? "name"
            : code === "zh"
              ? "cn"
              : code + "Name"
          : attr === "text"
            ? code === "en"
              ? "text"
              : code
            : attr),
      label,
      value,
      attr === "image" ? "image" : attr === "text" ? "rich" : "text",
    );
  return { mark, text, txt, image, button, item };
}
export function carousel({ deck, code, e, arrow, mark, edit }) {
  const slides = deck.slides.filter((s) => edit || !s.hidden);
  if (!slides.length) return "";
  const num = (n) => String(n).padStart(2, "0");
  return `<section class="hero" data-seconds="${deck.seconds}" aria-roledescription="carousel">${slides
    .map((s, n) => {
      const w = s.words[code],
        key = "slide:" + s.id + ":",
        m = (f, label) => mark(key + f, label, w[f] || "", "slide");
      const mobile = s.mobile
        ? `<source media="(max-width: 740px)" srcset="${e(s.mobile)}">`
        : "";
      const image = s.image
        ? `<picture>${mobile}<img class="heroimg" ${n ? 'loading="lazy"' : 'fetchpriority="high"'} src="${e(s.image)}" alt="${e(w.alt || w.title)}" style="--focus:${s.focus}%"></picture>`
        : `<div class="scene s${s.scene}${s.mobile ? " desktopScene" : ""}" role="img" aria-label="${e(w.alt || w.title)}"></div>${s.mobile ? `<img class="heroimg mobileScene" src="${e(s.mobile)}" alt="${e(w.alt || w.title)}">` : ""}`;
      return `<div class="slide tone-${s.tone}" data-slide="${s.id}" ${n ? "hidden" : ""}><div class="vHeroArt"${m("image", "轮播图片")}>${image}</div><div class="wrap heroInner"><div class="copy">
 ${w.tag || edit ? `<div class="kicker"${m("tag", "眉题")}>${e(w.tag)}</div>` : ""}
 <h${n ? 2 : 1}${m("title", "主标题")}>${e(w.title)}</h${n ? 2 : 1}>
 ${w.desc || edit ? `<p${m("desc", "副标题")}>${e(w.desc)}</p>` : ""}
 ${(w.btn && w.url) || edit ? `<a href="${e(w.url || "#")}" class="btn" ${s.blank ? 'target="_blank" rel="noopener noreferrer"' : ""}${m("btn", "轮播按钮")}>${e(w.btn)}${arrow}</a>` : ""}
 </div></div></div>`;
    })
    .join("")}
 <div class="wrap control" ${slides.length < 2 ? "hidden" : ""}><button class="prev" aria-label="Previous">${arrow}</button><button class="next" aria-label="Next">${arrow}</button><span id="number">01</span><div class="line"><i style="width:${100 / slides.length}%"></i></div>${num(slides.length)}${deck.seconds ? '<button class="pauseHero" aria-label="Pause" aria-pressed="false">Ⅱ</button>' : ""}</div></section>`;
}

export const designShell = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>全站编辑 · Dinbye</title><link rel="icon" href="/mark.svg"><link rel="stylesheet" href="/canvas.css"><script defer src="/watch.js"></script><script src="/canvas.js?v=studio7a" defer></script></head><body><div id="app"><div class="loading">正在打开 Dinbye 编辑器…</div></div><dialog id="modal"></dialog><div id="toast" role="status" hidden></div></body></html>`;
