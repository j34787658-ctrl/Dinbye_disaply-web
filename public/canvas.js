"use strict";
const studioName=document.querySelector('meta[name="brand-name"]')?.content || "DINBYDIS";
// Server-rendered preview. The sandbox never executes page scripts or submits forms.
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)],
  esc = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
const langs = {
  en: "英语",
  zh: "简体中文",
  de: "德语",
  fr: "法语",
  es: "西班牙语",
};
const names = {
  "/": "网站首页",
  "/products": "产品中心",
  "/contact":"联系我们", "/list":"询价清单", "/compare":"产品对比", "/site-map":"网站地图",
  "/privacy":"隐私政策", "/privacy-settings":"隐私设置", "/cookies":"Cookie 政策", "/policies":"政策和支持", "/saved":"收藏产品",
  "/about": "关于我们",
  "/resources": "文章与指南",
  "/articles": "文章中心",
  "/news": "行业新闻",
  "/solutions": "行业方案",
  "/quote": "询价页面",
  "/downloads": "下载中心",
};
const icons = {
  back: "M19 12H5m6-6-6 6 6 6",
  desktop: "M3 4h18v13H3zM8 21h8m-4-4v4",
  tablet: "M5 3h14v18H5zM11 18h2",
  phone: "M6 2h12v20H6zM11 19h2",
  undo: "M8 4 3 9l5 5M4 9h10a6 6 0 0 1 0 12h-4",
  redo: "M16 4l5 5-5 5m4-5H10a6 6 0 0 0 0 12h4",
  eye: "M2 12q10-16 20 0-10 16-20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  up: "M6 15l6-6 6 6",
  down: "M6 9l6 6 6-6",
  plus: "M12 5v14M5 12h14",
  copy: "M8 8h12v12H8zM4 16V4h12",
  bin: "M3 6h18M6 6l1 15h10l1-15M10 10v7m4-7v7M9 6V3h6v3",
  pen: "M4 20l1-5L17 3l4 4L9 19zM15 5l4 4",
  upload: "M5 15v5h14v-5M12 16V3m-5 5 5-5 5 5",
  image: "M3 4h18v16H3zM3 16l6-6 5 5 3-3 4 4M16 8h.1",
  out: "M7 17 18 6M8 6h10v10",
  close: "M5 5l14 14M5 19 19 5",
};
const icon = (k) =>
  `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`;
const tool = (id, title, k) =>
  `<button id="${id}" title="${title}" aria-label="${title}">${icon(k)}</button>`;
const options = (obj, v) =>
  Object.entries(obj)
    .map(
      ([k, x]) =>
        `<option value="${esc(k)}" ${String(v) === k ? "selected" : ""}>${esc(x)}</option>`,
    )
    .join("");
const modal = $("#modal");
let state,
  design,
  fields = {},
  page = "/",
  lang = "en",
  current,
  mode = "edit",
  device = "desktop",
  selected = "",
  live = "/",
  lastToast,
  saved = "",
  published = "",
  undo = [],
  redo = [],
  batch = "",
  stamp = 0,
  seq = 0,
  dirty = false,
  dragId,
  busy = false,
  uploading = false;
const pack = () => JSON.stringify(design);
const deck = () => design.visual.slides;
const slide = (id) => deck().find((x) => x.id === id);
const prefix = () => (lang === "en" ? "" : "/" + lang);
const frame = () => $("#view"),
  doc = () => frame()?.contentDocument;
const url = () => prefix() + page;
const pageTitle = (key) => names[key] || state.labels?.[key] || key;
function notify(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(lastToast);
  lastToast = setTimeout(() => (t.hidden = true), 4400);
}
async function request(body) {
  const res = await fetch(
    "/api/visual",
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : { cache: "no-store" },
  );
  const result = await res.json();
  if (!res.ok)
    throw Error(
      res.status === 401
        ? "登录已过期，请在新标签页登录后台后重试"
        : result.error || "加载失败",
    );
  return result;
}
function status() {
  const data = pack();
  dirty = data !== saved;
  $("#indicator").textContent = dirty
    ? "尚未保存"
    : data === published
      ? "已发布"
      : "草稿已保存";
  $("#indicator").classList.toggle("dirty", dirty);
  $("#undo").disabled = busy || !undo.length;
  $("#redo").disabled = busy || !redo.length;
  $("#publish").disabled = busy || uploading || data === published;
  $("#draft").disabled = busy || uploading || !dirty;
  $("#resume").hidden = !state.saved;
}
function change(fn, key = "") {
  if (busy) return;
  const old = pack();
  fn();
  if (pack() === old) return;
  if (!key || batch !== key || Date.now() - stamp > 1050) {
    undo.push({ old, current });
    if (undo.length > 48) undo.shift();
  }
  batch = key;
  stamp = Date.now();
  redo = [];
  status();
}
function travel(from, to) {
  if (!from.length || busy || uploading || !$("#wait").hidden) return;
  const old = from.pop();
  to.push({ old: pack(), current });
  design = JSON.parse(old.old);
  current = slide(old.current)?.id || deck()[0]?.id;
  selected = "";
  batch = "";
  status();
  refresh();
}
function safely(fn) {
  return async (ev) => {
    try {
      await fn(ev);
    } catch (err) {
      notify(err.message);
    }
  };
}
function setPage(path) {
  const parsed = path.match(/^\/(zh|de|fr|es)(\/.*)?$/);
  lang = parsed?.[1] || "en";
  page = parsed ? parsed[2] || "/" : path;
  if (!state.pages.includes(page)) {
    page = "/";
    notify("此页面由原后台管理，已为您打开首页");
  }
}

const looks7 = {
  classic: ["经典白", "轻盈留白 · 延续原站版式", "#ebece9","#242723","#f05824"],
  studio: ["深蓝展厅", "深蓝主视觉 · 圆角按钮", "#102136","#fff","#5a9ef6"],
  catalog: ["产品目录", "紧凑首屏 · 多列产品卡", "#edf1f5","#173758","#5578a5"],
  journal: ["品牌画册", "暖色纸感 · 衬线大标题", "#eee7da","#443829","#ac6b45"],
};
function themePicker7(){
  const themes=design.visual.themes||{};
  const global=themes.site||"classic", local=themes[page];
  let look=local||global;
  modal.innerHTML=`<style>
  dialog:has(#themes7){width:min(660px,93vw)}
  #themes7{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:18px 0}
  #themes7 button{display:grid;text-align:left;padding:10px;gap:5px;border:1px solid #d8e0e9;border-radius:12px;white-space:normal;justify-content:stretch;height:auto}
  #themes7 button[aria-pressed=true]{border-color:#3066da;box-shadow:0 0 0 1px #3066da;background:#f2f6ff}
  #themes7 small{color:#5a6881;font-size:12px}
  #themes7 i{display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:10px;overflow:hidden;padding:10px 16px;height:82px;border-radius:6px}
  #themes7 b{font:700 18px/1 Arial;letter-spacing:-1px}
  #themes7 b:after{content:"";display:block;width:45%;height:5px;background:var(--accent7);margin-top:8px;border-radius:6px}
  #themes7 em{background:linear-gradient(150deg,#d2e7ea 20%,var(--accent7) 58%,#273757);height:52px;border:3px solid #161e2a;border-radius:3px}
  #themes7 [data-look=journal] b{font:italic 22px Georgia}
  #themes7 [data-look=catalog] em{height:34px;box-shadow:0 8px 0 -5px #173758}
  #themes7 [data-look=studio] em{transform:perspective(170px) rotateY(-24deg)}
  @media(max-width:520px){#themes7 i{padding:6px;height:60px}#themes7 em{height:36px}#themes7 b{font-size:14px}}
  </style><div class="row spread"><h2>更换模板</h2><button id="cancel7">关闭</button></div>
  <p>保留图片、文字与模块顺序。所有语言共用模板，发布前可撤销。</p>
  <label>应用范围<select id="scope7"><option value="page">当前页面 · ${esc(pageTitle(page))}</option><option value="site">全站默认模板</option><option value="inherit">本页跟随全站 · ${looks7[global][0]}</option></select></label>
  <div id="themes7">${Object.entries(looks7).map(([key,[name,desc,bg,ink,accent]])=>`<button data-look="${key}"><i aria-hidden="true" style="background:${bg};color:${ink};--accent7:${accent}"><b>${esc(studioName)}</b><em></em></i><strong>${name}</strong><small>${desc}</small></button>`).join("")}</div>
  <div id="overrides7" hidden><label class="check"><input type="checkbox" id="uniform7">同时替换已单独设置的 ${Object.keys(themes).filter(k=>k!=="site").length} 个页面</label></div>
  <p id="hint7"></p><div class="row"><button class="primary" id="apply7">应用到预览</button></div>`;
  const display=()=>{
    const mode=$("#scope7").value;
    $("#overrides7").hidden=mode!=="site";
    $("#hint7").textContent=mode==="site" && local && !$("#uniform7").checked ? "本页有独立模板，将保留原样。勾选上方选项可统一全站。" : "当前全站默认 · "+looks7[global][0]+"　/　本页 · "+looks7[local||global][0];
    all("[data-look]").forEach(el=>{
      el.disabled=mode==="inherit";
      el.setAttribute("aria-pressed",String(look===el.dataset.look));
    });
  };
  $("#scope7").onchange=ev=>{look=ev.target.value==="page"?(local||global):global;display()};
  $("#uniform7").onchange=display;
  all("[data-look]").forEach(el=>el.onclick=()=>{look=el.dataset.look;display()});
  $("#cancel7").onclick=()=>modal.close();
  $("#apply7").onclick=()=>{
    const mode=$("#scope7").value;
    change(()=>{
      const next={...themes};
      if(mode==="inherit") delete next[page];
      else if(mode==="site"){
        if($("#uniform7").checked)for(const k of Object.keys(next))delete next[k];
        next.site=look;
      }else next[page]=look;
      design.visual.themes=next;
    });
    modal.close();selected="";layoutFocus="";refresh(true,"layout");
  };
  display();modal.showModal();
}


function shop() {
  const n = state.pages
    .map((p) => `<option value="${esc(p)}">${esc(pageTitle(p))}</option>`)
    .join("");
  $("#app").innerHTML =
    `<header><div class="brandArea"><a class="square" href="${root63}" title="返回后台">${icon("back")}</a><img src="${esc(document.querySelector('link[rel=icon]').getAttribute('href'))}" width="29" alt=""><strong>${esc(studioName)}</strong><span id="indicator"></span></div>
 <div class="picker"><select id="page" aria-label="编辑页面">${n}</select><select id="lang" aria-label="编辑语言">${options(langs, lang)}</select></div>
 <div class="commands">${tool("undo", "撤销 Ctrl+Z", "undo")}${tool("redo", "重做 Ctrl+Y", "redo")}<button id="resume" hidden>草稿</button><button id="preview">${icon("eye")}预览</button><button id="draft" class="border">保存草稿</button><button id="publish" class="primary">发布修改</button></div></header>
 <div class="work"><main><div class="strip"><div class="row" style="min-width:0"><button id="templates7" class="border" style="flex-shrink:0">更换模板</button><span id="path"></span></div><div class="devices">${tool("desktop", "桌面", "desktop")}${tool("tablet", "平板", "tablet")}${tool("phone", "手机", "phone")}</div><a target="_blank" rel="noopener" id="online">查看线上页面 ${icon("out")}</a></div>
 <div id="stage"><div id="window"><iframe id="view" title="可视化网页" sandbox="allow-same-origin"></iframe></div><div id="wait" hidden>生成预览…</div></div>
 <div class="hint">${icon("pen")}<span id="hint">点击标题直接输入，点击图片或按钮查看设置。所有页面共用一次发布。</span></div></main>
 <aside><div class="tabs"><button id="layout">页面布局</button><button id="properties">内容设置</button><button id="slides">首页轮播 <span id="count"></span></button></div><div id="inspector"></div></aside></div>
 <input type="file" hidden id="file" accept="image/png,image/webp,image/jpeg"><datalist id="targets">${state.pages.map((p) => `<option value="${esc(p)}">${esc(pageTitle(p))}</option>`).join("")}</datalist>`;
  $("#templates7").onclick = themePicker7;
  $("#page").value = page;
  $("#page").onchange = (e) => {
    page = e.target.value;
    selected = "";
    refresh(true);
  };
  $("#lang").onchange = (e) => {
    lang = e.target.value;
    selected = "";
    refresh();
  };
  $("#undo").onclick = () => travel(undo, redo);
  $("#redo").onclick = () => travel(redo, undo);
  $("#resume").onclick = offerResume;
  $("#draft").onclick = () => store("draft");
  $("#publish").onclick = () =>
    ask(
      "发布到正式站？",
      "将同时发布当前草稿中所有页面和语言的修改。发布前的站点内容会自动保存到后台快照。",
      "确认发布",
      () => store("publish"),
    );
  $("#layout").onclick = () => {
    selected = "";
    highlight("");
    inspector("layout");
  };
  $("#slides").onclick = () => {
    if (page !== "/") {
      page = "/";
      $("#page").value = page;
      selected = "";
      refresh(true);
    } else inspector("deck");
  };
  $("#properties").onclick = () => inspector("field");
  $("#preview").onclick = () => {
    mode = mode === "edit" ? "preview" : "edit";
    $("#preview").innerHTML =
      mode === "edit" ? icon("eye") + "预览" : icon("pen") + "继续编辑";
    $(".work").classList.toggle("preview", mode === "preview");
    $("#hint").textContent =
      mode === "preview"
        ? "未发布预览 · 支持切换页面和轮播，表单及外部链接已暂停。"
        : "点击标题直接输入，点击图片或按钮查看设置。所有页面共用一次发布。";
    refresh();
    resize();
  };
  for (const k of ["desktop", "tablet", "phone"])
    $("#" + k).onclick = () => {
      device = k;
      resize();
    };
  new ResizeObserver(resize).observe($("#stage"));
  resize();
  status();
}
function resize() {
  const host = $("#stage"),
    box = $("#window");
  if (!host) return;
  const space = Math.max(245, host.clientWidth - 32),
    h = host.clientHeight - 28;
  const w =
    device === "desktop"
      ? Math.max(space, 1240)
      : device === "tablet"
        ? 820
        : 390;
  const ratio = Math.min(1, space / w);
  box.style.width = w * ratio + "px";
  box.style.height = h + "px";
  Object.assign(frame().style, {
    width: w + "px",
    height: h / ratio + "px",
    transform: "scale(" + ratio + ")",
  });
  for (const k of ["desktop", "tablet", "phone"])
    $("#" + k).classList.toggle("on", device === k);
}
function ask(title, message, label, fn) {
  modal.innerHTML = `<form method="dialog"><h2>${esc(title)}</h2><p>${esc(message)}</p><div class="row"><button>取消</button><button id="ok" class="primary">${esc(label)}</button></div></form>`;
  $("#ok").onclick = (ev) => {
    ev.preventDefault();
    modal.close();
    fn();
  };
  modal.showModal();
}
function offerResume() {
  const item = state.saved;
  if (!item) return;
  modal.innerHTML = `<h2>我的草稿</h2><p>保存于 ${esc(new Date(item.time).toLocaleString())}</p><p>${item.stale ? "正式站已变化。请下载草稿留档，避免旧内容覆盖新版本。" : "载入后可继续编辑。当前未保存的更改可以通过撤销找回。"}</p><div class="row"><button id="keep">关闭</button><button id="drop">删除草稿</button><button id="recover" class="primary">${item.stale ? "下载留档" : "载入草稿"}</button></div>`;
  $("#keep").onclick = () => modal.close();
  $("#drop").onclick = () => {
    modal.close();
    ask(
      "删除保存的草稿？",
      "不影响线上内容。",
      "删除",
      safely(async () => {
        await request({ action: "discard", version: state.rev });
        state.saved = null;
        saved = published;
        status();
      }),
    );
  };
  $("#recover").onclick = () => {
    modal.close();
    if (item.stale) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([JSON.stringify(item.draft, null, 2)], {
          type: "application/json",
        }),
      );
      a.download = studioName+"-draft.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      return;
    }
    change(
      () => (
        (design = structuredClone(item.draft)),
        (design.visual.layouts ??= { "/": structuredClone(state.homeBlocks) })
      ),
    );
    saved = pack();
    current = deck()[0]?.id;
    selected = "";
    status();
    refresh();
  };
  modal.showModal();
}
async function store(action) {
  if (busy || uploading || !$("#wait").hidden) return;
  busy = true;
  status();
  $(".work").inert = true;
  try {
    const result = await request({ action, design, version: state.rev });
    if (action === "publish") {
      saved = published = pack();
      dirty = false;
      state.saved = null;
      notify("发布成功，正在同步…");
      const data = await request();
      state = data;
      design = data.design;
      saved = published = pack();
      undo = [];
      redo = [];
      selected = "";
      refresh();
      notify("已发布，可打开线上页面查看");
    } else {
      saved = pack();
      state.saved = { time: result.saved, draft: structuredClone(design) };
      notify("草稿已保存，访客看不到这些修改");
    }
  } catch (err) {
    notify(err.message);
  } finally {
    busy = false;
    $(".work").inert = !$("#wait").hidden;
    status();
  }
}
const keyParts = (k) => k.split(":");
function value(key) {
  const [type, id, attr] = keyParts(key);
  if (type === "slide") {
    const s = slide(id);
    if (["image", "mobile", "blank", "focus", "hidden", "tone"].includes(attr))
      return s[attr];
    return s.words[lang][attr];
  }
  if (["images", "text", "urls"].includes(type))
    return (
      design.visual[type][key.slice(type.length + 1)] ??
      fields[key]?.value ??
      ""
    );
  return design.changes[key] ?? fields[key]?.value ?? "";
}
function write(key, v) {
  const [type, id, attr] = keyParts(key);
  if (type === "slide") {
    const s = slide(id);
    if (["image", "mobile", "blank", "focus", "hidden", "tone"].includes(attr))
      s[attr] = v;
    else s.words[lang][attr] = v;
  } else if (["images", "text", "urls"].includes(type))
    design.visual[type][key.slice(type.length + 1)] = v;
  else design.changes[key] = v;
}
function highlight(key) {
  const d = doc();
  if (!d) return;
  for (const n of d.querySelectorAll("[data-v]"))
    n.classList.toggle("picked", n.dataset.v === key);
}
function input(key, v, origin) {
  change(() => write(key, v), key);
  const control = all("[data-field]").find((n) => n.dataset.field === key);
  if (control && control !== origin) control.value = v;
  const attr = key.split(":").at(-1);
  if (
    ["url", "blank", "tone", "mobile", "focus"].includes(attr) ||
    key.startsWith("urls:")
  )
    return;
  for (const el of doc().querySelectorAll("[data-v]")) {
    if (el.dataset.v !== key || el === origin) continue;
    const field = fields[key];
    if (["rich", "paragraph"].includes(field?.kind)) {
      el.textContent = v;
      el.style.whiteSpace = "pre-line";
      continue;
    }
    if (el.tagName === "A") {
      const svg = el.querySelector("svg");
      el.textContent = v;
      if (svg) el.append(svg);
    } else el.textContent = v;
  }
}
function gotoSlide(id, open = true) {
  if (!slide(id)) return;
  current = id;
  const list = deck().filter((x) => mode === "edit" || !x.hidden);
  const d = doc();
  for (const el of d.querySelectorAll(".slide"))
    el.hidden = el.dataset.slide !== id;
  const number = d.querySelector("#number");
  if (number)
    number.textContent = String(
      list.findIndex((s) => s.id === id) + 1,
    ).padStart(2, "0");
  const line = d.querySelector(".line i");
  if (line)
    line.style.transform =
      "translateX(" + 100 * list.findIndex((s) => s.id === id) + "%)";
  if (open) {
    selected = "slide:" + id + ":title";
    highlight(selected);
    inspector("field");
  }
}
function spin(n) {
  const slides = deck().filter((s) => mode === "edit" || !s.hidden);
  if (!slides.length) return;
  const idx = slides.findIndex((s) => s.id === current);
  gotoSlide(
    slides[(idx + n + slides.length) % slides.length].id,
    mode === "edit",
  );
}
const previewCSS = `
 [data-v]{cursor:pointer;outline-offset:3px;transition:outline-color .1s}
 [data-v]:hover,[data-v].picked{outline:2px solid #1764e8!important;background-color:#1671ee0a}
 [data-v][contenteditable]{cursor:text;white-space:pre-line}
 .vHeroArt[data-v]{outline-offset:-4px}
 .heroInner,.copy{pointer-events:none!important}.heroInner .copy>*{pointer-events:auto!important}
 .copy [data-v]:empty:after,.banner:empty:after,[data-v].rich:empty:after{content:"＋ 点击编辑";color:#65748a;font-size:15px;opacity:.8}
 .copy [data-v]:empty{display:block;min-height:20px}
 [data-v][contenteditable]:focus{outline:2px solid #1764e8!important;background:#1764e80c}
 .control .pauseHero{display:none}
 .insertArea{display:flex;align-items:center;justify-content:center;gap:9px;position:relative;margin:8px auto;width:96%;z-index:2;flex-wrap:wrap}
 .insertArea:before,.insertArea:after{content:"";flex:1;border-top:1px dashed #95b7eb}
 .insertArea button,.manageNetworks{font:600 13px/1.5 "Microsoft YaHei",sans-serif;display:inline-flex;align-items:center;justify-content:center;color:#2058bd;background:#f4f8ff;border:1px solid #a8c1ef;border-radius:9px;padding:7px 13px;cursor:pointer;min-height:34px}
 .manageNetworks{width:fit-content;margin-top:6px}
 .insertArea button:hover,.manageNetworks:hover{background:#215ccf;color:white}
 .insertArea .dropSection{color:#99452c;background:white;border-color:#dfc5bc}
 .insertArea .dropSection:hover{background:#a13e25;color:white}
`;
function bindCanvas() {
  const d = doc(),
    isEdit = mode === "edit";
  if (isEdit) {
    const style = d.createElement("style");
    style.textContent = previewCSS;
    d.head.append(style);
    installTools(d);
    for (const el of d.querySelectorAll("[data-v]")) {
      const k = el.dataset.v,
        meta = fields[k];
      if (!meta) continue;
      el.title = "编辑 · " + meta.label;
      if (
        meta.kind === "text" ||
        (meta.kind === "slide" &&
          ["title", "tag", "desc"].includes(k.split(":").at(-1)))
      ) {
        el.setAttribute("contenteditable", "plaintext-only");
        el.spellcheck = false;
        el.oninput = () => input(k, el.innerText.replace(/\n$/, ""), el);
        el.onkeydown = (ev) => {
          if (
            ev.key === "Enter" &&
            !k.endsWith(":title") &&
            !k.endsWith(":desc")
          ) {
            ev.preventDefault();
            el.blur();
          }
        };
      }
    }
  }
  d.addEventListener("submit", (ev) => ev.preventDefault(), true);
  d.addEventListener(
    "click",
    (ev) => {
      const target = ev.target,
        hit = target.closest("[data-v]"),
        link = target.closest("a");
      if (link || target.closest("button,input,select,form"))
        ev.preventDefault();
      if (isEdit && target.closest("footer .socialLinks")) {
        socialDialog();
        return;
      }
      if (target.closest(".prev,.next")) {
        spin(target.closest(".next") ? 1 : -1);
        return;
      }
      if (target.closest("#menu")) {
        d.querySelector("header nav").classList.toggle("open");
        return;
      }
      if (hit && isEdit) {
        ev.preventDefault();
        selected = hit.dataset.v;
        if (selected.startsWith("slide:")) current = keyParts(selected)[1];
        highlight(selected);
        inspector("field");
        if (selected.endsWith(":btn"))
          all("[data-field]")
            .find((n) => n.dataset.field === selected)
            ?.focus();
        else if (hit.hasAttribute("contenteditable")) {
          hit.focus();
        } else if (!["image", "slide"].includes(fields[selected]?.kind))
          $("[data-field]")?.focus();
        return;
      }
      if (link) {
        const dest = new URL(link.getAttribute("href"), location.origin);
        if (dest.origin !== location.origin) {
          notify("预览中不打开外部网址，请在发布后测试");
          return;
        }
        const route = state.aliases?.[dest.pathname] || dest.pathname;
        const slug = route.replace(/^\/(zh|fr|de|es)(?=\/)/, "");
        if (state.pages.includes(slug)) {
          setPage(route);
          $("#lang").value = lang;
          $("#page").value = page;
          selected = "";
          refresh(true);
        } else notify("此页面请在原后台菜单中管理");
      }
    },
    true,
  );
  d.addEventListener("keydown", keys);
}
async function refresh(top = false, panel) {
  const token = ++seq,
    scroll = top ? 0 : frame().contentWindow?.scrollY || 0;
  const wait = $("#wait");
  wait.hidden = false;
  $(".work").inert = true;
  $(".commands").inert = true;
  try {
    const result = await request({
      version: state.rev,
      action: "preview",
      readonly: mode === "preview",
      path: url(),
      design,
    });
    if (seq !== token) return;
    live = result.live;
    fields = result.fields;
    $("#online").href = live;
    $("#path").textContent = location.host + live;
    const list = deck().filter((x) => mode === "edit" || !x.hidden);
    if (!list.some((x) => x.id === current)) current = list[0]?.id;
    if (selected && !fields[selected])
      selected =
        selected.endsWith(":mobile") &&
        slide(current) &&
        page === "/" &&
        mode === "edit"
          ? "slide:" + current + ":image"
          : "";
    frame().onload = () => {
      if (seq !== token) return;
      bindCanvas();
      if (current) gotoSlide(current, false);
      highlight(selected);
      frame().contentWindow.scrollTo(0, scroll);
      if (focusFooter) {
        doc().querySelector("footer")?.scrollIntoView({ block: "end" });
        focusFooter = false;
      }
      if (panel === "layout" && layoutFocus) locateBlock(layoutFocus);
      wait.hidden = true;
      $(".work").inert = busy;
      $(".commands").inert = false;
    };
    frame().srcdoc = result.html;
    inspector(
      panel ||
        (!selected && $("#layout")?.classList.contains("on")
          ? "layout"
          : !selected && page === "/"
            ? "deck"
            : "field"),
    );
  } catch (err) {
    if (seq === token) {
      wait.hidden = true;
      $(".work").inert = busy;
      $(".commands").inert = false;
      notify(err.message);
      if (mode === "preview") {
        mode = "edit";
        $("#preview").innerHTML = icon("eye") + "预览";
        $(".work").classList.remove("preview");
        resize();
      }
      if (live) {
        setPage(state.aliases?.[live] || live);
        $("#page").value = page;
        $("#lang").value = lang;
      }
    }
  }
}

function field(key, label, n = 1, max = 150, opt = "") {
  const v = esc(value(key)),
    attrs = `data-field="${esc(key)}" maxlength="${max}" ${opt}`;
  return `<label>${esc(label)}${n === 1 ? `<input ${attrs} value="${v}">` : `<textarea ${attrs} rows="${n}">${v}</textarea>`}</label>`;
}
function mediaBox(key, title, optional = false) {
  const src = value(key);
  return `<div class="art"><span>${title}</span>${src ? `<img alt="${title}" src="${esc(src)}">` : ""}<div class="row"><button class="border" data-upload="${esc(key)}">${icon("upload")}上传图片</button><button class="border" data-library="${esc(key)}">素材库</button>${optional && src ? `<button data-reset="${esc(key)}" title="恢复默认" aria-label="恢复默认">${icon("close")}</button>` : ""}</div></div>`;
}
function deckPanel() {
  const list = deck();
  return `<div class="row spread"><h2>首页轮播</h2><button id="add" class="accent">${icon("plus")}添加一张</button></div>
 <p>点击卡片更换图文和按钮。拖动卡片或用箭头调整顺序，各语言共用排列和图片。</p>
 ${(design.visual.layouts?.["/"] || state.homeBlocks).some((b) => b.id === "hero" && !b.hidden) ? "" : '<p class="warn">轮播模块已关闭，请先在「页面布局」中添加或显示首页轮播。</p>'}
 <div class="cards">${
   list
     .map(
       (
         s,
         i,
       ) => `<div draggable="true" data-id="${s.id}" class="card ${current === s.id ? "active" : ""}"><button class="slideOpen" data-open="${s.id}">${s.image ? `<img src="${esc(s.image)}" alt="">` : `<span class="scene s${s.scene}"></span>`}<span><small>${String(i + 1).padStart(2, "0")}  ·  ${s.hidden ? "已隐藏" : s.id === "lead" ? "原始主图" : "展示中"}</small><b>${esc(s.words[lang].title)}</b></span></button>
 <div class="tools">${[
   ["up", "上移"],
   ["down", "下移"],
   ["copy", "复制"],
   ["eye", s.hidden ? "显示" : "隐藏"],
   ["bin", "删除"],
 ]
   .map(
     ([k, t]) =>
       `<button data-act="${k}" title="${t}" aria-label="${t}" ${(k === "up" && !i) || (k === "down" && i === list.length - 1) ? "disabled" : ""}>${icon(k)}</button>`,
   )
   .join("")}</div></div>`,
     )
     .join("") || "<p>当前没有轮播图，点击「添加一张」重新开始。</p>"
 }</div>
 <label>自动播放<select id="interval">${options({ 0: "关闭 · 手动切换", 3: "每 3 秒", 5: "每 5 秒", 7: "每 7 秒", 10: "每 10 秒" }, design.visual.seconds)}</select></label>
 <p>只展示一张时会自动隐藏切换按钮。所有图片都隐藏或移除时，线上首页会收起轮播区。</p>
 <div class="note"><b>编辑其他区域</b><p>在左侧滚动页面，点击蓝色轮廓内的图文。产品和文章会同步更新到详情页。</p></div>`;
}
function slidePanel(s) {
  const key = "slide:" + s.id + ":";
  const limit =
    s.id === "lead" ? (["en", "zh"].includes(lang) ? 350 : 4000) : 0;
  return `<div class="row spread"><button id="backDeck">${icon("back")}轮播列表</button><small>${deck().indexOf(s) + 1} / ${deck().length}</small></div>
 <h2>${s.hidden ? "已隐藏 · " : ""}编辑轮播</h2>
 <p>文字与链接仅修改当前语言（${langs[lang]}）。图片和显示设置对全部语言生效。</p>
 ${field(key + "tag", "眉题", 1, 100)}${field(key + "title", "主标题", 2, limit || 180)}${field(key + "desc", "副标题", 3, limit || 500)}
 <div class="group">${field(key + "btn", "按钮文字 · 留空隐藏", 1, 100)}${field(key + "url", "跳转链接", 1, 900, 'list="targets" placeholder="/products 或 https://…"')}
 <p>站内路径按填写内容跳转，例如 /zh/products。外部网址请以 https:// 开头。</p>
 <label class="check"><input id="blank" type="checkbox" ${s.blank ? "checked" : ""}>在新标签页打开</label>
 <button class="border" id="syncButton">将当前按钮和链接复制到其他语言</button></div>
 ${mediaBox(key + "image", "桌面图片 · 建议 1920 × 725", s.scene !== null)}
 ${mediaBox(key + "mobile", "手机图片 · 可选，建议 16:9", true)}
 ${field(key + "alt", "图片说明（ALT）", 2, 220)}
 <label>文字背景<select id="tone">${options({ plain: "原图 · 深色字", light: "浅色渐变 · 深色字", dark: "深色渐变 · 白色字" }, s.tone)}</select></label>
 <label>桌面图焦点 · 左右移动<input id="focus" type="range" min="0" max="100" value="${s.focus}"></label>
 <button class="danger" id="remove">${icon("bin")}删除这一张</button>`;
}
function normalPanel() {
  const x = fields[selected];
  if (!x)
    return `<h2>点选页面内容</h2><p>点击预览里的文字或图片，也可搜索下方列表。导航层级、产品参数和政策正文请在后台对应栏目维护。</p><input id="search7" type="search" placeholder="搜索文字、链接或图片名称" aria-label="搜索内容"><div class="list">${Object.entries(
      fields,
    )
      .filter(([k]) => !k.startsWith("slide:"))
      .map(
        ([k, f]) =>
          `<button data-find="${esc(k)}">${icon(f.kind === "image" ? "image" : "pen")}<span>${esc(f.label)}<small>${esc(String(f.value).slice(0, 44))}</small></span></button>`,
      )
      .join("")}</div>`;
  const image = x.kind === "image",
    rich = ["paragraph", "rich"].includes(x.kind),
    button = x.kind === "button";
  const jump = /^(products|posts):/.test(selected)
    ? prefix() +
      (selected.startsWith("products:")
        ? "/product/"
        : state.pages.includes("/news/" + keyParts(selected)[1])
          ? "/news/"
          : "/resources/") +
      keyParts(selected)[1]
    : "";
  const native =
    selected.startsWith("settings:") ||
    selected.startsWith("options:") ||
    !!jump;
  const hrefKey = selected.replace(/^text:/, "urls:");
  return `<button id="allFields">${icon("back")}所有可编辑项</button><h2>${esc(x.label)}</h2>
 <p>${image ? "图片对所有语言生效。" : native ? "将同步到原后台对应字段。" : "当前编辑语言为" + langs[lang] + "。"}</p>
 ${image ? mediaBox(selected, x.label, selected.startsWith("images:") || selected === "settings:main:logo") : field(selected, "文字内容", rich ? 14 : 3, rich ? (selected.startsWith("standalone:") ? 12000 : jump ? 16000 : 4000) : selected.startsWith("text:") ? 4000 : 150)}
 ${button ? `<label>跳转链接<input data-field="${esc(hrefKey)}" value="${esc(design.visual.urls[hrefKey.slice(5)] || x.url)}" list="targets" maxlength="900"></label><p>支持站内路径及 HTTPS 网址。</p>` : ""}
 ${x.kind === "rich" ? "<p>支持 ## 小标题、**加粗**、- 列表和 [链接文字](https://example.com)。预览时应用排版。</p>" : ""}
 ${jump ? `<button id="detail" data-path="${esc(jump)}" class="border">编辑详情页 ${icon("out")}</button>` : ""}
 ${selected.startsWith("text:") ? '<button class="border" id="resetText">恢复系统默认文案与链接</button>' : ""}`;
}
function move(id, index) {
  const a = deck(),
    from = a.findIndex((x) => x.id === id);
  if (from < 0 || index < 0 || index >= a.length || index === from) return;
  change(() => a.splice(index, 0, ...a.splice(from, 1)));
  current = id;
  selected = "";
  refresh(false, "deck");
}
function addSlide(source) {
  if (deck().length >= 40) return notify("最多 40 张轮播图");
  const s = source
    ? structuredClone(source)
    : {
        image: "/img/hero.webp",
        mobile: "",
        scene: null,
        tone: "light",
        focus: 42,
        blank: false,
        hidden: false,
        words: {},
      };
  s.id = crypto.randomUUID();
  if (!source)
    for (const [i, code] of Object.keys(langs).entries())
      s.words[code] = {
        tag: studioName,
        title: [
          "Interactive Displays",
          "交互平板",
          "Interaktive Displays",
          "Écrans interactifs",
          "Pantallas interactivas",
        ][i],
        desc: "",
        btn: ["Get a Quote", "获取报价", "Angebot", "Devis", "Cotizar"][i],
        url: (code === "en" ? "" : "/" + code) + "/quote",
        alt: "",
      };
  change(() =>
    deck().splice(source ? deck().indexOf(source) + 1 : deck().length, 0, s),
  );
  current = s.id;
  selected = "slide:" + current + ":title";
  refresh(true, "field");
}
function removeSlide(id) {
  ask(
    "删除这张轮播？",
    "所有语言将一起移除。发布前可撤销，素材文件会保留。",
    "确认删除",
    () => {
      const idx = deck().findIndex((s) => s.id === id);
      if (idx < 0) return;
      change(() => deck().splice(idx, 1));
      current = deck()[Math.min(idx, deck().length - 1)]?.id;
      selected = "";
      refresh(false, "deck");
    },
  );
}
function applyImage(key, src) {
  change(() => write(key, src));
  selected = key;
  refresh(false, "field");
}
function library(key) {
  const choices = state.media.filter(
    (m, i, a) => m.url && a.findIndex((n) => n.url === m.url) === i,
  );
  modal.innerHTML = `<div class="row spread"><h2>选择素材</h2><button id="exit">${icon("close")}</button></div><input id="filter" placeholder="搜索素材和产品名称"><div id="mediaGrid">${choices.map((m, i) => `<button data-m="${i}"><img loading="lazy" alt="" src="${esc(m.url)}"><span>${esc(m.alt || m.url)}</span></button>`).join("")}</div>`;
  $("#exit").onclick = () => modal.close();
  $("#filter").oninput = (ev) =>
    all("[data-m]").forEach(
      (b) =>
        (b.hidden = !b.innerText
          .toLowerCase()
          .includes(ev.target.value.toLowerCase())),
    );
  all("[data-m]").forEach(
    (b) =>
      (b.onclick = () => {
        modal.close();
        applyImage(key, choices[+b.dataset.m].url);
      }),
  );
  modal.showModal();
}
async function upload(key, file) {
  if (!file || uploading || busy) return;
  if (file.size > state.max)
    return notify("文件过大，请压缩到 " + state.max / 1000 + " KB 以内");
  uploading = true;
  status();
  $(".work").inert = true;
  notify("正在上传图片…");
  try {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch("/api/upload", { method: "POST", body: fd }),
      x = await res.json();
    if (!res.ok) throw Error(x.error || "上传失败");
    state.media.unshift({ url: x.image, alt: file.name });
    applyImage(key, x.image);
    notify("图片已上传，发布后更新线上页面");
  } catch (err) {
    notify(err.message);
  } finally {
    uploading = false;
    $(".work").inert = !$("#wait").hidden;
    status();
  }
}
function inspector(which) {
  const isDeck = which === "deck",
    target = selected.startsWith("slide:") && slide(current);
  $("#count").textContent = deck().length;
  $("#layout").classList.toggle("on", which === "layout");
  $("#properties").classList.toggle("on", !isDeck && which !== "layout");
  $("#slides").classList.toggle("on", isDeck);
  const el = $("#inspector");
  if (which === "layout") return layoutPanel(el);
  if (isDeck && page !== "/") return;
  el.innerHTML = isDeck
    ? deckPanel()
    : target
      ? slidePanel(target)
      : normalPanel();
  el.scrollTop = 0;
  const on = (selector, fn, event = "onclick") => {
    const button = $(selector);
    if (button) button[event] = fn;
  };
  on("#search7",ev=>{
    const q=ev.target.value.trim().toLowerCase();
    all("[data-find]").forEach(el=>{const f=fields[el.dataset.find];el.hidden=![f.label,f.value,f.url].join(" ").toLowerCase().includes(q)});
  },"oninput");
  on("#add", () => addSlide());
  on(
    "#interval",
    (ev) => change(() => (design.visual.seconds = Number(ev.target.value))),
    "onchange",
  );
  all("[data-open]").forEach(
    (b) =>
      (b.onclick = () => {
        gotoSlide(b.dataset.open);
        doc().querySelector(".hero")?.scrollIntoView({ block: "start" });
      }),
  );
  all("[data-id]").forEach((card) => {
    const id = card.dataset.id;
    card.ondragstart = (ev) => {
      dragId = id;
      ev.dataTransfer.setData("text/plain", id);
    };
    card.ondragover = (ev) => {
      ev.preventDefault();
      card.classList.add("over");
    };
    card.ondragleave = () => card.classList.remove("over");
    card.ondrop = (ev) => {
      ev.preventDefault();
      card.classList.remove("over");
      move(dragId, deck().indexOf(slide(id)));
    };
    card.querySelectorAll("[data-act]").forEach(
      (b) =>
        (b.onclick = () => {
          const s = slide(id),
            a = b.dataset.act;
          if (a === "bin") return removeSlide(id);
          if (a === "copy") return addSlide(s);
          if (a === "eye") {
            change(() => (s.hidden = !s.hidden));
            return inspector("deck");
          }
          move(id, deck().indexOf(s) + (a === "up" ? -1 : 1));
        }),
    );
  });
  on("#allFields", () => {
    selected = "";
    highlight("");
    inspector("field");
  });
  on("#backDeck", () => inspector("deck"));
  on("#detail", (ev) => {
    setPage(ev.currentTarget.dataset.path);
    $("#page").value = page;
    selected = "";
    refresh(true);
  });
  on("#resetText", () => {
    change(() => {
      const k = selected.slice(5);
      delete design.visual.text[k];
      delete design.visual.urls[k];
    });
    refresh();
  });
  all("[data-find]").forEach(
    (b) =>
      (b.onclick = () => {
        selected = b.dataset.find;
        highlight(selected);
        doc().querySelector(".picked")?.scrollIntoView({ block: "center" });
        inspector("field");
      }),
  );
  all("[data-field]").forEach((i) => {
    i.oninput = () => input(i.dataset.field, i.value, i);
    i.onfocus = () => highlight(i.dataset.field);
  });
  all("[data-upload]").forEach(
    (b) =>
      (b.onclick = () => {
        const f = $("#file");
        f.value = "";
        f.onchange = () => upload(b.dataset.upload, f.files[0]);
        f.click();
      }),
  );
  all("[data-library]").forEach(
    (b) => (b.onclick = () => library(b.dataset.library)),
  );
  all("[data-reset]").forEach(
    (b) => (b.onclick = () => applyImage(b.dataset.reset, "")),
  );
  if (target && !isDeck) {
    on("#remove", () => removeSlide(target.id));
    on(
      "#blank",
      (ev) => change(() => (target.blank = ev.target.checked)),
      "onchange",
    );
    on(
      "#tone",
      (ev) => {
        change(() => (target.tone = ev.target.value));
        doc()
          .querySelector(".slide:not([hidden])")
          ?.setAttribute("class", "slide tone-" + target.tone);
      },
      "onchange",
    );
    on(
      "#focus",
      (ev) => {
        change(() => (target.focus = +ev.target.value), "range");
        doc()
          .querySelector(".slide:not([hidden]) .heroimg")
          ?.style.setProperty("--focus", target.focus + "%");
      },
      "oninput",
    );
    on("#syncButton", () =>
      ask(
        "同步按钮和链接？",
        "其他四种语言将采用当前按钮文字和原样链接。",
        "同步",
        () => {
          change(() => {
            for (const w of Object.values(target.words)) {
              w.btn = target.words[lang].btn;
              w.url = target.words[lang].url;
            }
          });
          notify("已同步到五种语言");
        },
      ),
    );
    const targetField = all("[data-field],[data-upload]").find(
      (n) => n.dataset.field === selected || n.dataset.upload === selected,
    );
    if (targetField)
      targetField.scrollIntoView({
        block: /:(image|mobile|btn)$/.test(selected) ? "center" : "nearest",
      });
  }
}
function keys(ev) {
  if (!(ev.ctrlKey || ev.metaKey) || modal.open) return;
  const k = ev.key.toLowerCase();
  if (!["s", "z", "y"].includes(k)) return;
  ev.preventDefault();
  if (k === "s") {
    if (dirty) store("draft");
    return;
  }
  if (k === "y" || ev.shiftKey) travel(redo, undo);
  else travel(undo, redo);
}
window.addEventListener("beforeunload", (ev) => {
  if (dirty && !window.dinbyeExpired) {
    ev.preventDefault();
    ev.returnValue = "";
  }
});
document.addEventListener("keydown", keys);
(async () => {
  state = await request();
  design = state.design;
  published = saved = pack();
  current = deck()[0]?.id;
  const wanted = new URLSearchParams(location.search).get("page") || "/";
  setPage(state.aliases?.[wanted] || wanted);
  shop();
  await refresh(
    true,
    new URLSearchParams(location.search).get("panel") === "layout"
      ? "layout"
      : undefined,
  );
  if (state.saved) offerResume();
  else if (new URLSearchParams(location.search).get("panel") === "social")
    socialDialog();
})().catch(
  (err) =>
    ($("#app").innerHTML =
      `<div class="loading"><h2>无法打开编辑器</h2><p>${esc(err.message)}</p><a class="primary" href="${root63}">返回后台登录</a></div>`),
);

const coreLabels = {
  hero: "首页轮播",
  categories: "产品分类",
  featured: "精选产品",
  industries: "行业方案",
  articles: "文章中心",
  news: "行业新闻",
  cta: "联系横幅",
  banner: "自定义图文",
};
const newLabels = {
  features: "图文卡片", links: "链接卡片",
  split: "左右图文",
  text: "文本区",
  picture: "通栏大图",
  gallery: "图片画廊",
  catalog: "产品列表",
  stories: "文章列表",
  press: "新闻列表",
  action: "行动横幅",
  faq: "常见问题",
};
const blockLabels = { ...coreLabels, ...newLabels, main: "页面正文" };
let layoutFocus = "";
function locateBlock(id) {
  const section = doc()?.querySelector('[data-block="' + id + '"]');
  if (section) {
    section.scrollIntoView({ block: "center" });
    section.animate(
      [{ outline: "3px solid #4273f5" }, { outline: "3px solid transparent" }],
      { duration: 1300 },
    );
  }
}
function layoutPanel(el) {
  const vis = design.visual,
    rows = vis.layouts[page] || [{ type: "main", id: "main" }];
  const canReplace=/^\/(?:about|contact|solutions|page|company|markets)(?:\/|$)/.test(page);
  const activeLook=vis.themes?.[page]||vis.themes?.site||"classic";
  const selectedRow = rows.find((r) => r.id === layoutFocus);
  const library = [
    ...Object.keys(newLabels),
    ...(page === "/"
      ? Object.keys(coreLabels).filter((id) => !rows.some((r) => r.id === id))
      : []),
  ];
  function apply(fn, next = "") {
    change(() => {
      vis.layouts[page] = rows;
      fn();
    });
    layoutFocus = next;
    selected = "";
    refresh(false, "layout");
  }
  function manage(b) {
    const custom = !!newLabels[b.type],
      n = b.type;
    const pick = (title, k, list, def) =>
      `<label>${title}<select data-prop="${k}">${options(list, b[k] ?? def)}</select></label>`;
    const qty = [
      "catalog",
      "features", "links", "gallery",
      "stories",
      "press",
      "faq",
      "articles",
      "news",
      "featured",
    ].includes(n);
    const similar=[["features","links"],["text","split","action"],["picture","gallery"]].find(x=>x.includes(n));
    return `<div class="adjust"><strong>${blockLabels[n]}设置</strong>
  ${similar?pick("切换模块版式","type",Object.fromEntries(similar.map(k=>[k,newLabels[k]])),n):""}
  ${custom ? pick("底色", "tone", { white: "白色", mist: "雾蓝", sand: "暖米", ink: "深蓝" }, "white") + pick("上下留白", "space", { small: "紧凑", regular: "标准", large: "宽松" }, "regular") : ""}
  ${n === "split" ? pick("图片位置", "side", { left: "靠左", right: "靠右" }, "left") : ["action", "text"].includes(n) ? pick("对齐", "side", { left: "左对齐", center: "居中", right: "右对齐" }, "left") : ""}
  ${n === "catalog" ? pick("产品分类", "group", { "": "全部分类", ...Object.fromEntries(Object.entries(state.groups).map(([k, v]) => [k, v[1]])) }, "") : ""}
  ${qty ? pick(["features", "links", "gallery", "faq"].includes(n) ? "项目数量" : "显示上限", "count", Object.fromEntries([1, 2, 3, 4, 5, 6, 8, 9, 12].map((i) => [i, i + " 项"])), n === "articles" ? 2 : 3) : ""}
  ${["features", "links", "gallery", "catalog", "press", "stories"].includes(n) ? pick("桌面列数", "cols", { 1: "一列", 2: "两列", 3: "三列", 4: "四列" }, 3) : ""}
  ${custom && !["picture", "gallery", "faq"].includes(n) ? `<label class="check"><input type="checkbox" data-prop="link" ${b.link === false ? "" : "checked"}>显示跳转按钮</label>` : ""}
  <p>${b.hidden ? "先恢复显示，再编辑内容。" : n === "main" ? "拖动可改变正文位置。保留正文可确保原页面功能正常。" : "点左侧画面中的标题、图片或按钮编辑内容。"} </p></div>`;
  }
  el.innerHTML = `<div class="row spread"><h2>页面布局</h2><button id="plusBlock" class="accent">${icon("plus")}添加模块</button></div>
 <div class="row spread"><button class="border" id="chooseLook7">${looks7[activeLook][0]} · 换模板</button><button class="border" id="bundle7">组合版式</button></div>
 <p>${esc(pageTitle(page))} · ${rows.filter((x) => !x.hidden).length} 个可见模块<br>拖动排序，也可用上下箭头。结构与图片由五种语言共用，文字分别编辑。</p>
 <div id="structure">${rows
   .map(
     (
       b,
       i,
     ) => `<div class="blockBox ${b === selectedRow ? "chosen" : ""}" data-row="${i}">
 <div draggable="true" class="blockTop"><button class="jumpBlock" data-task="locate"><small>${String(i + 1).padStart(2, "0")}</small>${blockLabels[b.type]}${b.hidden ? " · 已隐藏" : ""}</button>
 <button data-task="up" title="上移" ${!i ? "disabled" : ""}>${icon("up")}</button><button data-task="down" title="下移" ${i === rows.length - 1 ? "disabled" : ""}>${icon("down")}</button></div>
 ${b.id === "main" ? (canReplace?`<div class="blockOps"><button data-task="eye">${b.hidden?"恢复原正文":"隐藏原正文"}</button></div>`:"") : `<div class="blockOps"><button data-task="locate">定位与设置</button>${newLabels[b.type] ? '<button data-task="copy">复制</button>' : ""}<button data-task="eye">${b.hidden ? "显示" : "隐藏"}</button><button data-task="delete">移除</button></div>`}
 ${b === selectedRow ? manage(b) : ""}</div>`,
   )
   .join("")}</div>
 <button class="border" id="footerLinks">编辑页脚社交链接 ↗</button><p>动态列表自动读取已发布内容。移除列表不会删除产品、文章或新闻。改完请预览，再发布。</p>`;
  const limit = () => {
    if (rows.length < 48) return false;
    notify("每页最多 48 个模块");
    return true;
  };

  $("#chooseLook7").onclick=themePicker7;
  $("#bundle7").onclick=()=>{
    const sets=[
      ["公司介绍","左右图文、图文卡片、联系横幅",["split","features","action"]],
      ["新品展示","大图、产品列表、常见问题",["picture","catalog","faq"]],
      ["案例故事","文本、画廊、左右图文、链接卡片",["text","gallery","split","links"]],
      ["资讯中心","文章列表、新闻列表、联系横幅",["stories","press","action"]],
    ];
    const sources=Object.entries(vis.layouts).filter(([k,list])=>k!==page&&state.pages.includes(k)&&list.some(x=>newLabels[x.type]));
    modal.innerHTML=`<div class="row spread"><h2>插入组合版式</h2><button id="cancel7">关闭</button></div>
      <p>只增加模块，保留原页面。复制的内容可独立修改。发布前请替换示例内容并核对各语言。</p>
      <label>选择组合<select id="set7">${sets.map(([name,desc],i)=>`<option value="${i}">${name} · ${desc}</option>`).join("")}${sources.map(([k],i)=>`<option value="p${i}">复制自定义模块 · ${esc(pageTitle(k))}</option>`).join("")}</select></label>
      <label>插入位置<select id="insert7">${rows.map((b,i)=>`<option value="${i}">在 ${i+1} · ${blockLabels[b.type]} 前</option>`).join("")}<option selected value="${rows.length}">页面末尾</option></select></label>
      <div class="row"><button class="primary" id="addSet7">插入模块</button></div>`;
    $("#cancel7").onclick=()=>modal.close();
    $("#addSet7").onclick=()=>{
      const choice=$("#set7").value, slot=+$("#insert7").value;
      const from=choice.startsWith("p") ? sources[+choice.slice(1)][1].filter(x=>newLabels[x.type]) :
        sets[+choice][2].map((type,i)=>({type,tone:type==="action"?"ink":i%2?"mist":"white",side:i&&type==="split"?"right":"left"}));
      if(rows.length+from.length>48){modal.close();return notify("每页最多 48 个模块")}
      const added=from.map(row=>({...structuredClone(row),id:"b-"+crypto.randomUUID()}));
      modal.close();
      apply(()=>{
        from.forEach(({id},i)=>{
          if(!id)return;
          for(const group of ["text","images","urls"])
            for(const [k,v] of Object.entries(vis[group]))
              if(k.split(":").includes(id))vis[group][k.replace(id,added[i].id)]=v;
        });
        rows.splice(slot,0,...added);
      },added[0].id);
    };
    modal.showModal();
  };

  $("#footerLinks").onclick = socialDialog;
  $("#plusBlock").onclick = () => {
    if (limit()) return;
    modal.innerHTML = `<div class="row spread"><h2>添加模块</h2><button id="closePicker">关闭</button></div><p>选择版式，添加后可直接改图文。请逐一检查五种语言的内容。</p><label>插入位置<select id="slot">${rows.map((b, i) => `<option value="${i}">在 ${i + 1} · ${blockLabels[b.type]} 前</option>`).join("")}<option selected value="${rows.length}">页面末尾</option></select></label><div id="pickBlocks">${library.map((k) => `<button data-new="${k}"><span class="mini mini-${k}"><i></i><i></i><i></i></span>${blockLabels[k]}</button>`).join("")}</div>`;
    $("#closePicker").onclick = () => modal.close();
    all("[data-new]").forEach(
      (b) =>
        (b.onclick = () => {
          const type = b.dataset.new,
            id = coreLabels[type] ? type : "b-" + crypto.randomUUID(),
            at = +$("#slot").value;
          modal.close();
          apply(() => rows.splice(at, 0, { id, type }), id);
        }),
    );
    modal.showModal();
  };
  const move = (i, to) => {
    if (to < 0 || to >= rows.length || i === to) return;
    const id = rows[i].id;
    apply(() => rows.splice(to, 0, rows.splice(i, 1)[0]), id);
  };
  let drag;
  all("[data-row]").forEach((box) => {
    const i = +box.dataset.row,
      b = rows[i];
    box.ondragstart = (ev) => {
      drag = i;
      ev.dataTransfer.setData("text/plain", b.id);
    };
    box.ondragover = (ev) => {
      ev.preventDefault();
      box.classList.add("hovered");
    };
    box.ondragleave = () => box.classList.remove("hovered");
    box.ondrop = (ev) => {
      ev.preventDefault();
      box.classList.remove("hovered");
      if (Number.isInteger(drag)) move(drag, i);
    };
    box.querySelectorAll("[data-task]").forEach(
      (btn) =>
        (btn.onclick = () => {
          const op = btn.dataset.task;
          if (op === "locate") {
            layoutFocus = b.id;
            layoutPanel(el);
            locateBlock(b.id);
            return;
          }
          if (["up", "down"].includes(op))
            return move(i, i + (op === "up" ? -1 : 1));
          if (op === "copy") {
            if (limit()) return;
            const id = "b-" + crypto.randomUUID();
            return apply(() => {
              for (const group of ["text", "images", "urls"])
                for (const [k, v] of Object.entries(vis[group]))
                  if (k.split(":").includes(b.id))
                    vis[group][k.replace(b.id, id)] = v;
              rows.splice(i + 1, 0, { ...structuredClone(b), id });
            }, id);
          }
          if (!b.hidden && rows.filter((r) => !r.hidden).length === 1)
            return notify("请先添加或显示另一个模块");
          if (!b.hidden && (b.id==="main"||rows.some(x=>x.id==="main"&&x.hidden)) &&
              !rows.some(x=>x!==b && !x.hidden && !["catalog","stories","press"].includes(x.type)))
            return notify("请先添加图文等固定模块或恢复原正文");
          if (op === "eye") return apply(() => (b.hidden = !b.hidden), b.id);
          ask(
            "移除" + blockLabels[b.type] + "？",
            "自定义模块的图文配置会一并移除。图片文件和原始业务记录保留，发布前可撤销。",
            "确认移除",
            () =>
              apply(() => {
                if (newLabels[b.type])
                  for (const group of ["text", "images", "urls"])
                    for (const k of Object.keys(vis[group]))
                      if (k.split(":").includes(b.id)) delete vis[group][k];
                rows.splice(i, 1);
              }),
          );
        }),
    );
  });
  all("[data-prop]").forEach(
    (x) =>
      (x.onchange = () =>
        apply(
          () =>
            (selectedRow[x.dataset.prop] =
              x.type === "checkbox"
                ? x.checked
                : ["count", "cols"].includes(x.dataset.prop)
                  ? Number(x.value)
                  : x.value),
          layoutFocus,
        )),
  );
  if (selectedRow)
    el.querySelector(".chosen")?.scrollIntoView({ block: "nearest" });
}

// These buttons exist only in the editing iframe. In preview and live HTML
// the visitor sees just the published sections and ordinary outgoing links.
let focusFooter = false;
function installTools(d) {
  const make = (text, cls, action) => {
    const b = d.createElement("button");
    b.type = "button";
    b.textContent = text;
    b.className = cls;
    b.addEventListener("click", action);
    return b;
  };
  const rows = design.visual.layouts[page] || [{ type: "main", id: "main" }];
  for (const node of d.querySelectorAll("main > [data-block]")) {
    const id = node.dataset.block,
      idx = rows.findIndex((b) => b.id === id);
    if (idx < 0 || node.hidden) continue;
    const wrap = d.createElement("div");
    wrap.className = "insertArea";
    wrap.dataset.after = id;
    wrap.append(
      make("＋ 在下方添加模块", "addSection", () => {
        $("#layout").click();
        $("#plusBlock").click();
        if (modal.open && $("#slot")) $("#slot").value = String(idx + 1);
      }),
    );
    if (id.startsWith("b-"))
      wrap.append(
        make("移除此模块", "dropSection", () => {
          $("#layout").click();
          $('[data-row="' + idx + '"] [data-task="delete"]')?.click();
        }),
      );
    node.after(wrap);
  }
  const edit = make("＋ 编辑页脚社交链接", "manageNetworks", socialDialog);
  const liveLinks = d.querySelector("footer .socialLinks");
  if (liveLinks) liveLinks.after(edit);
  else d.querySelector("footer .foot > div")?.append(edit);
}
function socialDialog() {
  const current = design.visual.social || { position: "brand", links: [] };
  const presets = [
    "LinkedIn",
    "Facebook",
    "YouTube",
    "Instagram",
    "X",
    "TikTok",
    "Pinterest",
    "Vimeo",
    "WeChat",
    "Telegram",
    "Threads",
    "Line",
    "WhatsApp",
  ];
  const rows = current.links.length
    ? structuredClone(current.links)
    : presets.slice(0, 2).map((label) => ({ label, url: "" }));
  modal.innerHTML = `<div id="socialBox"><div class="row spread"><h2>页脚社交链接</h2><button id="cancelSocial">关闭</button></div><p>所有页面和语言共用。粘贴完整的 HTTPS 主页地址。网址留空的平台不展示。</p>
 <label>显示位置<select id="socialPos">${options({ brand: "品牌标志与简介下方", bottom: "页脚最下方 · 版权行上方" }, current.position)}</select></label>
 <datalist id="platforms">${presets.map((p) => `<option value="${p}"></option>`).join("")}</datalist>
 <div id="socialRows"></div><button id="newSocial" class="border">＋ 添加平台</button>
 <p id="socialError" role="alert" hidden></p>
 <div class="row spread socialEnd"><small>应用后，请在右上角点「发布修改」。</small><button class="primary" id="applySocial">应用到页面</button></div></div>`;
  const area = $("#socialRows"),
    error = $("#socialError");
  function show() {
    area.innerHTML = rows
      .map(
        (o, i) => `<div class="socialRow">
 <label>平台名称<input type="text" list="platforms" maxlength="40" data-network value="${esc(o.label)}" placeholder="自定义名称"></label>
 <label>主页网址<input type="url" maxlength="900" data-url value="${esc(o.url)}" placeholder="${o.label === "Facebook" ? "https://www.facebook.com/…" : o.label === "LinkedIn" ? "https://www.linkedin.com/company/…" : "https://…"}"></label>
 <div><button data-hide type="button">${o.hidden ? "显示" : "隐藏"}</button><button data-lift aria-label="上移" title="上移" ${i ? "" : "disabled"}>↑</button><button data-remove aria-label="删除" title="删除">${icon("bin")}</button></div></div>`,
      )
      .join("");
    all(".socialRow").forEach((r, i) => {
      const name = r.querySelector("[data-network]"),
        url = r.querySelector("[data-url]");
      name.oninput = () => (rows[i].label = name.value);
      url.oninput = () => (rows[i].url = url.value);
      r.querySelector("[data-hide]").onclick = () => {
        rows[i].hidden = !rows[i].hidden;
        show();
      };
      r.querySelector("[data-remove]").onclick = () => {
        rows.splice(i, 1);
        show();
      };
      r.querySelector("[data-lift]").onclick = () => {
        rows.splice(i - 1, 0, rows.splice(i, 1)[0]);
        show();
      };
    });
    $("#newSocial").disabled = rows.length >= 12;
    error.hidden = true;
  }
  $("#newSocial").onclick = () => {
    rows.push({ label: "", url: "" });
    show();
    all("[data-network]").at(-1).focus();
  };
  $("#cancelSocial").onclick = () => modal.close();
  $("#applySocial").onclick = () => {
    const links = [];
    for (const [i, item] of rows.entries()) {
      const label = item.label.trim(),
        url = item.url.trim();
      if (!url) continue;
      const invalid = (msg, field = "[data-url]") => {
        error.hidden = false;
        error.textContent = msg;
        all(field)[i].focus();
      };
      if (!label) return invalid("请填写平台名称", "[data-network]");
      let parsed;
      try {
        parsed = new URL(url);
      } catch {}
      if (
        !parsed ||
        !/^https:\/\/[^/]/i.test(url) ||
        parsed.username ||
        parsed.password ||
        /[\x00-\x20\\<>"`]/.test(url) ||
        parsed.href.length > 900
      )
        return invalid(
          "请粘贴完整的 https:// 主页网址，不能包含空格、用户名或密码。",
        );
      if (links.some((x) => x.url === parsed.href))
        return invalid("这条链接已添加，请删除重复项。");
      links.push({
        label,
        url: parsed.href,
        ...(item.hidden ? { hidden: true } : {}),
      });
    }
    const position = $("#socialPos").value;
    change(() => (design.visual.social = { position, links }));
    modal.close();
    focusFooter = true;
    refresh();
  };
  show();
  modal.showModal();
}
