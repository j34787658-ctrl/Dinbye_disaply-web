import { identity as siteIdentity, logoURL, brandStyle, rename } from "./identity.js";
import { allowed, recipients } from "./rfq.js";
import { displays62 } from "./workbench.js";
import { aboutCards, articleText, relatedPosts, productNotes } from "./show.js";
import { groupMap } from "./categories.js";
import { pagePath, sitePages, menuHTML, titles } from "./navigation.js";
import { postPath, extension, latest, homeLayout } from "./layout.js";
import { carousel, editable, model } from "./visual.js";
import {
  guides,
  guidePath,
  searchContent,
  metadata,
  variantsFor,
  alternates,
  graph,
  localize,
} from "./search.js";
import { builtin, pages3, wording, publishedPaths } from "./pages.js";
import {
  langs,
  prefix,
  translate,
  industries,
  regional,
  splitPath,
  actual,
} from "./languages.js";
import { initial } from "./services.js";
import { groups as original, variants } from "./catalog.js";
export const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const e = esc;
const paths = {
  arrow: "M4 12h16m-6-6 6 6-6 6",
  up: "M5 19 19 5M6 5h13v13",
  down: "m6 9 6 6 6-6",
  search: "M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2 6 6 6",
  globe:
    "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2q-9 10 0 20 9-10 0-20Z",
  menu: "M2 6h20M2 12h20M2 18h20",
  close: "m5 5 14 14M19 5 5 19",
  download: "M12 2v13m-5-5 5 5 5-5M3 16v5h18v-5",
};
const icon = (key = "arrow") =>
  `<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[key]}"/></svg>`;
const arrow = icon();
export const brand = `<span class="brand"><img src="/mark.svg" alt="" width="36" height="36">Dinbye</span>`;
export const links = (products, posts, groups = original) => [
  "/",
  "/products",
  "/solutions",
  "/about",
  "/contact",
  "/resources",
  "/articles",
  "/news",
  "/quote",
  "/privacy",
  ...builtin,
  "/downloads",
  ...guides(products).map(guidePath),
  "/compare",
  "/list",
  ...industries.map((x) => "/solutions/" + x[0]),
  ...Object.keys(groups).map((g) => "/products/" + g),
  ...products.map((p) => "/product/" + p.id),
  ...posts.map(postPath),
];

// Extend the native fields with page-specific copy. Never accept raw markup.
function extraCopy(fragment, region, path, code, visual, fields) {
  const localized = code + ":copy:" + region + ":";
  const words = visual?.text || {}, photos = visual?.images || {}, links = visual?.urls || {};
  if (!fields && !Object.keys(words).some(k=>k.startsWith(localized)) &&
      !Object.keys(links).some(k=>k.startsWith(localized)) &&
      !Object.keys(photos).some(k=>k.startsWith("copy:"))) return fragment;
  // The same header/footer edit is shared by every route of that language.
  const scope = region === "page" ? path : region;
  const touched = new Map(), stack = [];
  const identity = raw => {
    let n = 2166136261;
    for (const c of scope + "|" + raw) n = Math.imul(n ^ c.charCodeAt(0), 16777619) >>> 0;
    const seq = (touched.get(n) || 0) + 1;
    touched.set(n, seq);
    return n.toString(36) + "-" + seq;
  };
  const title = {head:"全站页头",foot:"全站页脚",page:"本页",chat:"在线咨询"}[region];
  const plain = x=>x.replaceAll("&lt;","<").replaceAll("&gt;",">").replaceAll("&quot;",'"').replaceAll("&#39;","'").replaceAll("&amp;","&");
  const editable = !/^\/(?:policy\/|privacy|cookies|policies)/.test(path) || region !== "page";
  const parts = fragment.match(/<!--[\s\S]*?-->|<[^>]*>|[^<]+|</g) || [];
  for (let i=0;i<parts.length;i++) {
    const part = parts[i], parent = stack.at(-1);
    if(part.startsWith("<")) {
      const m=part.match(/^<(\/?)([a-z0-9]+)/i);
      if(!m)continue;
      const tag=m[2].toLowerCase();
      if(m[1]){
        for(let j=stack.length-1;j>=0;j--) if(stack[j].tag===tag){stack.length=j;break;}
        continue;
      }
      const cls = part.match(/ class="([^"]*)"/)?.[1] || "";
      const href=part.match(/ href="([^"]+)"/)?.[1] || "";
      const skip=parent?.skip || (tag==="small" && (cls==="span" || parent?.cls==="rfqPick")) ||
        cls==="span check" ||  /^(?:style|script|svg|textarea|option|select|time|template|picture|noscript|code)$/.test(tag) ||
        /(?:^| )(?:productFacts|socialLinks|brand|vHeroArt|slide|langMenu|language|cf-turnstile|x-empty|contactLine|x-section|cookie|privacyBar)(?: |$)/.test(cls) ||
        / (?:data-v|aria-hidden="true"|id="(?:number|savedCount|count|feedback|rfqError|rfqPick)")/.test(part) ||
        /^(?:mailto:|tel:|https:\/\/wa\.me\/)/.test(href);
      const section=part.match(/ data-block="([^"]+)"/)?.[1] || parent?.section || "";
      const fixed=parent?.fixed || /^b-/.test(section);
      if(tag==="img" && !skip && !fixed && editable && region==="page") {
        const src=part.match(/ src="(\/(?:media|img)\/[^"]+)"/)?.[1];
        if(src && !part.includes("srcset=")){
          const id="copy:"+identity((section==="main"?"":section)+"|img|"+src), url=photos[id]||src;
          if(fields)fields["images:"+id]={label:"本页图片",kind:"image",value:url};
          parts[i]=part.replace(' src="'+src+'"',()=> ' src="'+e(url)+'"'+(fields?' data-v="images:'+id+'"':''));
        }
      }
      if (!/^(?:input|img|meta|br|hr|source|wbr|link|col|area|embed|track)$/.test(tag) && !part.endsWith("/>"))
        stack.push({tag,skip,section,href,index:i,cls,fixed});
      continue;
    }
    const raw=part.trim();
    if(!parent || parent.skip || parent.fixed || !raw || !/[\p{L}\p{N}]/u.test(raw) ||
        raw.length>4000 || !editable || raw.includes("@") || /^(\d+[\s.,″×·/-]*)+$/.test(raw))continue;
    const {tag,href,index,section}=parent;
    const id=localized+identity([section==="main"?"":section,tag,href,raw].join("|"));
    const value=words[id]??plain(raw);
    const url=tag==="a" && /^(?:\/(?!\/)|https:\/\/|#)/.test(href) && !/ (?:download|id=|data-)/.test(parts[index]) &&
      !/\/(?:privacy|policy|cookies)/.test(href) ? plain(href) : "";
    if(url && links[id])parts[index]=parts[index].replace(' href="'+href+'"',()=> ' href="'+e(links[id])+'"');
    if(fields)fields["text:"+id]={kind:url?"button":"text", label:title+(url?"链接":tag==="label"?"表单说明":"文字"),value,url:links[id]||url};
    if(fields || Object.hasOwn(words,id)){
      const safe=fields?'<span data-v="text:'+id+'">'+e(value)+'</span>':e(value);
      parts[i]=part.replace(raw,()=>safe);
    }
  }
  return parts.join("");
}

function themeCSS(name) {
  const shared=`.d7entry{min-width:0;overflow-wrap:anywhere;border-top:2px solid currentColor;padding-top:16px}
  .d7entry h3{margin:16px 0 8px;font-size:clamp(20px,2vw,30px)}
  .d7entry .more{margin-top:18px}.d7entry img{width:100%;aspect-ratio:1.55;object-fit:cover}
  main :where(h1,h2,h3,p){overflow-wrap:anywhere}`;
  const styles={
    classic:"",
    studio:`body{--round:18px}body .hero{background:#102136}
    body .hero .slide{background:#102136;color:#fff}
    body .hero .slide .copy :is(h1,h2,p,.kicker){color:white;text-shadow:0 1px 6px #09182b66}
    body .hero .slide .copy .btn{background:white;color:#102136;border-radius:30px}
    body .hero .control,body .hero #number{color:white;text-shadow:0 1px 3px #102136}body .hero .control .line{background:#ffffff66}body .hero .control button{background:white;color:#102136}
    .hero .slide .vHeroArt:after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,#102136 0%,#102136ed 29%,#10213673 47%,#10213600 72%);pointer-events:none}
    body .card .pic,body .tile .scene{border-radius:18px}
    body .ribbon{background:#102136;color:white;padding:4vw;border-radius:18px}
    body .ribbon .btn{background:white;color:#102136}
    @media(min-width:961px){body .hero .slide .scene{width:59%}
    body .hero .copy{width:50%}body .hero .copy :is(h1,h2){font-size:clamp(45px,4.4vw,92px)}}
    @media(max-width:760px){.hero .slide .vHeroArt:after{background:linear-gradient(180deg,#10213600 10%,#102136 92%)}body .hero .slide .copy{background:#102136;padding:20px;border-radius:14px}}`,
    catalog:`body{--round:3px;--cols:4}body .hero .slide{min-height:420px}
    body .grid .item{border:1px solid #dedfdf;background:white;padding:12px;border-radius:4px}
    body .grid .item .card h3{font-size:19px;line-height:1.3}
    body main .homeSection,body main .section{padding-block:36px}
    body .head{border-bottom:1px solid #cfcfcf;padding-bottom:16px}
    body .head h2{font-size:clamp(26px,3.2vw,55px);letter-spacing:-.04em}
    @media(min-width:961px){body .hero .slide{height:32vw}body .hero .copy :is(h1,h2){font-size:clamp(44px,4vw,80px)}body .grid{gap:18px}}
    @media(max-width:760px){body .grid .item{padding:10px}}`,
    journal:`body{--round:0px;background:#fcf9f3;--bg:#f2ede4}body footer{background:#ede7db}
    body main :is(h1,h2),body .copy :is(h1,h2){font-family:Georgia,"Songti SC",serif;letter-spacing:-.035em;font-weight:400}
    body .btn{border-radius:0}body .head{align-items:baseline;border-top:1px solid #9c9588;padding-top:22px}
    @media(min-width:961px){body .hero{width:92%;margin:26px auto 0}body .hero .copy{padding-left:3vw}
    body .hero .copy :is(h1,h2){font-size:clamp(46px,4.5vw,93px)}
    body main>.homeSection .grid,body main>.section>.grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:48px}
    body .article{padding-block:30px}body .homeSection .tiles{grid-template-columns:repeat(2,minmax(0,1fr))}}`
  };
  return shared+(Object.hasOwn(styles,name)?styles[name]:"");
}


export function render(
  url,
  products,
  posts,
  s,
  ready,
  r2,
  opt = {},
  siteKey = "",
) {
  if (!opt.editorPreview)
    posts = posts.filter(
      (p) =>
        p.active !== false &&
        (!p.publishAt || Date.parse(p.publishAt) <= Date.now()),
    );
  products = products.map((p) =>
    p.specs?.includes("Wireless / 无线")
      ? { ...p, specs: p.specs.replaceAll("Wireless / 无线", "Wireless") }
      : p,
  );
  const options = { ...initial, ...opt },
    parentGroup = new Map(
      (options.categories || []).map((c) => [c.id, c.parent]),
    ),
    groups = groupMap(options, options.editorPreview ? undefined : products),
    { lang: code, path } = splitPath(url.pathname),
    zh = code === "zh",
    lang = zh ? "zh-CN" : code,
    pre = prefix(code),
    regionalCopy = regional[code]?.map(
      (v, i) =>
        options[code + ["Title", "Subtitle", "About", "Privacy"][i]] || v,
    ),
    tr = (k) => translate(k, code),
    t = (a, b) => (zh ? b : tr(a)),
    l = (a) => (a.length > 2 ? a[langs.indexOf(code)] || a[0] : t(a[0], a[1])),
    name = (p) => (zh && p.cn ? p.cn : p[code + "Name"] || tr(p.name)),
    copy = (p) => (zh && p.zh ? p.zh : p[code] || p.text),
    param = (k) => url.searchParams.get(k) || "",
    id = path.split("/")[2],
    home = pre + "/",
    q = pre + "/quote",
    cat = pre + "/products",
    res = pre + "/resources",
    sol = pre + "/solutions";
  const w = wording(code),
    v = options.v3 || {};
  const label = t("Products", "产品中心"),
    request = t("Get a Quote", "获取报价"),
    all = t("All products", "全部产品"),
    about = t("About", "关于我们"),
    resources = t("Resources", "资源中心"),
    solutions = t("Solutions", "解决方案"),
    search = t("Search products", "搜索产品"),
    privacy = t("Privacy", "隐私说明");
  const { mark, text, txt, image, button, item } = editable({
    options,
    code,
    e,
  });
  const b8 = siteIdentity(s);
  const logo = `<img class="logo dbLogo" src="${e(logoURL(s,b8))}" alt="${e(b8.name)}">`;
  const a = (u, x, c = "") => `<a href="${u}" class="${c}">${x}</a>`,
    btn = (u, x) => a(u, x + arrow, "btn");
  const guide = searchContent({
      code,
      products,
      e,
      t,
      pre,
      a,
      name,
      btn,
      request,
      q,
    }),
    comparisonPage = guide.find(path),
    L = localize(code);
  const meta = options.seoPages[pre + path] || {},
    origin = options.origin || url.origin;
  let record,
    group,
    items,
    trail = [];
  const scene = (i, key = "") => {
    const src = key && image(key, "");
    const attr = key ? mark("images:" + key, "场景图片", src, "image") : "";
    return src
      ? `<img class="scene vScene" src="${e(src)}" alt="${e(text(key, "Dinbye"))}"${attr}>`
      : `<div class="scene s${i}"${attr}></div>`;
  };
  const groupsList = Object.entries(groups),
    navGroups = groupsList.map(([g, v]) => a(cat + "/" + g, e(l(v)))).join("");
  const uses = industries.map(([slug, h, cn, g, idx, txt, z, ...more]) => [
    text("use:" + slug, t(h, cn)),
    text("usebody:" + slug, zh ? z : more[langs.indexOf(code) - 2] || txt),
    g,
    slug,
    idx,
  ]);
  const downloads = t("Downloads", "下载中心"),
    comparison = t("Compare", "对比"),
    add = t("Add to quote", "加入询价"),
    cart = t("Quote list", "询价清单");
  const language = `<details class="languages"><summary aria-label="Language">${icon("globe")}${code.toUpperCase()}</summary><div>${langs.map((k, i) => a(e(actual(prefix(k) + path, options) + url.search), ["English", "简体中文", "Deutsch", "Français", "Español"][i])).join("")}</div></details>`;
  const configData = {
    brandName: b8.name,
    w,
    ready,
    preview: !!opt.preview,
    version: v.version || "3.0",
    tags: {
      ga: v.ga || "",
      ads: v.ads || "",
      gtm: v.gtm || "",
      pixel: v.pixel || "",
    },
    pre,
    path,
    siteKey,
    code,
    cart,
    comparison,
    add,
    remove: t("Remove", "移除"),
    listEmpty: t("Your list is empty.", "清单为空"),
    limit: t("Compare up to four configurations.", "最多对比 4 种配置。"),
    qty: t("Quantity", "数量"),
    size: t("Size", "尺寸"),
    spec: t("Specifications", "产品规格"),
    choose: t("Choose products", "选择产品"),
    next: t("Send list", "提交清单"),
    request,
    items: products.map((p) => ({
      id: p.id,
      name: name(p),
      image: p.image,
      sizes: p.sizes,
      group: l(groups[p.group]),
      ...(path === "/compare" ? { specs: p.specs } : {}),
    })),
    variants: path === "/compare" ? variants : [],
  };
  const guard = siteKey
    ? `<div class="span cf-turnstile" data-sitekey="${e(siteKey)}"></div>`
    : "";
  const rich = (text) =>
    text
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const tag = line.startsWith("## ")
          ? "h3"
          : line.startsWith("- ")
            ? "li"
            : "p";
        const content = e(line.replace(/^(## |- )/, ""))
          .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
          .replace(/__(.+?)__/g, "<em>$1</em>")
          .replace(
            /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,
            '<a rel="noopener" href="$2">$1</a>',
          );
        return tag === "li"
          ? `<ul><li>${content}</li></ul>`
          : `<${tag}>${content}</${tag}>`;
      })
      .join("");
  const docs = (id = "") =>
    options.docs
      .filter((d) => !id || d.product === id)
      .map(
        (d) =>
          `<a class="doc" download href="${e(d.url)}">${icon("download")} ${e(d.title)} · PDF</a>`,
      )
      .join("");
  const ops = (p, size = "") =>
    `<div class="ops"><button data-add="${p.id}" data-size="${e(size)}">＋ ${add}</button><button data-compare="${p.id}" data-size="${e(size)}">⇄ ${comparison}</button><button data-fav="${p.id}" aria-label="${w.saved}" aria-pressed="false">♡</button></div>`;
  const industryLinks = `<div class="sectors">${uses.map(([h, , , slug]) => a(sol + "/" + slug, txt("use:" + slug, h, "行业名称") + icon("up"))).join("")}</div>`;
  const news = posts.filter((x) => x.channel === "news").sort(latest);
  const allPosts = posts;
  posts = posts.filter((x) => x.channel !== "news").sort(latest);
  const postLabel = L("Articles|文章中心|Artikel|Articles|Artículos"),
    newsLabel = L(
      "Industry news|行业新闻|Branchennachrichten|Actualités du secteur|Noticias del sector",
    );
  const seeAll = L("View all|查看全部|Alle ansehen|Voir tout|Ver todo");
  const co = options.showcase || {},
    contactName = L("Contact us|联系我们|Kontakt|Contactez-nous|Contacto"),
    contactHref = pre + "/contact";
  const showNews = news.length > 0,
    showStories = posts.length > 0;
  const journals =
    (showStories ? a(pre + "/articles", postLabel) : "") +
    (showNews ? a(pre + "/news", newsLabel) : "");
  const livePages = sitePages(options),
    standalone = sitePages(options, !!options.editorPreview).find(
      (x) => pagePath(x) === path,
    );
  const customNav = options.topMenu
    ? menuHTML(
        options.topMenu,
        [
          ...links(products, allPosts, groups).filter(
            (x) =>
              (showNews || x !== "/news") && (showStories || x !== "/articles"),
          ),
          ...publishedPaths(v),
          ...livePages.map(pagePath),
        ],
        code,
        pre,
        options,
        e,
        icon("down"),
      )
    : null;
  const nav = `<header><div class="wrap bar">${a(home, `<span${mark("settings:main:logo", "品牌 Logo", s.logo, "image")}>${logo}</span>`)}<nav${customNav != null ? ' class="customMenu"' : ""}>${customNav ?? `<details><summary>${txt("nav-label", label, "导航文字")}${icon("down")}</summary><div>${a(cat, all) + navGroups}</div></details><details><summary>${txt("nav-solutions", solutions, "导航文字")}${icon("down")}</summary><div>${uses.map(([x, , , slug]) => a(sol + "/" + slug, e(x))).join("")}</div></details><details><summary>${txt("nav-resources", resources, "导航文字")}${icon("down")}</summary><div>${a(res, t("Display Guides", "选型指南")) + journals + a(pre + "/downloads", downloads) + a(pre + "/compare", comparison) + a(pre + "/list", cart) + a(pre + "/saved", w.saved) + a(pre + "/policies", w.legal) + a(pre + "/quote?intent=distributor", w.distributor)}</div></details>${a(pre + "/about", txt("nav-about", about, "导航文字"))}${a(contactHref, L("Contact|联系|Kontakt|Contact|Contacto"))}`}</nav><div class="tools"><button id="find" aria-label="${search}">${icon("search")}</button>${language}<a class="basket" href="${pre}/list" aria-label="${cart}"><svg width="21" height="21" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.65"><path d="M4 7h16l1 14H3L4 7ZM8 10V6a4 4 0 1 1 8 0v4"/></svg><b id="count">0</b></a>${button("nav-quote", request, q, icon("up"), "btn small")}<button id="menu" aria-label="Menu" aria-expanded="false">${icon("menu")}</button></div></div></header>
 <dialog id="lookup"><form action="${cat}">${icon("search")}<input name="q" type="search" placeholder="${search}" autofocus required><button aria-label="${search}">${arrow}</button><button type="button" id="close" aria-label="Close">${icon("close")}</button></form></dialog>`;
  const identity = [co.operator, co.city].filter(Boolean).map(e).join(" · ");
  const legalLine = identity ? `<p class="d61identity">${identity}</p>` : "";
  const emailRows = [
    s.email &&
      a(
        "mailto:" + e(s.email),
        `<span${mark("settings:main:email", "联系邮箱", s.email, "contact")}>${e(s.email)}</span>`,
      ),
    ...recipients(s.extraEmails)
      .filter((address) => address !== s.email?.toLowerCase())
      .map((address) => a("mailto:" + e(address), e(address))),
  ].filter(Boolean);
  const mailLinks = emailRows.join("");
  const phoneLink = s.phone
    ? a(
        "tel:" + e(s.phone),
        `<span${mark("settings:main:phone", "联系电话", s.phone, "contact")}>${e(s.phone)}</span>`,
      )
    : "";
  const waLink = s.whatsapp
    ? a("https://wa.me/" + e(s.whatsapp), "WhatsApp ↗")
    : "";
  const contact = mailLinks + phoneLink + waLink;
  // Keep each public address on its own line even without the external stylesheet.
  const contactGroup = (label, iconPath, links) =>
    links.length
      ? `<div class="contactGroup">
    <span class="contactCircle" aria-hidden="true"><svg width="19" height="19" viewBox="0 0 24 24" fill="currentColor">${iconPath}</svg></span>
    <div class="contactLines"><small>${label}</small>${links.map(link => `<div class="contactLine">${link}</div>`).join("")}</div>
  </div>`
      : "";
  const phoneGroup = contactGroup(
    L("Call Us|致电我们|Rufen Sie uns an|Appelez-nous|Llámenos"),
    '<path d="M6.6 10.8a15.2 15.2 0 0 0 6.6 6.6l2.2-2.2a1.2 1.2 0 0 1 1.27-.27 12.5 12.5 0 0 0 3.29.73A1.1 1.1 0 0 1 21 16.8v3.13A1.08 1.08 0 0 1 19.9 21 18 18 0 0 1 3 4.1 1.08 1.08 0 0 1 4.07 3H7.2a1.1 1.1 0 0 1 1.14 1.04c.09 1.16.34 2.23.73 3.29a1.2 1.2 0 0 1-.27 1.27Z"/>',
    phoneLink ? [phoneLink] : [],
  );
  const mailGroup = contactGroup(
    L("Our Mail|联系邮箱|E-Mail|Notre e-mail|Correo electrónico"),
    '<path d="M2 6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v.54l-10 6.4-10-6.4Zm0 2.45 9.47 6.06a1 1 0 0 0 1.06 0L22 8.45V18a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2Z"/>',
    emailRows,
  );
  const footerContact = contact
    ? `<address class="footerContact">${phoneGroup}${mailGroup}${waLink}</address>`
    : "";
  const accounts = {
    ...options.visual?.social,
    links: (options.visual?.social?.links || []).filter((x) => !x.hidden),
  };
  const networks = {
    linkedin:
      '<rect x="2" y="2" width="20" height="20" rx="3" fill="#0a66c2"/><path fill="white" d="M5 9h3v10H5zM10 9h3v1.4Q14 8.6 16 8.7Q19.4 8.6 19.4 13v6h-3v-5.3Q16.4 11.4 14.8 11.4Q13 11.4 13 13.8V19h-3Z"/><circle cx="6.5" cy="6.3" r="1.7" fill="white"/>',
    facebook:
      '<circle cx="12" cy="12" r="11" fill="#1769e1"/><path fill="white" d="M10 23v-9H7v-3h3V9q0-5 5-5h2v3h-1.5Q14 7 14 9v2h3l-.6 3H14v9z"/>',
    instagram:
      '<g stroke="#bd286c" stroke-width="2.1" fill="none"><rect x="2.5" y="2.5" width="19" height="19" rx="5"/><circle cx="12" cy="12" r="4.5"/></g><circle fill="#bd286c" cx="17.6" cy="6.6" r="1.3"/>',
    youtube:
      '<rect x="1" y="4.5" width="22" height="15" rx="4" fill="#e11"/><path fill="white" d="M10 8l6.8 4-6.8 4z"/>',
  };
  const profiles = accounts?.links?.length
    ? `<div class="socialLinks">${accounts.links
        .map(({ label, url }) => {
          const glyph =
            networks[label.toLowerCase()] ||
            {
              x: '<path fill="currentColor" d="M2 2h6l5 7 6-7h3l-8 9 9 11h-7l-5-7-6 7H2l8-9Z"/>',
              whatsapp:
                '<circle cx="12" cy="12" r="11" fill="#168b4b"/><path stroke="white" stroke-width="4" d="M7 6q0 10 11 11" fill="none"/>',
            }[label.toLowerCase()] ||
            '<path d="M5 19L19 5M6 5h13v13" stroke="currentColor" stroke-width="2" fill="none"/>';
          return `<a target="_blank" rel="noopener noreferrer" href="${e(url)}"><svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24">${typeof glyph === "string" ? glyph : ""}</svg>${e(label)}</a>`;
        })
        .join("")}</div>`
    : "";
  const footer = (links3) =>
    `<footer><div class="wrap"><div class="foot"> <div>${a(home, logo)}<p>${(zh ? b8.taglineZh : b8.tagline) ? e(zh ? b8.taglineZh : b8.tagline) : txt("footer", t("Commercial display solutions", "商用显示解决方案"), "页脚简介")}</p>${footerContact}${legalLine}${accounts?.position !== "bottom" ? profiles : ""}</div><div>${a(cat, label) + a(sol, solutions) + a(res, resources) + journals + a(pre + "/downloads", downloads) + a(pre + "/about", about)}</div><div>${a(contactHref, contactName) + a(q, request + " ↗")}${co.hours ? `<small>${e(co.hours)}</small>` : ""}</div></div>${links3}${accounts?.position === "bottom" ? profiles : ""}<div class="row fine">© ${new Date().getUTCFullYear()} Dinbye ${a(pre + "/privacy", privacy)}</div></div></footer>`;
  const kicker = (x) => `<div class="kicker">${e(x)}</div>`;
  const intro = (h, k = "Dinbye", m = "") =>
    `<div class="intro">${kicker(k)}<h1${m}>${e(h)}</h1></div>`;
  const pageHeading = (key, heading) => {
    const value = text(key, heading);
    return intro(
      value,
      "Dinbye",
      mark("text:" + code + ":" + key, "页面主标题", value),
    );
  };
  const product = (p) => pre + "/product/" + p.id;
  const sizeText = (p) =>
    p.sizes
      ? p.sizes
          .split(",")
          .map((x) => x.trim() + "″")
          .join(" · ")
      : l(groups[p.group]);
  const card = (p) =>
    a(
      product(p),
      `<div class="pic"><img${item("products", p, "image", p.image, "产品主图")} loading="lazy" alt="${e(name(p))}" src="${e(p.image)}"></div><small>${e(l(groups[p.group]))}</small><h3><span${item("products", p, "name", name(p), "产品名称")}>${e(name(p))}</span> ${icon("up")}</h3><p>${e(sizeText(p))}</p>`,
      "card",
    );
  const grid = (arr) =>
    `<div class="grid">${arr.map((p) => `<div class="item">${card(p)}${ops(p)}</div>`).join("")}</div>`;
  const paragraphs = (x) =>
    x
      .split("\n")
      .filter(Boolean)
      .map((y) => `<p>${e(y)}</p>`)
      .join("");
  const articles = (arr) =>
    arr
      .map((p) =>
        a(
          pre + postPath(p),
          `<img${item("posts", p, "image", p.image, "文章封面")} src="${e(p.image)}" alt="${e(name(p))}"><div>${p.date ? `<time datetime="${p.date}">${p.date}</time>` : ""}<h3${item("posts", p, "name", name(p), "文章标题")}>${e(name(p))}</h3><p${item("posts", p, "text", copy(p), "文章正文 · 首段作为摘要")}>${e(copy(p).split("\n")[0])}</p></div>${arrow}`,
          "article",
        ),
      )
      .join("");
  const heading = (x, u, y, k) =>
    `<div class="row head"><h2>${k ? txt(k, x, "模块标题") : e(x)}</h2>${k ? button(k + "-link", y, u, arrow, "more") : a(u, e(y) + arrow, "more")}</div>`;
  const frame = (x) => `<div class="wrap section">${x}</div>`;
  const widget = (row) =>
    extension(row, {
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
      edit: !!options.editFields,
      code,
      rich,
      postLabel,
      newsLabel,
    });
  let body = "",
    title = "",
    desc = regionalCopy?.[1] || t(s.subtitle, s.cnSubtitle),
    status = 200,
    photo = s.hero,
    ld = null;
  const extra3 = pages3({
    code,
    pre,
    v,
    w,
    e,
    s,
    guard,
    ready,
    articles: allPosts,
    products,
    rich,
    frame,
    intro,
    path,
    langName: name,
    old: zh
      ? options.privacyCn
      : code === "en"
        ? options.privacy
        : options[code + "Privacy"],
  });
  if (standalone) {
    const local = standalone.words[code],
      fallback = standalone.words.en;
    title = titles(standalone, code);
    const prose = local?.body || fallback.body;
    desc = prose.split("\n")[0] || title;
    const field = (k, label, kind, val) =>
      mark(
        "standalone:" + standalone.slug + ":" + code + "-" + k,
        label,
        val,
        kind,
      );
    body = frame(
      `<article class="policy customDoc">${intro(title, "Dinbye", field("title", "独立页面标题", "text", title))}<div class="rich"${field("body", "独立页面正文", "rich", prose)}>${rich(prose)}</div></article>`,
    );
  } else if (comparisonPage) {
    const entry = guide.sizing(comparisonPage);
    title = entry.title;
    desc = entry.summary;
    photo = entry.photo;
    trail = [[resources, res]];
    body = frame(
      `<article class="guideArticle">${a(res, "← " + resources)}${intro(title, guide.heading)}${entry.content}</article>`,
    );
  } else if (extra3.body) {
    body = extra3.body;
    if (path === "/site-map" && livePages.length)
      body += frame(
        '<div class="directory">' +
          livePages
            .map((p) => a(pre + pagePath(p), e(titles(p, code))))
            .join("") +
          "</div>",
      );
    title = extra3.title;
    desc = title + " | Dinbye";
  } else if (path === "/") {
    title = regionalCopy
      ? "Dinbye | " + tr("Interactive Displays") + " & " + tr("Digital Signage")
      : zh
        ? "Dinbye | 交互平板与商用显示解决方案"
        : s.seo;
    const order = homeLayout(options),
      liveBlocks = order.filter((x) => !x.hidden),
      showHero = liveBlocks.some((x) => x.id === "hero");
    const deck = model(s, options, products),
      front = deck.slides.find((x) => !x.hidden);
    const hero = carousel({
      deck,
      code,
      e,
      arrow,
      mark,
      edit: !!options.editFields,
    });
    if (front && showHero) {
      photo = front.image || photo;
      desc = front.words[code].desc || desc;
    }
    body = `${hero || '<section class="hero" hidden></section>'}
 <section class="wrap homeSection">${heading(t("Product Categories", "产品分类"), cat, t("View all products", "查看全部产品"), "categories")}<div class="tiles">${groupsList
   .slice(0, 4)
   .map(([g, v], i) =>
     a(
       cat + "/" + g,
       scene(i, "tile:" + g) +
         `<h3>${txt("tile:" + g, l(v), "分类卡片标题")} ${icon("up")}</h3>`,
       "tile",
     ),
   )
   .join("")}</div></section>
 <section class="wrap homeSection">${heading(t("Featured Products", "精选产品"), cat, all, "featured")}${grid(products.slice(0, order.find((x) => x.id === "featured")?.count || 3))}</section>
 <section class="wrap section">${heading(postLabel, pre + "/articles", seeAll, "articles")}${articles(posts.slice(0, order.find((x) => x.id === "articles")?.count || 2))}</section>`;
    const sections = Object.fromEntries(
      body
        .split("</section>")
        .slice(0, 4)
        .map((x, i) => {
          const k = ["hero", "categories", "featured", "articles"][i];
          return [
            k,
            x.trim().replace("<section ", `<section data-block="${k}" `) +
              "</section>",
          ];
        }),
    );
    // Put an editable route to buying advice next to the article teasers.
    if (guide.directory.length && sections.articles)
      sections.articles = sections.articles.replace("</section>", ()=>
        `<div style="margin-top:24px">${button("guide-hub",guide.heading,res,arrow,"more")}</div></section>`);
    sections.industries = `<section data-block="industries" class="wrap homeSection">${heading(solutions, sol, t("Explore solutions", "行业方案"), "industries")}${industryLinks}</section>`;
    sections.cta = `<section data-block="cta" class="wrap ribbon"><h2>${txt("cta", t("Talk to us", "联系我们"), "联系横幅标题")}</h2>${button("cta-link", request, q, arrow)}</section>`;
    const banner = zh
      ? options.bannerCn || options.banner || ""
      : options[code + "Banner"] || options.banner || "";
    sections.banner = `<section data-block="banner" class="wrap homeSection banner"${mark("options:main:" + (zh ? "bannerCn" : code === "en" ? "banner" : code + "Banner"), "自定义图文", banner, "rich")}>${rich(banner)}</section>`;
    sections.news =
      news.length || options.editFields || opt.preview
        ? `<section data-block="news" class="wrap section">${heading(newsLabel, pre + "/news", seeAll, "news")}${news.length ? articles(news.slice(0, order.find((x) => x.id === "news")?.count || 3)) : '<p class="x-empty">发布行业新闻后会自动展示。空栏目对访客隐藏。</p>'}</section>`
        : "";
    for (const row of order)
      if (row.id.startsWith("b-") && (!row.hidden || opt.preview))
        sections[row.id] = widget(row);
    if (!posts.length && !options.editFields && !opt.preview)
      sections.articles = "";
    body = liveBlocks.map(({ id }) => sections[id]).join("");
    if (!showHero || !hero) body = frame(intro(title)) + body;
    if (opt.preview)
      body += Object.keys(sections)
        .filter((k) => !liveBlocks.some((x) => x.id === k))
        .map((k) => sections[k].replace("<section ", "<section hidden "))
        .join("");
  } else if (path === "/compare" || path === "/list") {
    title = path === "/list" ? cart : comparison;
    body = frame(intro(title) + `<div id="basketPage"></div>`);
  } else if (path === "/downloads") {
    title = downloads;
    body = frame(
      pageHeading("head-downloads", downloads) +
        (v.catalogCTA ? btn(q + "?intent=catalog", w.catalog) : "") +
        `<div class="ribbon"><div><h2>${t("Product catalog", "产品目录")}</h2><small>Dinbye · English · PDF</small></div><button class="btn" data-pdf="all">${icon("download")} PDF</button></div>${docs()}<input id="docFilter" placeholder="${search}">${products.map((p) => `<div class="dl"><img src="${e(p.image)}" alt="${e(name(p))}">${a(product(p), e(name(p)))}<button data-pdf="${p.id}">${icon("download")} EN · PDF</button></div>`).join("")}`,
    );
  } else if (
    path === "/products" ||
    groupsList.some(([g]) => path === "/products/" + g)
  ) {
    const term = param("q").trim().toLowerCase(),
      g = id || "",
      sz = param("size");
    const list = products.filter(
      (p) =>
        (!g || p.group === g || parentGroup.get(p.group) === g) &&
        (!sz || p.sizes.split(/,\s*/).includes(sz)) &&
        (!term ||
          [p.name, p.cn, p.specs, p.sizes, ...groups[p.group]]
            .join(" ")
            .toLowerCase()
            .includes(term)),
    );
    title = g ? l(groups[g]) : label;
    if (g && !Object.hasOwn(original, g))
      desc = title + " · " + (list.slice(0, 4).map(name).join(" · ") || label);
    items = list.map((p) => [name(p), product(p)]);
    if (g) trail = [[label, cat]];
    if (parentGroup.get(g))
      trail.push([
        l(groups[parentGroup.get(g)]),
        cat + "/" + parentGroup.get(g),
      ]);
    const sizes = [
      ...new Set(
        products.flatMap((p) => p.sizes.split(/,\s*/)).filter(Boolean),
      ),
    ].sort((a, b) => a - b);
    body = frame(
      pageHeading("head-products" + (g ? ":" + g : ""), title) +
        `<div class="tabs">${a(cat, all, g ? "" : "sel") + groupsList.map(([k, v]) => a(cat + "/" + k, e(l(v)), k === g ? "sel" : "")).join("")}</div>
 ${
   g && groupsList.some(([k]) => parentGroup.get(k) === g)
     ? '<div class="tabs">' +
       groupsList
         .filter(([k]) => parentGroup.get(k) === g)
         .map(([k, v]) => a(cat + "/" + k, e(l(v))))
         .join("") +
       "</div>"
     : ""
 }<form class="filter"><input name="q" placeholder="${search}" value="${e(param("q"))}"><select name="size" aria-label="Size"><option value="">${t("All sizes", "所有尺寸")}</option>${sizes.map((x) => `<option value="${e(x)}" ${sz === x ? "selected" : ""}>${e(x)}″</option>`).join("")}</select><button class="btn">${icon("search")}</button>${a(cat + (g ? "/" + g : ""), t("Reset", "重置"))}</form><p>${list.length} ${t("results", "条结果")}</p>` +
        grid(list) +
        (g && !term && !sz
          ? (guide.criteria(g) ? guide.answer(...guide.criteria(g)) : "") +
            guide.catalogTable(g, list) +
            guide.links(g)
          : ""),
    );
  } else if (products.some((p) => path === "/product/" + p.id)) {
    const p = products.find((p) => p.id === id),
      isE = id === "e-series",
      sizes = p.sizes.split(/,\s*/).filter(Boolean),
      selected = sizes.includes(param("size")) ? param("size") : sizes[0] || "";
    title = name(p);
    desc = copy(p);
    photo = p.image;
    record = p;
    group = l(groups[p.group]);
    trail = [
      [label, cat],
      ...(parentGroup.get(p.group)
        ? [
            [
              l(groups[parentGroup.get(p.group)]),
              cat + "/" + parentGroup.get(p.group),
            ],
          ]
        : []),
      [group, cat + "/" + p.group],
    ];
    const list = [
      p.image,
      ...(p.gallery || []),
      ...(isE
        ? selected === "110"
          ? ["/img/sp10.webp", "/img/sp11.webp"]
          : ["/img/sp20.webp", "/img/sp21.webp"]
        : []),
    ];

    // Short, visible answers come from the same catalog fields as the table.
    const specValue = k => p.specs.split("\n").find(line=>line.startsWith(k+"|"))?.split("|")[2]?.trim();
    const resolution=specValue("Resolution"), luminance=specValue("Brightness");
    const sizeList = sizes.map(x=>x+"″").join(zh?"、":", ");
    const facts = [
      resolution && resolution.length<60 ? t("Resolution","分辨率")+" "+resolution : "",
      luminance ? t("Brightness","亮度")+" "+luminance : "",
    ].filter(Boolean).join(" · ");
    const answerLabel=L("Which sizes are listed for {model}?|{model} 有哪些尺寸？|In welchen Größen gibt es {model}?|Quelles tailles pour {model} ?|¿Qué tamaños hay para {model}?").replace("{model}",()=>title);
    const sizeAnswer = !meta.answer && sizes.length>1 && facts
      ? `<div class="productFacts"><h3>${e(answerLabel)}</h3><p>${e(sizeList)}</p><p>${e(facts)}</p></div>`
      : "";

    const row = (key, v) => `<tr><th scope="row">${e(key)}</th><td>${e(v)}</td></tr>`;
    const data = p.specs
      .split("\n")
      .filter(Boolean)
      .map((line) => {
        const [en, cn, val] = line.split("|");
        return row(
          t(en, cn || en),
          val === "Wireless"
            ? L("Wireless|无线|Drahtlos|Sans fil|Inalámbrico")
            : val || cn,
        );
      })
      .join("");
    const spec = variants.find((x) => x[0] === +selected);
    let extra = "";
    if (isE && spec) {
      const [n, area, w, d, h, v, kg, gw, pack, depth] = spec;
      extra = `<h3>${n}″ · ${t("Installation & power", "安装与功耗")}</h3><table>${[
        ["Active area", "显示区域", area + " mm"],
        ["Brightness", "亮度", (n === 110 ? "350–450" : "300–350") + " cd/m²"],
        ["Max. power", "整机功耗", "≤" + w + " W"],
        ["OPS power", "OPS 功耗", n === 110 ? "≤120 W" : "≤110 W"],
        ["Standard (W × D × H)", "标准款（宽 × 深 × 高）", d + " mm"],
        ["With camera", "摄像头款", d.replace(/\d+$/, h) + " mm"],
        [
          "VESA (H × V)",
          "安装孔距（横 × 纵）",
          v + " × " + (n === 110 ? 700 : 400) + " mm",
        ],
        ["Bracket depth", "支架厚度", depth + " mm"],
        ["Net / gross", "净重 / 毛重", kg + " / " + gw + " kg"],
        ["Packed dimensions", "包装尺寸", pack + " mm"],
      ]
        .map(([x, y, v]) => row(t(x, y), v))
        .join("")}</table>`;
    }
    body =
      frame(`<div class="crumb">${a(cat, label)} / ${a(cat + "/" + p.group, e(l(groups[p.group])))} / ${e(title)}</div><div class="split"><div><div class="pic"><img${item("products", p, "image", p.image, "产品主图")} id="mainpic" fetchpriority="high" src="${e(p.image)}" alt="${e(title)}"></div>${list.length > 1 ? `<div class="thumbs">${list.map((x, i) => `<button data-src="${e(x)}"><img src="${e(x)}" loading="lazy" alt="${e(title)} · ${L("Image|图片|Bild|Image|Imagen")} ${i + 1}"></button>`).join("")}</div>` : ""}</div>
 <div>${kicker(l(groups[p.group]))}<h1${item("products", p, "name", title, "产品名称")}>${e(title)}</h1><div class="rich"${item("products", p, "text", desc, "产品介绍")}>${rich(desc)}</div><div class="tabs">${sizes.map((x) => a(product(p) + "?size=" + encodeURIComponent(x), e(x) + "″", selected === x ? "sel" : "")).join("")}</div>${btn(q + "?id=" + id + "&amp;size=" + encodeURIComponent(selected), request)} <button class="print more">${icon("download")} ${t("Print / Save PDF", "打印或存为 PDF")}</button></div></div>
 <div class="choiceRow">${a(q + "?intent=sample&amp;id=" + id + "&amp;size=" + encodeURIComponent(selected), w.sample)} ${a(q + "?intent=meeting&amp;id=" + id + "&amp;size=" + encodeURIComponent(selected), w.meeting)}</div><div class="configBar">${ops(p, selected)}<button class="doc" data-pdf="${p.id}">${icon("download")} EN · PDF</button>${docs(p.id)}</div>
 ${p.video ? `<div class="external" data-video="${e(p.video)}"><button data-options>${w.video} · ${e(new URL(p.video).hostname)}</button></div>` : ""}
 ${productNotes(p, zh, L, rich)}
 ${!data && !extra ? guide.accessory(p) || `<div class="d61note" id="specs">${L("Send the model and mounting or connection details so we can check compatibility.|请提供配套型号与安装或连接要求，方便核对适配性。|Bitte Modell und Anschlussart angeben.|Indiquez le modèle et les connexions.|Indique el modelo y la conexión.")} ${a(q + "?id=" + p.id, request + " ↗")}</div>` : `<div class="spec" id="specs"><h2>${t("Specifications", "产品规格")}</h2>${sizeAnswer}${extra}<table>${data || row(label, title)}</table><p>${t("Images are illustrative. Confirm options and mounting dimensions before ordering.", "图片仅供参考，订购前请确认选配项和安装尺寸。")}</p></div>`}
 ${
   p.faq
     ? `<div class="faq"><h2>${t("Frequently asked questions", "常见问题")}</h2>${p.faq
         .split("\n")
         .filter((x) => x.includes("|"))
         .map((x) => {
           const [ask, answer, cn, ans] = x.split("|");
           return `<details><summary>${e(zh && cn ? cn : ask)} ＋</summary><p>${e(zh && ans ? ans : answer)}</p></details>`;
         })
         .join("")}</div>`
     : ""
 }
 ${isE ? guide.matrix(sizes) + `<p class="sizeNote">${L("Check availability of the 85″ model before ordering. The 85″ and 86″ units share casing dimensions but differ in active area and net weight.|订购前请确认 85 英寸供货情况。85 与 86 英寸的外形尺寸相同，显示区域和净重不同。|Verfügbarkeit des 85″-Modells prüfen. 85″ und 86″ haben gleiche Außenmaße, aber unterschiedliche Bildflächen und Nettogewichte.|Vérifiez la disponibilité du 85″. Les 85″ et 86″ ont les mêmes dimensions extérieures mais diffèrent par la surface active et le poids net.|Confirme la disponibilidad de 85″. Los modelos de 85″ y 86″ tienen iguales dimensiones exteriores pero distinta superficie activa y peso neto.")}</p>` : ""}
 ${guide.links(p.group)}
 <div class="related">${heading(t("More products", "更多产品"), cat, all)}${grid(
   products
     .filter((x) => x.id !== id)
     .sort((a, b) => Number(b.group === p.group) - Number(a.group === p.group))
     .slice(0, 3),
 )}</div>`);
  } else if (path === "/solutions") {
    title = solutions;
    items = uses.map(([h, , , slug]) => [h, sol + "/" + slug]);
    body = frame(
      pageHeading("head-solutions", title) +
        uses
          .map(
            ([h, d, g, slug, n], i) =>
              `<div class="split use" id="use${i}">${scene(n, "use:" + slug)}<div><h2>${txt("use:" + slug, h, "行业名称")}</h2><p>${txt("usebody:" + slug, d, "行业介绍")}</p>${button("solution:" + slug, t("Project planning", "方案详情"), sol + "/" + slug, arrow)}</div></div>`,
          )
          .join(""),
    );
  } else if (uses.some((x) => path === "/solutions/" + x[3])) {
    const [h, d, g, , n] = uses.find((x) => x[3] === id);
    title = h;
    trail = [[solutions, sol]];
    desc = d;
    body = frame(
      `<div class="split use">${scene(n, "use:" + id)}<div>${intro(h, solutions, mark("text:" + code + ":use:" + id, "行业名称", h))}<p>${txt("usebody:" + id, d, "行业介绍")}</p><p>${t("Please confirm the mounting position, viewing distance and power supply with your installer.", "请与安装方核实安装位置、观看距离和供电情况。")}</p>${btn(q, request)}</div></div>${heading(label, cat + "/" + g, l(groups[g]))}${grid(products.filter((x) => x.group === g).slice(0, 3))}${guide.links(g)}${industryLinks}`,
    );
  } else if (path === "/contact") {
    title = contactName;
    desc =
      (zh ? co.introZh : co.intro) ||
      L(
        "Tell us where your display will be installed, how it will be used and how many units you need.|告诉我们安装地点、使用场景和预计数量。|Nennen Sie Montageort, Anwendung und Stückzahl.|Précisez le lieu de pose, l’usage et la quantité.|Indique ubicación, uso y cantidad.",
      );
    const card = (url, h, txt) =>
      a(url, `<b>${h} ↗</b><span>${txt}</span>`, "d61card");
    const extraInfo = [
      [L("Office|办公地址|Büro|Bureau|Oficina"), co.office],
      [L("Business hours|工作时间|Geschäftszeiten|Horaires|Horario"), co.hours],
      [L("Regions served|服务区域|Regionen|Régions|Regiones"), co.region],
      [L("Languages|服务语言|Sprachen|Langues|Idiomas"), co.languages],
      [
        L(
          "Response time|回复时间|Antwortzeit|Délai de réponse|Plazo de respuesta",
        ),
        co.reply,
      ],
    ].filter((x) => x[1]);
    body =
      frame(`<div class="d61contact"><div>${intro(title)}${legalLine}<p>${e(desc)}</p><div class="contacts">${contact}</div>${co.support ? a("mailto:" + e(co.support), e(co.support)) : ""}${profiles}
 ${extraInfo.length ? "<dl>" + extraInfo.map(([k, v]) => "<dt>" + k + "</dt><dd>" + e(v) + "</dd>").join("") + "</dl>" : ""}</div>
 <div>${card(q, request, L("Model, quantity and destination|型号、数量和交货地|Modell, Menge und Ziel|Modèle, quantité et destination|Modelo, cantidad y destino"))}${card(q + "?intent=sample", w.sample, L("Check a configuration|确认样机配置|Konfiguration prüfen|Vérifier une configuration|Confirmar configuración"))}${card(q + "?intent=distributor", w.distributor, L("Discuss your market|洽谈市场合作|Markt besprechen|Parler de votre marché|Hablar del mercado"))}${card(q + "?intent=support", w.support, L("Model and service request|产品型号与售后需求|Modell und Serviceanfrage|Modèle et assistance|Modelo y asistencia"))}</div></div>`);
  } else if (path === "/about") {
    title = text("about", about + " Dinbye");
    desc = regionalCopy?.[2] || t(s.about, s.cnAbout);
    body = frame(
      `<div class="split use">${scene(0, "about")}<div>${intro(title, "Dinbye", mark("text:" + code + ":about", "关于页面标题", title))}<div${mark(zh ? "settings:main:cnAbout" : code === "en" ? "settings:main:about" : "options:main:" + code + "About", "品牌介绍", desc, "paragraph")}>${paragraphs(desc)}</div>${legalLine}<div class="directory">${extra3.company}</div>${["company", "address", "oem", "certs", "warranty"].map((k) => (options[k] ? `<div${mark("options:main:" + k, "公司资料", options[k], "rich")}>${rich(options[k])}</div>` : "")).join("")}${button("about-link", request, q, arrow)} ${a(contactHref, contactName + " ↗", "more")}</div></div>${aboutCards(co, v, code, pre, e, L)}${displays62(options.work62, zh, L, e)}`,
    );
  } else if (path === "/news" || path === "/articles") {
    const press = path === "/news",
      rows = press ? news : posts;
    title = press ? newsLabel : postLabel;
    desc = press
      ? L(
          "News and developments in commercial display technology.|商用显示技术与行业动态。|Aktuelles zur Displaytechnologie.|Actualités des technologies d’affichage.|Actualidad de la tecnología de pantallas.",
        )
      : L(
          "Practical articles on choosing and installing displays.|商用显示产品选型与安装文章。|Artikel zur Auswahl und Montage von Displays.|Conseils de sélection et installation des écrans.|Artículos de selección e instalación de pantallas.",
        );
    items = rows.map((x) => [name(x), pre + postPath(x)]);
    body = frame(
      pageHeading("head-" + path.slice(1), title) +
        `<div class="tabs">${showStories ? a(pre + "/articles", postLabel, press ? "" : "sel") : ""}${showNews ? a(pre + "/news", newsLabel, press ? "sel" : "") : ""}${a(res, t("Display Guides", "选型指南"))}</div>` +
        (rows.length
          ? articles(rows)
          : `<p class="x-empty">${L("No posts yet.|暂无内容|Noch keine Beiträge.|Pas encore de publications.|Aún no hay publicaciones.")}</p>`),
    );
  } else if (path === "/resources") {
    title = resources;
    items = [
      ...guide.directory,
      ...posts.map((p) => [name(p), res + "/" + p.id]),
    ];
    body = frame(
      pageHeading("head-resources", title) +
        guide.links() +
        articles(posts) +
        `<div class="use">${btn(cat, t("Find printable product sheets", "查看可打印产品规格"))}</div>`,
    );
  } else if (allPosts.some((p) => path === postPath(p))) {
    const p = allPosts.find((x) => path === postPath(x)),
      isNews = p.channel === "news",
      back = isNews ? newsLabel : postLabel,
      backlink = pre + (isNews ? "/news" : "/articles");
    record = p;
    trail = [[back, backlink]];
    title = name(p);
    desc = copy(p);
    photo = p.image;
    const advice = {"plan-a-room":"panels","delivery-access":"panels","shopfront":"window","meeting-room-rfq":"panels"};
    const extraGuides=Object.hasOwn(advice,p.id) ? guide.links(advice[p.id]) : "";
    body = frame(
      `<article>${a(backlink, "← " + back)}${intro(title, "Dinbye", item("posts", p, "name", title, "文章标题"))}<div class="byline">${[p.author, p.topic].filter(Boolean).map(e).join(" · ")} ${p.updated ? e(L("Updated|更新于|Aktualisiert|Mis à jour|Actualizado")) + " " + e(p.updated) : ""} ${p.date ? `<time datetime="${p.date}">${p.date}</time>` : ""}${p.source ? `<a rel="noopener noreferrer" target="_blank" href="${e(p.source)}">${L("Source|信息来源|Quelle|Source|Fuente")} ↗</a>` : ""}</div><div class="pic"><img${item("posts", p, "image", photo, "文章封面")} src="${e(photo)}" alt="${e(title)}"></div><div${item("posts", p, "text", desc, "文章正文")}>${articleText(desc, rich, e, L)}</div>${guide.links(id === "shopfront" ? "window" : ["plan-a-room", "meeting-room-rfq", "delivery-access"].includes(id) ? "panels" : "")}${btn(q, request)}<div class="directory">${products
        .filter(
          (x) =>
            (p.relatedIds || "").split(/[, ]+/).includes(x.id) ||
            [x.id, x.name.split(" ")[0]].some(
              (term) =>
                term.length > 2 &&
                p.text.toLowerCase().includes(term.toLowerCase()),
            ),
        )
        .slice(0, 4)
        .map((x) => a(product(x), e(name(x))))
        .join("")}</div>${extraGuides}</article>${relatedPosts(allPosts, p, articles, L)}`,
    );
  } else if (path === "/quote") {
    title = request;
    const field = (k, n, type = "text", required = true, value = "") =>
      `<label>${n}${required ? " *" : ""}<input name="${k}" type="${type}" maxlength="150" ${required ? "required" : ""} value="${e(value)}"></label>`;
    body =
      frame(`<div class="split quote"><div>${pageHeading("head-quote", title)}<p>${txt("quote-intro", t("Tell us about the space, screen size and quantity. We’ll help you narrow down the options.", "请告诉我们应用场景、屏幕尺寸与数量，我们将协助您选型。"), "询价说明")}</p><div class="contacts">${contact}</div></div><form id="quote">
 ${field("name", t("Full name", "姓名"))}${field("email", t("Work email", "工作邮箱"), "email")}${field("company", t("Company", "公司"), "text", false)}${field("country", t("Country / region", "国家或地区"), "text", false)}
 <label class="span">${zh ? "需求类型" : request}<select name="intent">${["quote", "sample", "meeting", "distributor", "catalog", "support"].map((k) => `<option value="${k}" ${param("intent") === k ? "selected" : ""}>${w[k]}</option>`).join("")}</select></label><label class="span" id="timeField" hidden>${w.schedule}<input name="schedule" maxlength="120"></label>
 <label class="span">${label}<select name="product"><option value="">${t("Help me choose", "需要选型建议")}</option>${products.map((p) => `<option ${p.id === param("id") ? "selected" : ""} data-image="${e(p.image)}" data-sizes="${e(p.sizes)}" value="${e(p.name)}">${e(name(p))}</option>`).join("")}</select></label>
 <div class="span" id="d61selection" hidden></div><datalist id="d61sizes"></datalist>
 ${field("size", t("Size (inches)", "尺寸（英寸）"), "text", false, param("size"))}${field("quantity", t("Quantity", "数量"), "number", false)}
 <label class="span">${t("Project details", "需求说明")} *<textarea required name="message" maxlength="4000" rows="5"></textarea></label>
 ${
   options.hideAttachment
     ? s.email
       ? `<small class="span">${L("To share files, email us directly|如需发送附件，请直接发邮件至|Für Dateien schreiben Sie an|Pour vos fichiers, écrivez à|Para adjuntos, escríbanos a")} ${a("mailto:" + e(s.email), e(s.email))}</small>`
       : ""
     : `<div class="span rfqFiles">
 <label class="rfqPick" for="rfqPick"><strong><span aria-hidden="true">＋</span> ${L("Add files or drop them here|添加附件或拖放文件到这里|Dateien auswählen oder ablegen|Ajouter ou déposer des fichiers|Añadir o soltar archivos")}</strong>
 <small>${L("Up to 5 files|最多 5 个附件|Bis zu 5 Dateien|5 fichiers maximum|Hasta 5 archivos")} · ${r2 ? "5 MB" : "800 KB / " + L("file|件|Datei|fichier|archivo") + " · 2 MB"} ${L("total|合计|insgesamt|au total|en total")}</small>
 <small>Word · PowerPoint · Excel · PDF · EML / MSG<br>JPG · PNG · GIF · WebP · ZIP · RAR · 7Z</small>
 <input type="file" name="file" id="rfqPick" multiple accept="${allowed}" data-max="${r2 ? 5000000 : 800000}" data-total="${r2 ? 5000000 : 2000000}"></label>
 <div id="rfqList" aria-live="polite"></div><small id="rfqError" role="alert"></small>
 <small>${L("Files may be emailed to our team. Please omit sensitive personal data.|附件可能通过邮件发给业务团队，请勿包含敏感个人信息。|Dateien können per E-Mail an unser Team gehen. Bitte keine sensiblen Daten.|Fichiers transmis par courriel à notre équipe. Évitez les données sensibles.|Podemos enviar los archivos por correo al equipo. Evite datos sensibles.")}</small></div>`
 }
 ${guard}<input hidden name="website" tabindex="-1" autocomplete="off"><input type="hidden" name="consent" value="on"><small class="span">${w.purpose} ${a(pre + "/privacy", w.privacy)}</small>${options.mail ? `<label class="span check"><input type="checkbox" name="marketing">${w.newsletter}</label>` : ""}<button class="btn span" ${ready ? "" : "disabled"}>${t("Send request", "提交询盘")} ${arrow}</button><div class="span" role="status">${ready ? "" : t("Preview only. Inquiry storage is not connected.", "当前为预览，尚未连接询盘数据库。")}</div></form></div>`);
  } else {
    title = t("Page not found", "页面不存在");
    status = 404;
    body = frame(intro(title, "404") + btn(home, t("Home", "返回首页")));
  }
  const addons =
    options.visual?.layouts?.[path] ||
    (options.editFields ? [{ type: "main" }] : null);
  if (path !== "/" && status === 200 && addons)
    body = addons
      .filter((x) => !x.hidden)
      .map((row) =>
        row.type === "main"
          ? `<div data-block="main">${body}</div>`
          : widget(row),
      )
      .join("");
  const canonical = origin + actual(pre + path, options);
  const translations = variantsFor(path, options, record);
  const indexable =
    status === 200 &&
    !options.preview &&
    (path !== "/news" || showNews) &&
    (path !== "/articles" || showStories) &&
    translations.some((x) => x.code === code) &&
    !param("q") &&
    !(param("size") && (path === "/products" || path.startsWith("/products/")));
  if (meta.answer && status === 200)
    body += frame(
      guide.answer(
        meta.question ||
          L("At a glance|要点速览|Auf einen Blick|En bref|En resumen"),
        meta.answer,
      ),
    );
  let { docTitle, summary } = metadata({
    code,
    path,
    record,
    group,
    desc,
    title,
    meta,
    guide,
    t,
    extra3,
  });
  if(path==="/" && code==="en"){
    if(b8.seo && !meta.title) docTitle=b8.seo;
    if(b8.summary && !meta.desc && !meta.answer) summary=b8.summary;
  }
  const chat = ready
    ? `<button id="bubble" aria-label="${t("Talk to us", "联系我们")}"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 11a9 9 0 0 1-12 8.5L3 21l1.6-5.1A9 9 0 1 1 21 11Z"/><path d="M8 10h8m-8 4h5"/></svg></button><div id="chat" hidden><div class="row"><h3>Dinbye</h3><button id="endchat">×</button></div><b>${t("How can we help?", "有什么可以帮您？")}</b><small>${t("Include your email if you need a reply after leaving.", "离开后需要回复请留下邮箱。")}</small><div id="transcript"></div><form id="chatSend"><textarea rows="2" required maxlength="1500"></textarea><div id="verifyChat"></div><div class="row">${a(pre + "/privacy", privacy)}<button class="btn small">${t("Send", "发送")}</button></div></form></div>`
    : "";
  const skin = options.visual?.themes?.[path] || options.visual?.themes?.site || "classic";
  const paint = (fragment, region) => extraCopy(fragment,region,path,code,options.visual,options.editFields);
  if (addons?.some(x=>x.type==="main" && x.hidden) && !body.includes("<h1"))
    body = body.replace("<h2>","<h1>").replace("</h2>","</h1>");
  const misc = `<div id="floating" hidden></div><div id="feedback" role="status" hidden></div>${paint(chat,"chat")}<script type="application/json" id="config">${JSON.stringify(configData).replaceAll("<", "\\u003c")}</script><script defer src="/preferences.js"></script><script defer src="/buyer.js?v=801"></script>${siteKey ? '<script defer src="https://challenges.cloudflare.com/turnstile/v0/api.js"></script>' : ""}`;
  const shareType = /^\/(?:guides|resources|news)\//.test(path) ? "article" : "website";
  const shareMeta = `<meta property="og:locale" content="${({en:"en_US",zh:"zh_CN",de:"de_DE",fr:"fr_FR",es:"es_ES"})[code]}"><meta property="og:image:alt" content="${e(title)}"><meta name="twitter:image" content="${e(origin+photo)}"><meta name="twitter:image:alt" content="${e(title)}">`;
  const hreflang = indexable
    ? alternates(translations)
        .map(
          ([k, href]) =>
            `<link rel="alternate" hreflang="${k}" href="${e(origin + href)}">`,
        )
        .join("")
    : "";
  const style = `<link rel="stylesheet" href="/v2.css"><style>:root{--orange:${options.accent};--cols:${options.columns};--round:${options.radius}px}
  ${comparisonPage?.[1].some(id => id.startsWith("accessory-")) ? `
  .guideArticle .specScroll table{width:100%;min-width:0}
  .guideArticle .specScroll :is(td,th){white-space:normal;overflow-wrap:break-word;line-height:1.55;vertical-align:top}
  .guideArticle .specScroll tbody th{width:24%}
  .guideArticle .specScroll td:first-of-type{width:23%}
  @media(max-width:760px){
    .guideArticle .specScroll :is(table,caption,tbody,tr,tbody th,td){display:block;position:static;width:100%;max-width:none;min-width:0;box-sizing:border-box}
    .guideArticle .specScroll thead{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
    .guideArticle .specScroll tbody tr{border-top:1px solid var(--rule);padding:17px 0}
    .guideArticle .specScroll tbody :is(th,td){border:0;box-shadow:none;padding:0;background:transparent}
    .guideArticle .specScroll tbody th{font-size:17px}
    .guideArticle .specScroll td:first-of-type{width:100%;margin:6px 0;color:#62625e}
    .guideArticle .specScroll td:last-of-type{font-size:15px}
  }` : ""}
  body{--accent:var(--orange)}
  .more svg,.tile svg,.rfqPick strong span{color:var(--orange)}
  input:focus,textarea:focus,select:focus{outline-color:var(--orange)}
  .rfqFiles .rfqPick:hover,.rfqFiles .dragging,.rfqFiles .rfqPick:focus-within{border-color:var(--orange);background:color-mix(in srgb,var(--orange) 6%,white)}
  .productFacts{border-left:3px solid var(--orange);padding-left:20px;margin:20px 0 30px;overflow-wrap:anywhere}
  main .spec .productFacts h3{margin:0 0 10px;font-size:clamp(18px,1.6vw,24px);line-height:1.3}
  main .spec .productFacts p{margin:5px 0;font-size:16px;line-height:1.55;color:inherit}
  .foot > div:first-child{min-width:0}
  .foot .footerContact{display:grid;grid-template-columns:minmax(0,1fr);gap:19px;margin:14px 0 0;font-style:normal}
  .footerContact .contactGroup{display:grid;grid-template-columns:38px minmax(0,1fr);gap:12px;align-items:start}
  .footerContact .contactCircle{display:grid;place-items:center;border-radius:50%;width:38px;height:38px;border:1px solid #dfded9;background:white;color:var(--orange)}
  .footerContact .contactLines{display:grid;grid-template-columns:minmax(0,1fr);justify-items:start;gap:5px;min-width:0}
  .footerContact small{font:600 11px/16px Inter,Arial,sans-serif;letter-spacing:.1em;color:#656561;text-transform:uppercase}
  .footerContact .contactLine{min-width:0;max-width:100%;overflow-wrap:anywhere}
  .footerContact .contactLine a{display:block;font-size:15px;font-weight:550;line-height:1.55;padding:0;overflow-wrap:anywhere}
  .footerContact a:is(:hover,:focus-visible){color:#af370c;text-decoration:underline;text-underline-offset:4px}
  @media(max-width:760px){.footerContact .contactGroup{grid-template-columns:32px minmax(0,1fr);gap:9px}.footerContact .contactCircle{width:32px;height:32px}.footerContact .contactLine a{font-size:14px;padding:2px 0}}
  </style>`;

  const pageBody = paint(body, "page");
  if (indexable)
    ld = graph({
      canonical,
      origin,
      lang,
      home,
      s,
      options,
      title,
      summary,
      photo,
      path,
      record,
      group,
      t,
      trail,
      items,
      fallbackFact: path.startsWith("/product/") && guide.accessoryProperty(record, pageBody),
    });
  if(ld){
    const org=ld["@graph"].find(n=>n["@type"]==="Organization");
    if(org){
      if(b8.short) org.alternateName=b8.short;
      if(b8.profile) org.description=b8.profile;
      if(b8.tagline) org.slogan=b8.tagline;
      if(!s.logo) org.logo=origin+"/mark.svg?v=801";
    }
  }
  const result = {
    status,
    html: `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">${indexable ? '<meta name="robots" content="max-image-preview:large">' : '<meta name="robots" content="noindex,follow">'}${v.searchCode ? `<meta name="google-site-verification" content="${e(v.searchCode)}">` : ""}<link rel="stylesheet" href="/v3.css"><title>${e(docTitle)}</title><meta name="description" content="${e(summary)}"><meta property="og:image" content="${e(origin + photo)}"><link rel="canonical" href="${e(canonical)}">${hreflang}${shareMeta}<meta property="og:type" content="${shareType}"><meta property="og:site_name" content="Dinbye"><meta name="twitter:card" content="summary_large_image"><meta property="og:title" content="${e(docTitle)}"><meta property="og:description" content="${e(summary)}"><meta property="og:url" content="${e(canonical)}"><link rel="icon" href="${e(b8.icon || "/mark.svg?v=801")}"><meta property="og:site_name" content="${e(b8.name)}"><link rel="stylesheet" href="/site.css?v=642-footer2">${style}<link rel="stylesheet" href="/modules.css"><link rel="stylesheet" href="/launch.css"><style>${themeCSS(skin)}</style>${brandStyle(b8)}<script src="/site.js?v=642" defer></script>${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replaceAll("<", "\\u003c")}</script>` : ""}</head><body>${v.announcement ? `<div class="announce">${e(v.announcement)}</div>` : ""}${paint(nav,"head")}<main>${pageBody}</main>${paint(footer(extra3.footer),"foot")}${s.whatsapp ? `<a class="wa" href="https://wa.me/${e(s.whatsapp)}" rel="noreferrer" target="_blank">WhatsApp ↗</a>` : ""}${misc}</body></html>`,
  };
  if (Object.keys(options.seoPages).length)
    result.html = result.html.replace(
      /(<a href=")(\/[a-z0-9/-]+)(?=[?#"])/g,
      (_, start, key) => start + actual(key, options),
    );
  if (options.editFields)
    result.html = result.html.replace(
      /<script\b[^>]*>[\s\S]*?<\/script>/gi,
      "",
    );
  // Keep stable editor keys, URLs and the stored copy while migrating brand references at read time.
  result.html=rename(result.html,b8);
  for(const field of Object.values(options.editFields||{})){
    if(typeof field.value==="string" && !["image","contact"].includes(field.kind))field.value=rename(field.value,b8);
  }
  return result;
}
