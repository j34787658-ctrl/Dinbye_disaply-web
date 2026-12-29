const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)],
  panel = $("#panel"),
  editor = $("#editor");
const e = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const brandMeta8=k=>document.querySelector('meta[name="brand-'+k+'"]')?.content || "";
const logo=`<img class="dbLogo" style="max-width:174px" src="${e(brandMeta8("logo") || "/mark.svg?v=801")}" alt="${e(brandMeta8("name")||"DINBYDIS")}">`;
scopes.admin.push("identity8");
function identityCenter8(){
  const s=db.settings,b=db.brandValues,c=db.options.showcase || {};
  const section=(n,title,desc,fields)=>`<section class="idCard"><div class="idHead"><span>${n}</span><h3>${title}</h3></div><p>${desc}</p><div class="form">${fields}</div></section>`;
  const input=(key,label,v,max=100,type="text")=>field(key,label,v||"",type,`maxlength="${max}"`);
  return `<style>
  #identity8{display:grid;grid-template-columns:minmax(0,1fr) minmax(245px,30%);gap:22px;align-items:start}
  #identity8 .idCard,.idProof{padding:24px;border:1px solid #dee3ed;border-radius:16px;background:#fff;min-width:0}
  #identity8 .idCard{margin-bottom:18px}
  #identity8 .form{margin:0;gap:18px 14px}
  #identity8 label{font-weight:550;font-size:13px;color:#243957;display:block;min-width:0}
  #identity8 input,#identity8 select,#identity8 textarea{width:100%;padding:10px 11px;min-height:43px;border:1px solid #cdd5e1;border-radius:8px;background:white;font-size:14px;margin-top:7px;min-width:0}
  #identity8 input[type=color]{padding:4px;cursor:pointer}
  #identity8 .upload{min-width:0;display:flex;gap:12px;flex-wrap:wrap;padding:13px;background:#f6f8fc;border-radius:12px}
  #identity8 .upload div{min-width:142px}
  #identity8 .upload img{object-fit:contain;max-height:56px;width:76px}
  #identity8 .upload input[readonly]{display:none}
  #identity8 .upload button{color:#1551a8;font-size:13px;padding:6px}
  #identity8 .idHead{display:flex;gap:11px;align-items:center}
  #identity8 .idHead span{color:#165ecc;background:#eaf2ff;border-radius:7px;padding:6px 9px;font-weight:700}
  #identity8 h3{font-size:18px;color:#112c53;margin:0}
  #identity8 p{color:#596982;font-size:13px;line-height:1.65;margin:9px 0 18px}
  .idProof{position:sticky;top:16px;overflow-wrap:anywhere}
  #identity8 .idSample{padding:28px 10px;margin:18px 0;text-align:center;border:1px solid #e4e9ef;border-radius:9px}
  #identity8 .idSample img{max-width:95%;max-height:65px;margin:auto;object-fit:contain}
  #identity8 .idSample b{display:block;font-size:21px}
  #identity8 .idProof small{font-size:12px;color:#596982;padding:0;letter-spacing:.05em}
  #identity8 .idProof .btn{background:var(--ink);color:white;margin-top:20px;width:100%;justify-content:center}
  #identity8 .span{grid-column:1/-1}
  .idProof hr{border:0;border-top:1px solid #e4e9ef;margin:18px 0}
  .idProof strong{display:block;line-height:1.5;margin-top:7px}
  @media(max-width:1120px){#identity8{grid-template-columns:1fr}.idProof{position:static}}
  @media(max-width:650px){#identity8 .idCard,.idProof{padding:16px}#identity8 .form{grid-template-columns:minmax(0,1fr)}}
  </style>
  <form id="identity8"><div style="min-width:0">
  ${section("01","品牌标识","默认使用双 D 字标。自定义 Logo 建议使用透明 PNG，浏览器图标建议使用正方形 PNG。",
    input("name","品牌名称",b.name,48)+input("short","英文简称（选填）",b.short,18)+
    upload("logo","品牌 Logo",s.logo)+upload("icon","浏览器图标",b.icon).replace("</div></div>",'</div><button type="button" id="resetIcon">恢复默认</button></div>'))}
  ${section("02","网站视觉与宣传语","颜色与字体应用于全站。宣传语显示在页脚，留空时沿用各语言原有文案。",
    input("ink","主色",b.ink,7,"color")+input("accent","强调色",b.accent,7,"color")+
    '<label class="span">网站字体'+selector("font",{inter:"Inter · 几何无衬线",system:"系统字体 · 跟随设备",humanist:"Verdana · 宽体易读",editorial:"Georgia · 衬线"},b.font)+'</label>'+
    input("tagline","国际版宣传语",b.tagline)+input("taglineZh","中文宣传语",b.taglineZh))}
  ${section("03","企业与联系方式","与「企业与联系」及页脚共用信息。请使用真实企业名称。这里的邮箱对外公开，不会改变询盘收件人。",
    input("operator","企业名称",c.operator,650)+input("city","城市 / 所在地",c.city,650)+
    input("office","办公地址",c.office,650)+input("phone","电话",s.phone,32,"tel")+
    input("email","主要邮箱",s.email,150,"email")+input("extraEmails","其他邮箱（英文逗号分隔）",s.extraEmails,350)+
    input("whatsapp","WhatsApp（含区号，纯数字）",s.whatsapp,15))}
  ${section("04","正式域名与搜索信息","正式域名用于规范网址、多语言链接和站点地图。请先在 Cloudflare 绑定新域名。单页 SEO 设置优先。",
    field("domain","正式域名",b.domain,"text",'placeholder="'+e(db.siteHost)+'" maxlength="255"')+
    input("seo","英文首页 SEO 标题",b.seo,120)+
    field("summary","英文首页搜索摘要",b.summary,"area",'maxlength="240"')+
    field("profile","GEO · 品牌简介（用于组织结构化数据）",b.profile,"area",'maxlength="400"'))}
  ${section("05","产品目录与询盘邮件","PDF 用于英文目录及规格书。发件名留空跟随品牌，只修改显示名称，保留原发件地址和收件设置。",
    input("pdf","PDF 英文品牌名",b.pdf,60)+input("pdfLine","PDF 英文页脚说明",b.pdfLine,110)+input("sender","询盘邮件发件人名称",b.sender,48))}
  </div>
  <div class="idProof"><h3>品牌预览</h3><div class="idSample"><img id="logo8" alt=""><b id="word8"></b><div id="tag8" style="margin-top:12px;font-size:13px"></div></div>
  <small>网站标签页</small><div style="display:flex;align-items:center;gap:10px;margin-top:8px"><img id="ico8" alt="" width="21" height="21"><span id="seo8"></span></div>
  <hr><small>正式域名</small><strong id="host8"></strong><hr><small>询盘邮件发件人</small><strong id="send8"></strong>
  <button class="btn" type="submit">保存并发布</button><p style="margin-bottom:0">发布前自动保存快照。可在「备份与恢复」中找回之前的网站内容。</p></div></form>`;
}
function connectIdentity8(){
  const form=$("#identity8"), data=()=>Object.fromEntries(new FormData(form));
  const logoSource=brandMeta8("logo"), b=db.brandValues;
  const render=()=>{
    const v=data(),name=v.name.trim()||"DINBYDIS";
    const useOriginal=!db.settings.logo && name===b.name;
    const img=$("#logo8");
    img.hidden=!v.logo&&!useOriginal;
    if(!img.hidden){
      let src=v.logo||logoSource;
      if(!v.logo && src.startsWith("data:image/svg+xml,")){
        const svg=decodeURIComponent(src.split(",")[1]).replaceAll(b.accent,"ACCENT_COLOR").replaceAll(b.ink,v.ink).replaceAll("ACCENT_COLOR",v.accent);
        src="data:image/svg+xml,"+encodeURIComponent(svg);
      }
      img.src=src;
    }
    $("#word8").textContent=img.hidden?name:"";
    $("#word8").style.color=v.ink;
    $("#tag8").textContent=v.tagline||v.taglineZh||"Commercial display solutions";
    $("#tag8").style.color=v.accent;
    $("#tag8").style.fontFamily={system:"system-ui",inter:"Inter",humanist:"Verdana",editorial:"Georgia"}[v.font];
    $("#host8").textContent=v.domain.trim()||db.siteHost;
    $("#send8").textContent=v.sender.trim()||name;
    $("#seo8").textContent=v.seo.trim()||name;
    $("#ico8").src=v.icon||"/mark.svg?v=801";
  };
  for(const [id,k] of [["#resetLogo","logo"],["#resetIcon","icon"]])
    $(id).onclick=()=>{form.elements[k].value="";const box=$(id).closest(".upload");box.querySelector('input[type="file"]').value="";box.querySelector("img").hidden=true;render()};
  form.addEventListener("input",render);
  form.addEventListener("change",render);
  form.onsubmit=guard(async()=>{
    const v=data();
    if(!v.name.trim())throw Error("请填写品牌名称");
    if(v.domain.trim()!==b.domain && !confirm("将更新网站规范网址和站点地图，已确认域名在 Cloudflare 正常访问？")) return;
    await api("save",{kind:"settings",brandPublish:true,version:db.brandVersion,items:[v]});
    sessionStorage.setItem("brand8Saved","1");
    location.reload();
  });
  attachUploads();render();
}

let db,
  tab = "home",
  offset = 0,
  timer;
const stage = {
  new: "待处理",
  open: "跟进中",
  won: "已成交",
  closed: "已关闭",
};
const pages = {
  home: "工作概览",
  identity8: "品牌管理中心",
  monitor: "安全监控中心",
  products: "产品管理",
  posts: "文章管理",
  news: "行业新闻",
  leads: "客户询盘",
  settings: "网站设置",
  ...panels2,
};
const icons = [
  "M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",
  "M2 4h20v13H2zM12 17v4M8 21h8",
  "M5 2h10l4 4v16H5zM9 11h6M9 16h6",
  "M2 5h20v14H2zM2 5l10 8L22 5",
  "M4 7h7m4 0h5M4 17h2m4 0h10M11 7a2 2 0 1 0 4 0 2 2 0 1 0-4 0M6 17a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
];
const ico = (i) =>
  `<svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" fill="none"><path d="${icons[i % icons.length]}"/></svg>`;
function toast(x) {
  const el = editor.open ? $("#msg") : $("#notice");
  el.textContent = x;
  el.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (el.hidden = true), 4500);
}
async function api(url, data) {
  const opt = data
    ? {
        method: "POST",
        body: data instanceof FormData ? data : JSON.stringify(data),
        headers:
          data instanceof FormData
            ? {}
            : { "Content-Type": "application/json" },
      }
    : {};
  const res = await fetch(
      url === "login" ? root63 + "/login" : "/api/" + url,
      opt,
    ),
    v = await res.json();
  if (res.status === 428 && v.step) {
    await stepDialog(v.otp);
    return api(url, data);
  }
  if (!res.ok) {
    if (url === "login") window.turnstile?.reset();
    if (res.status === 401 && url !== "login") login();
    throw Error(v.error || "请求失败");
  }
  return v;
}
function guard(fn) {
  return async function (event) {
    event?.preventDefault();
    const button = event?.submitter || this;
    if (button) button.disabled = true;
    try {
      await fn(event);
    } catch (err) {
      toast(err.message);
    } finally {
      if (button) button.disabled = false;
    }
  };
}
function login(msg = "") {
  try {
    localStorage.removeItem("dinbye-editor-hint");
  } catch {}
  clearInterval(roomTimer);
  editor.innerHTML = "";
  db = null;
  offset = 0;
  tab = "home";
  editor.close();
  panel.innerHTML = `<div class="login"><form id="login" class="box">${logo}<h2>登录管理后台</h2><p>百壹独立站 · 仅限授权人员访问</p><label>管理密码<input type="password" name="password" autocomplete="current-password" required autofocus></label><label>动态验证码（启用后填写）<input name="otp" autocomplete="one-time-code" inputmode="numeric" maxlength="6"></label><button class="btn">登录后台 →</button><small>${e(msg)}</small><a href="/">← 返回网站</a></form></div>`;
  loginCheck();
  $("#login").onsubmit = guard(async (ev) => {
    await api("login", {
      proof: new FormData(ev.target).get("cf-turnstile-response"),
      password: ev.target.password.value,
      otp: ev.target.elements.otp.value,
    });
    await load();
  });
}
async function load() {
  db = await api("state?offset=" + offset);
  window.armDinbye?.();
  db.news = db.posts.filter((p) => p.channel === "news");
  db.posts = db.posts.filter((p) => p.channel !== "news");
  for (const rows of [db.posts, db.news])
    rows.sort(
      (a, b) =>
        Number(!!b.pinned) - Number(!!a.pinned) ||
        (b.date || "").localeCompare(a.date || "") ||
        a.rank - b.rank,
    );
  const saved8=sessionStorage.getItem("brand8Saved")==="1";
  if(saved8){sessionStorage.removeItem("brand8Saved");tab="identity8"}
  show();
  if(saved8) toast("品牌资料已发布");
}
function leadRows(rows) {
  return rows.length
    ? rows
        .map(
          (x) =>
            `<button class="record lead" data-lead="${e(x.id)}"><div><b>${e(x.name)}</b><small>${e(x.company || x.email?.replace(/^(.).*@/, "$1***@"))}</small></div><div>${e(x.product || "选型咨询")}<small>${e(x.created.slice(0, 10))}</small></div><em class="${x.stage}">${stage[x.stage]}</em><span>查看 →</span></button>`,
        )
        .join("")
    : '<div class="empty">暂时没有询盘。提交的询价会显示在这里。</div>';
}
function home() {
  const tiles = [
    ["已发布产品", db.products.filter((p) => p.active).length],
    ["累计询盘", db.total.n],
    ["待处理询盘", db.total.fresh || 0],
    [
      "今日浏览量",
      db.views.find((x) => x.day === new Date().toISOString().slice(0, 10))
        ?.n || 0,
    ],
  ];
  const dates = Array.from({ length: 7 }, (_, i) =>
    new Date(Date.now() - (6 - i) * 86400000).toISOString().slice(0, 10),
  );
  const v = dates.map((d) => db.views.find((x) => x.day === d)?.n || 0);
  return `${db.role === "admin" ? '<div class="box row d62entry"><div><b>上线工作台</b><small>公司信息、工厂与证书、配件、政策、邮箱和自动重试</small></div><button class="btn" data-go="workbench">进入工作台 →</button></div>' : ""}<div class="metrics">${tiles.map(([x, n], i) => `<div class="box"><small>${x}${ico([1, 3, 3, 0][i])}</small><strong>${n}</strong></div>`).join("")}</div>
 <div class="overview"><div class="box"><div class="row"><h3>近 7 天浏览量</h3><small>UTC · 含重复浏览</small></div><div class="chart">${dates.map((d, i) => `<div>${v[i]}<i style="height:${Math.max(2, (100 * v[i]) / Math.max(1, ...v))}px"></i>${d.slice(5)}</div>`).join("")}</div></div>
 <div class="box"><h3>服务连接</h3>${[
   ["D1 数据库", true],
   ["附件存储", true, db.features.r2 ? "R2" : "D1"],
   ["询盘邮件", db.features.mail],
   ["CRM 推送", db.features.crm],
   ["AI 文案", db.features.ai],
 ]
   .map(
     ([s, ok, x]) =>
       `<div class="row service">${s}<em class="${ok ? "won" : ""}">${x || (ok ? "已配置" : "未配置")}</em></div>`,
   )
   .join("")}</div></div>
 <div class="box"><div class="row"><h3>最新询盘</h3><button data-go="leads">查看全部 →</button></div>${leadRows(db.leads.slice(0, 5))}</div>`;
}
function list() {
  const prod = tab === "products",
    leads = tab === "leads",
    items = db[tab];
  const journal = tab === "news" || tab === "posts",
    section = tab === "news" ? "行业新闻" : "文章",
    base = tab === "news" ? "/news" : "/articles";
  return `${journal ? `<div class="box journalHead"><div><h3>${section} · ${items.filter((p) => p.active && !planned61(p)).length} 篇已发布</h3><small>置顶优先，其次按发布日期倒序，再按排序数字升序。取消「启用发布」即可下架。</small></div><a href="${base}" target="_blank">查看栏目 ↗</a></div>` : ""}<div class="box"><div class="actions"><input id="search" placeholder="搜索${leads ? "本页客户、邮箱或产品" : "名称或短网址"}">${
    prod
      ? `<select id="filter"><option value="">全部分类</option>${Object.entries(
          db.groups,
        )
          .map(([k, g]) => `<option value="${k}">${e(g[1])}</option>`)
          .join(
            "",
          )}</select><button id="batch">批量修改</button><button id="toCategories">管理分类</button><button id="import">导入 Excel</button><a href="/template.xlsx" download>模板 ↓</a>`
      : ""
  }${
    leads
      ? `<select id="filter"><option value="">所有状态</option>${Object.entries(
          stage,
        )
          .map(([k, v]) => `<option value="${k}">${v}</option>`)
          .join("")}</select>`
      : ""
  }<button id="export">导出${leads ? "本页" : ""} CSV</button>${leads ? "" : `<button id="add" class="btn">＋ 新增${prod ? "产品" : section}</button>`}</div>
 ${leads ? leadRows(items) : items.map((x, i) => `<div class="record" data-i="${i}"><img src="${e(x.image)}" alt=""><div><b>${e(x.cn || x.name)}</b><small>${e(x.name)}</small>${journal ? `<small>${x.pinned ? "置顶 · " : ""}${e(x.date || "")} · /${tab === "news" ? "news" : "resources"}/${e(x.id)}</small>` : ""}</div>${prod ? `<div class="batch6"><input aria-label="选择 ${e(x.name)}" type="checkbox" data-bulk="${i}">${e(db.groups[x.group][1])}<button data-copy="${i}">复制</button></div>` : ""}<em class="${x.active ? "won" : ""}">${journal && planned61(x) ? "定时 " + local61(x.publishAt).replace("T", " ") : x.active ? "已发布" : "草稿"}</em>${journal ? `<button data-toggle="${i}">${x.active ? "下架" : "发布"}</button>` : ""}<button data-edit="${i}">编辑</button></div>`).join("")}
 <div class="row"><small>共 ${leads ? db.total.n : items.length} 条</small>${leads ? `<div class="actions"><button id="prev" ${!offset ? "disabled" : ""}>上一页</button>第 ${offset / 100 + 1} 页<button id="next" ${db.total.n <= offset + 100 ? "disabled" : ""}>下一页</button></div>` : ""}</div></div>`;
}
function field(key, label, value = "", type = "text", extra = "") {
  const long = type === "area";
  return `<label class="${long ? "span" : ""}">${label}${long ? `<textarea name="${key}" rows="${["title", "subtitle", "cnSubtitle"].includes(key) ? 2 : 5}" ${extra}>${e(value)}</textarea>` : `<input name="${key}" type="${type}" value="${e(value)}" ${extra}>`}</label>`;
}
function upload(k, label, x) {
  return `<div class="upload span"><img ${x ? `src="${e(x)}"` : "hidden"} alt=""><div>${field(k, label, x, "text", "readonly")}<input type="file" data-upload="${k}" aria-label="${label}" accept="image/jpeg,image/png,image/webp"></div>${k === "logo" ? '<button type="button" id="resetLogo">恢复默认</button>' : ""}</div>`;
}
// Public contact fields share the existing settings contract. No mail routing data here.
function footerEditor(form) {
  const box = form.querySelector("#footerEmails");
  const add = form.querySelector("#addFooterEmail");
  const saved = form.elements.extraEmails;
  const main = form.elements.email;
  const items = () => [...box.querySelectorAll("input")];
  function sync() {
    const rows = items();
    const seen = new Set([main.value.trim().toLowerCase()]);
    const valid = [];
    rows.forEach((input, i) => {
      const value = input.value.trim().toLowerCase();
      const duplicate = value && seen.has(value);
      input.setCustomValidity(duplicate ? "此邮箱已在列表中" : "");
      input.setAttribute("aria-label", "其他公开邮箱 " + (i + 1));
      if (value && !duplicate) { seen.add(value); valid.push(value); }
    });
    saved.value = valid.join(",");
    add.disabled = rows.length >= 5;
    add.textContent = add.disabled ? "已添加 5 个其他邮箱" : "＋ 添加邮箱";
    const tel = form.elements.phone.value.trim();
    const mail = [main.value.trim(), ...valid].filter(Boolean);
    const whatsapp = form.elements.whatsapp.value.trim();
    const group = (label, values) => values.length
      ? `<div><small style="font-weight:600;letter-spacing:.08em;color:#656561;margin-bottom:5px">${label}</small>${values.map(v => `<div style="margin-top:5px;font-size:15px;font-weight:550">${e(v)}</div>`).join("")}</div>`
      : "";
    form.querySelector("#footerSample").innerHTML =
      group("CALL US", tel ? [tel] : []) + group("OUR MAIL", mail) +
      (whatsapp ? "<div>WhatsApp ↗</div>" : "") || "未填写联系方式，页脚将隐藏此区域。";
  }
  function appendEmail(value) {
    const row = document.createElement("div");
    row.style.cssText = "display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px";
    row.innerHTML = '<input type="email" maxlength="150" placeholder="name@example.com" autocomplete="off"><button type="button" style="color:#ad370d;padding:10px">移除</button>';
    const input = row.querySelector("input");
    input.value = value;
    row.querySelector("button").onclick = () => {
      row.remove();
      sync();
      add.focus();
    };
    box.append(row);
    return input;
  }
  saved.value.split(/[,，;；\s]+/).filter(Boolean).forEach(appendEmail);
  add.onclick = () => {
    if (items().length >= 5) return;
    appendEmail("").focus();
    sync();
  };
  form.addEventListener("input", sync);
  sync();
  return sync;
}
function settings() {
  const s = {...db.settings};
  for(const k of ["title","cnTitle","subtitle","cnSubtitle","seo","about","cnAbout"])
    if(s[k]) s[k]=s[k].replace(/(^|[^a-zA-Z0-9@_.:/-])dinbye(?:display)?(?![a-zA-Z0-9_@]|\.[a-zA-Z0-9])/gi,(_,prefix)=>prefix+(brandMeta8("name")||"DINBYDIS"));
  return `<form id="settings" class="box form"><h3 class="span">品牌与首页</h3><p class="span">这里维护原始主图与文案。调整轮播顺序后，原始主图可能已移动、隐藏或删除。<a href="${root63}/edit" class="more">进入前台编辑，管理当前轮播 ↗</a></p><div class="span preview"><div class="row">首页预览 · 仅保存后公开 <button type="button" id="language">查看中文版</button></div><div><iframe id="live" title="首页预览"></iframe></div></div>
 ${upload("logo", "品牌 Logo · 留空使用默认字标", s.logo)}${upload("hero", "首页首图 · 建议比例 2.65:1，主体靠右", s.hero)}
 ${field("title", "英文主标题 · 建议两行", s.title, "area", 'required maxlength="45"')}${field("cnTitle", "中文主标题", s.cnTitle, "text", 'required maxlength="18"')}${field("seo", "英文首页 SEO 标题", s.seo, "text", "required")}
 ${field("subtitle", "英文副标题", s.subtitle, "area", 'maxlength="120"')}${field("cnSubtitle", "中文副标题", s.cnSubtitle, "area", 'maxlength="60"')}
 <h3 class="span" id="footerHeading">页脚联系方式</h3>
 <p class="span">电话和邮箱同步显示在全站页脚、联系页和报价页。每个邮箱单独一行，清空后隐藏。询盘收件地址请在「上线工作台 → 邮箱验证」单独设置。</p>
 <section class="span" aria-labelledby="footerHeading" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,285px),1fr));align-items:start;gap:24px">
 <div style="display:grid;gap:14px;min-width:0">
 ${field("phone","联系电话（含国际区号）",s.phone,"tel",'maxlength="32"')}
 ${field("email","主要公开邮箱",s.email,"email")}
 <div><b>其他公开邮箱</b><input type="hidden" name="extraEmails" value="${e(s.extraEmails)}">
 <div id="footerEmails" style="display:grid;gap:8px;margin-top:8px"></div>
 <button id="addFooterEmail" type="button" style="color:#ad370d;padding:10px 0">＋ 添加邮箱</button></div>
 ${field("whatsapp","WhatsApp · 国际区号和号码，只填数字",s.whatsapp)}
 </div>
 <div style="background:#f4f4f2;padding:22px;border-radius:14px;min-width:0">
 <b>英文页脚预览</b><small>保存并发布后对外显示</small>
 <div id="footerSample" style="display:grid;gap:18px;overflow-wrap:anywhere;margin-top:20px"></div>
 </div></section>
 <h3 class="span">品牌介绍</h3>${field("about", "关于我们 · 英文", s.about, "area")}${field("cnAbout", "关于我们 · 中文", s.cnAbout, "area")}
 <button class="btn span">保存并发布</button></form>`;
}
function attachUploads() {
  const media = db.options.v3?.media || [];
  if (media.length)
    for (const element of $$("[data-upload]")) {
      const holder = element.closest(".upload");
      if (!holder || holder.querySelector("[data-pick]")) continue;
      const pick = document.createElement("select");
      pick.dataset.pick = "1";
      pick.append(new Option("从素材库选择", ""));
      for (const item of media)
        pick.append(new Option(item.alt || item.url, item.url));
      pick.onchange = () => {
        if (!pick.value) return;
        const form = element.closest("form");
        form.elements[element.dataset.upload].value = pick.value;
        holder.querySelector("img").src = pick.value;
        holder.querySelector("img").hidden = false;
        form.dispatchEvent(new Event("input"));
      };
      holder.append(pick);
    }

  $$("[data-upload]").forEach(
    (inp) =>
      (inp.onchange = guard(async () => {
        const file = inp.files[0];
        if (!file) return;
        const f = new FormData();
        f.append("file", file);
        const form = inp.closest("form"),
          submit = form.querySelector("button.btn");
        submit.disabled = true;
        try {
          const { image } = await api("upload", f);
          form.elements[inp.dataset.upload].value = image;
          const img = inp.closest(".upload").querySelector("img");
          img.src = image;
          img.hidden = false;
          form.dispatchEvent(new Event("input"));
          toast("图片已上传，保存表单后生效");
        } finally {
          submit.disabled = false;
        }
      })),
  );
}
async function save(items, insert = false) {
  await api("save", { kind: tab === "news" ? "posts" : tab, items, insert });
  editor.close();
  await load();
  toast("已保存");
}
function modal(title, text, submit = "保存") {
  editor.innerHTML = `<div class="row"><h3>${title}</h3><button id="cancel" aria-label="关闭">✕</button></div><form class="form">${text}<div class="span" id="msg" hidden></div><button class="btn span">${submit}</button></form>`;
  $("#cancel").onclick = () => editor.close();
  editor.showModal();
  editor.scrollTop = 0;
  attachUploads();
  return editor.querySelector("form");
}
function edit(x, preset, copy = false) {
  const prod = tab === "products",
    fresh = !x || copy;
  x = x || {
    active: false,
    image: "/img/pic17.webp",
    rank: db[tab].length + 1,
    group: preset,
  };
  const form = modal(
    (fresh ? "新增" : "编辑") +
      (prod ? "产品" : tab === "news" ? "行业新闻" : "文章"),
    `${field("id", "短网址 · 小写字母、数字及连字符", x.id, "text", 'required pattern="[a-z0-9][a-z0-9\\-]*" ' + (fresh ? "" : "readonly"))}${field("rank", "排序 · 数字小的排在前面", x.rank, "number")}
 ${field("name", "英文名称", x.name, "text", "required")}${field("cn", "中文名称", x.cn)}
 ${
   prod
     ? `<label>产品分类<select name="group">${Object.entries(db.groups)
         .map(
           ([k, g]) =>
             `<option value="${k}" ${x.group === k ? "selected" : ""}>${e(g[1])}</option>`,
         )
         .join(
           "",
         )}</select></label>${field("sizes", "英寸 · 用逗号隔开", x.sizes, "text", x.id === "e-series" ? "readonly" : "")}${field("specs", "参数 · 每行填写 英文名|中文名|数值", x.specs, "area")}`
     : ""
 }
 ${prod ? "" : `${field("date", "发布日期 · 仅展示与排序", fresh ? new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10) : x.date, "date")}<label class="check"><input type="checkbox" name="pinned" ${x.pinned ? "checked" : ""}>栏目置顶</label><label class="span">信息来源 · 可选 HTTPS 链接<input name="source" type="url" maxlength="500" value="${e(x.source)}" placeholder="https://…"></label><small class="span">文章和新闻共用短网址编号。请在下方设置定时发布。</small>`}
 ${upload("image", "封面图 · JPG / PNG / WebP", x.image)}
 ${prod && db.features.ai ? '<button type="button" id="ai">根据参数生成英文介绍</button>' : ""}
 ${field("text", "英文正文", x.text, "area")}${field("zh", "中文正文", x.zh, "area")}
 ${prod ? productFields61(x) : postFields61(x)}${extraEdit(x, prod)}<label class="check"><input type="checkbox" name="active" ${x.active ? "checked" : ""}> ${prod ? "立即发布" : "启用发布（按定时时间）"}</label>
 ${fresh ? "" : '<button type="button" class="danger" id="remove">删除</button>'}`,
  );
  initEdit(form, x, prod);
  form.onsubmit = guard(() =>
    save(
      [
        {
          ...Object.fromEntries(new FormData(form)),
          ...(!prod
            ? {
                channel: tab === "news" ? "news" : "article",
                pinned: form.elements.pinned.checked,
                publishAt: form.elements.publishAt.value
                  ? new Date(form.elements.publishAt.value).toISOString()
                  : "",
              }
            : {}),
          active: form.elements.active.checked,
          gallery: form.galleryValues,
        },
      ],
      fresh,
    ),
  );
  if ($("#ai"))
    $("#ai").onclick = guard(async () => {
      const el = form.elements;
      if (el.text.value && !confirm("覆盖现有英文正文？")) return;
      el.text.value = (
        await api("ai", { text: el.name.value + "\n" + el.specs.value })
      ).text;
    });
  if (!fresh)
    $("#remove").onclick = guard(async () => {
      if (confirm("确认删除此条内容？")) {
        await api("delete", { kind: tab === "news" ? "posts" : tab, id: x.id });
        editor.close();
        await load();
      }
    });
}
function lead(x) {
  const form = modal(
    "询盘详情",
    `<div class="span detail"><small>${e(x.created)}<br>${e(x.id)}</small><h3>${e(x.name)} · ${e(x.company)} ${e(x.country)}</h3><a href="mailto:${encodeURIComponent(x.email)}">${e(x.email)}</a><p>${e(x.product)} · 尺寸 ${e(x.size || "—")} · 数量 ${e(x.quantity || "—")}</p><p>${e(x.message)}</p>${(x.files || (x.attachment ? [{ id: x.attachment }] : [])).map((f) => `<p><a download="${e(f.name || "")}" href="/api/files/${e(f.id)}">↓ ${e(f.name || "下载客户附件")} ${f.size ? Math.ceil(f.size / 1000) + " KB" : ""}</a></p>`).join("")}${x.blockedCount ? "<p>已拦截 " + e(x.blockedCount) + " 个文件</p>" : ""}<small>通知 · ${e(x.notify)}</small></div>
 ${extendLead(x)}<label>跟进状态<select name="stage">${Object.entries(stage)
   .map(
     ([k, v]) =>
       `<option value="${k}" ${x.stage === k ? "selected" : ""}>${v}</option>`,
   )
   .join(
     "",
   )}</select></label><button type="button" class="danger" id="remove">删除询盘与附件</button>${field("notes", "内部备注", x.notes, "area")}`,
  );
  if (db.role !== "admin") {
    $("#remove").hidden = true;
    form.elements.owner.disabled = true;
  }
  if (db.features.ai && db.role === "admin") {
    form
      .querySelector(".detail")
      .insertAdjacentHTML(
        "beforeend",
        '<button id="analyze3" type="button">AI 跟进建议</button><p id="leadAI"></p>',
      );
    $("#analyze3").onclick = guard(async () => {
      const message = JSON.stringify({
        type: x.intent || "quote",
        product:
          db.products.find((p) => p.name === x.product)?.name ||
          "commercial displays",
        quantity: Number(x.quantity) || 0,
      });
      $("#leadAI").textContent = (
        await api("ai", { mode: "lead", text: message })
      ).text;
    });
  }
  if ($("#resend"))
    $("#resend").onclick = guard(async () => {
      if (
        confirm(
          "已排队的邮件仅尝试重试，其他情况将重新推送到已配置的服务，可能重复通知。确认继续？",
        )
      ) {
        await api("resend", { id: x.id });
        toast("已执行，请刷新查看结果");
      }
    });
  form.onsubmit = guard(async () => {
    await api("lead", {
      id: x.id,
      ...Object.fromEntries(new FormData(form)),
      done: form.elements.done.checked,
    });
    editor.close();
    await load();
    toast("已更新");
  });
  $("#remove").onclick = guard(async () => {
    if (confirm("永久删除此询盘及附件？")) {
      await api("lead", { id: x.id, remove: true });
      editor.close();
      offset = 0;
      await load();
    }
  });
}
function exportCSV() {
  const data = db[tab];
  if (!data.length) return toast("暂无数据");
  const fields = [...new Set(data.flatMap(Object.keys))];
  const cell = (v) =>
    '"' +
    String(v ?? "")
      .replace(/^\s*[=+@\-\t\r]/, "'$&")
      .replaceAll('"', '""') +
    '"';
  const text = [fields, ...data.map((o) => fields.map((k) => o[k]))]
    .map((line) => line.map(cell).join(","))
    .join("\r\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff", text], { type: "text/csv;charset=utf-8" }),
  );
  a.download =
    (brandMeta8("name")||"DINBYDIS")+"-" + tab + "-" + new Date().toISOString().slice(0, 10) + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}
function excel() {
  const form = modal(
    "批量新增产品",
    `<p class="span">请按 <a href="/template.xlsx" download>Excel 模板 ↓</a> 首张表填写，每次最多 80 行。短网址不能重复。导入后统一保存为草稿，核对图片后再发布。group 列填「产品分类」里的分类代码。</p><input type="file" class="span" required accept=".xlsx" id="sheet">`,
    "导入草稿",
  );
  form.onsubmit = guard(async () => {
    const file = $("#sheet").files[0];
    if (file.size > 2000000) throw Error("请使用 2 MB 以内的表格");
    if (!window.readSheet)
      await new Promise((resolve, reject) => {
        let s = document.createElement("script");
        s.src = "/excel.js";
        s.onload = resolve;
        s.onerror = () => reject(Error("Excel 组件载入失败"));
        document.head.append(s);
      });
    const [keys, ...rows] = await window.readSheet(file);
    const fields = "id,name,cn,group,sizes,specs,text,zh,image,rank".split(",");
    if (fields.join() != keys.join()) throw Error("表头与模板不一致");
    const items = rows
      .filter((row) => row.some((x) => x != null))
      .map((row) =>
        Object.fromEntries(
          fields.map((k, i) => [
            k,
            String(row[i] ?? (k === "image" ? "/img/pic17.webp" : "")),
          ]),
        ),
      );
    if (!items.length || items.length > 80) throw Error("请填写 1–80 条产品");
    await save(items, true);
  });
}
function show() {
  try {
    if (["admin", "editor"].includes(db.role))
      localStorage.setItem("dinbye-editor-hint", "1");
    else localStorage.removeItem("dinbye-editor-hint");
  } catch {}
  clearInterval(roomTimer);
  if (!accessible(tab)) tab = "home";
  panel.innerHTML = `<aside>${logo}<small>网站管理 · ${e(db.actor)}</small><div class="tabsMenu">${Object.entries(
    pages,
  )
    .map(([k, v], i) =>
      !accessible(k)
        ? ""
        : `<button data-go="${k}" class="${k === tab ? "current" : ""}">${ico(i)}${v}</button>`,
    )
    .join(
      "",
    )}</div><button id="logout">退出登录</button></aside><section class="workspace"><div class="row top"><h2>${pages[tab]}</h2><div class="actions">${["admin", "editor"].includes(db.role) ? '<a class="btn small vEdit" href="' + root63 + '/edit">✎ 前台编辑</a>' : ""}<button id="refresh">刷新</button><a class="btn small" target="_blank" href="/">查看网站 ↗</a></div></div>${tab === "home" ? home() : tab === "identity8" ? identityCenter8() : tab === "settings" ? settings() : panels2[tab] ? '<div id="proPanel"></div>' : list()}</section>`;
  renderExtra().then(()=>{
    // Re-label historical admin section headings only. Do not change records or form values.
    for(const el of $$("#proPanel small,#proPanel h3,#proPanel h4,#proPanel .msg>small"))
      for(const node of el.childNodes) if(node.nodeType===3)
        node.textContent=node.textContent.replace(/\bDinbye\b(?![.\-@])/gi,()=>brandMeta8("name")||"DINBYDIS");
  }).catch((err) => toast(err.message));
  if (["editor", "support"].includes(db.role))
    $$('[data-go="leads"]').forEach((n) => n.remove());
  $$("[data-go]").forEach(
    (el) =>
      (el.onclick = guard(async () => {
        if (el.dataset.go === "social") {
          location.href = root63 + "/edit?panel=social";
          return;
        }
        if (el.dataset.go === "layout") {
          location.href = root63 + "/edit?panel=layout";
          return;
        }
        if (el.dataset.go === "canvas") {
          location.href = root63 + "/edit";
          return;
        }
        tab = el.dataset.go;
        offset = 0;
        await load();
        window.scrollTo(0, 0);
      })),
  );
  $("#logout").onclick = guard(async () => {
    await api("logout", {});
    login();
  });
  $("#refresh").onclick = guard(load);
  if ($("#identity8")) connectIdentity8();
  if ($("#settings")) {
    const refreshFooter = footerEditor($("#settings"));
    let previewCN = false;
    const frame = $("#live");
    const observer = new ResizeObserver(() => {
      if (!frame.isConnected) {
        observer.disconnect();
        return;
      }
      frame.style.setProperty("--zoom", frame.parentElement.clientWidth / 1440);
    });
    observer.observe(frame.parentElement);
    function preview() {
      const doc = frame.contentDocument;
      const lead = doc?.querySelector('[data-slide="lead"]');
      if (!lead) return;
      doc.querySelectorAll(".slide").forEach((n) => (n.hidden = n !== lead));
      const values = Object.fromEntries(new FormData($("#settings")));
      lead.querySelector(".copy h1,.copy h2").textContent = previewCN
        ? values.cnTitle
        : values.title;
      if (lead.querySelector(".copy p"))
        lead.querySelector(".copy p").textContent = previewCN
          ? values.cnSubtitle
          : values.subtitle;
      lead.querySelector(".heroimg").src = values.hero;
      if (values.logo)
        doc.querySelector(".bar a").innerHTML =
          '<img class="logo" src="' + e(values.logo) + '" alt="品牌">';
    }
    frame.onload = preview;
    frame.src = root63 + "/preview";
    $("#language").onclick = () => {
      previewCN = !previewCN;
      frame.src = previewCN ? root63 + "/preview-zh" : root63 + "/preview";
      $("#language").textContent = previewCN ? "查看英文版" : "查看中文版";
    };
    $("#settings").oninput = preview;
    $("#settings").onsubmit = guard((ev) => {
      refreshFooter();
      if (!ev.target.reportValidity()) return;
      if (ev.target.elements.extraEmails.value.length > 350)
        throw Error("其他公开邮箱合计不能超过 350 个字符");
      const fields=Object.fromEntries(new FormData(ev.target));
      for(const k of ["title","cnTitle","subtitle","cnSubtitle","seo","about","cnAbout"])
        if(ev.target.elements[k]?.defaultValue===fields[k])fields[k]=db.settings[k];
      return save([fields]);
    });
    $("#resetLogo").onclick = () => {
      $("#settings").elements.logo.value = "";
      $("#resetLogo").closest(".upload").querySelector("img").hidden = true;
      frame.src = frame.src;
    };
    attachUploads();
  }
  $$("[data-toggle]").forEach(
    (el) =>
      (el.onclick = guard(async () => {
        const item = db[tab][Number(el.dataset.toggle)];
        if (
          !confirm(
            (item.active ? "下架" : "发布") +
              "《" +
              (item.cn || item.name) +
              "》？",
          )
        )
          return;
        await api("save", {
          kind: "posts",
          items: [{ ...item, active: !item.active }],
        });
        await load();
        toast(
          item.active
            ? "已下架，记录保留在草稿中"
            : Date.parse(item.publishAt) > Date.now()
              ? "已启用定时发布"
              : "已发布",
        );
      })),
  );
  if ($("#add"))
    $("#add").onclick = () =>
      edit(null, tab === "products" ? $("#filter")?.value : undefined);
  $$("[data-copy]").forEach(
    (b) =>
      (b.onclick = () =>
        edit(
          {
            ...structuredClone(db.products[b.dataset.copy]),
            id: "",
            active: false,
            rank: db.products.length + 1,
          },
          null,
          true,
        )),
  );
  if ($("#batch"))
    $("#batch").onclick = () => {
      const rows = $$("[data-bulk]:checked")
        .filter((x) => x.getClientRects().length)
        .map((x) => db.products[x.dataset.bulk]);
      if (!rows.length || rows.length > 80)
        return toast("请勾选当前列表中 1–80 个产品");
      const f = modal(
        "批量修改 · " + rows.length + " 款",
        `<label>分类${selector("group", { "": "保留原分类", ...Object.fromEntries(Object.entries(db.groups).map(([k, v]) => [k, v[1]])) })}</label><label>状态${selector("status", { "": "保留原状态", publish: "发布", draft: "下架为草稿" })}</label><small class="span">${rows.map((x) => e(x.name)).join(" / ")}</small>`,
        "应用修改",
      );
      f.onsubmit = guard(async () => {
        const g = f.elements.group.value,
          status = f.elements.status.value;
        if (!(g || status)) throw Error("请选择要修改的内容");
        if (confirm("确认更新 " + rows.length + " 款产品？"))
          await save(
            rows.map((x) => ({
              ...x,
              group: g || x.group,
              active: status ? status === "publish" : x.active,
            })),
          );
      });
    };
  if ($("#toCategories"))
    $("#toCategories").onclick = () => $('[data-go="categories"]').click();
  if ($("#export")) {
    if (tab === "leads" && db.role !== "admin") $("#export").remove();
    else
      $("#export").onclick = guard(async () => {
        if (tab === "leads") await api("export-log", {});
        exportCSV();
      });
  }
  if ($("#import")) $("#import").onclick = excel;
  $$("[data-edit]").forEach(
    (el) => (el.onclick = () => edit(db[tab][el.dataset.edit])),
  );
  $$("[data-lead]").forEach(
    (el) =>
      (el.onclick = () => lead(db.leads.find((x) => x.id === el.dataset.lead))),
  );
  if ($("#next")) {
    $("#next").onclick = guard(() => {
      offset += 100;
      return load();
    });
    $("#prev").onclick = guard(() => {
      offset = Math.max(0, offset - 100);
      return load();
    });
  }
  function filter() {
    const keyword = $("#search").value.toLowerCase(),
      v = $("#filter")?.value;
    $$(".record").forEach((el, i) => {
      const item = db[tab][i];
      el.hidden = !(
        JSON.stringify(item).toLowerCase().includes(keyword) &&
        (!v || v === (item.group || item.stage))
      );
    });
  }
  if ($("#search")) $("#search").oninput = filter;
  if ($("#filter")) $("#filter").onchange = filter;
}
load().catch((err) => login(err.message === "请登录后台" ? "" : err.message));
