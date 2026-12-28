// V6.1. Scripts load before manage.js. Resolve its helpers only on interaction.
const brands61 = {
  story: "品牌故事",
  factory: "工厂参观",
  capacity: "生产能力",
  research: "研发能力",
  quality: "品控",
  certificates: "认证",
  oem: "定制合作",
  markets: "市场",
  projects: "案例",
  reviews: "客户评价",
  team: "团队",
  exhibitions: "展会",
  faq: "常见问题",
  technical: "技术支持",
  distributors: "渠道合作",
  "after-sales": "售后服务",
};
function local61(val) {
  if (!val) return "";
  const d = new Date(val);
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
const planned61 = (x) => x.active && Date.parse(x.publishAt) > Date.now();
function productFields61(x) {
  return `<details class="span"><summary>应用场景、安装、包装与服务</summary><p>留空自动隐藏，供货数据请先核实。每项最多 2000 字。</p>${Object.entries(
    {
      benefits: "应用与卖点",
      installation: "安装和尺寸图说明",
      packaging: "包装与运输",
      service: "定制与售后",
    },
  )
    .map(([k, title]) => {
      const cn = "cn" + k[0].toUpperCase() + k.slice(1);
      return (
        text2(k, title + " · 英文", x[k]) + text2(cn, title + " · 中文", x[cn])
      );
    })
    .join("")}</details>`;
}
function postFields61(x) {
  return (
    field(
      "publishAt",
      "定时发布 · 当前电脑时区",
      local61(x.publishAt),
      "datetime-local",
    ) +
    field("author", "作者", x.author) +
    field("topic", "分类标签", x.topic) +
    field("updated", "更新日期", x.updated, "date") +
    field("relatedIds", "关联产品代码 · 英文逗号分隔", x.relatedIds) +
    `<small class="span">勾选「启用发布」后按定时时间自动公开，留空立即发布。展示日期仅用于排序。两个及以上以 ## 空格开头的小标题将生成目录。</small>`
  );
}
const jump61 = (tab, name) =>
  `<button type="button" data-dest="${tab}">${name} ↗</button>`;
function wire61(el) {
  el.querySelectorAll("[data-dest]").forEach(
    (b) => (b.onclick = () => $('[data-go="' + b.dataset.dest + '"]')?.click()),
  );
}
function company61(el, o) {
  const c = o.showcase || {},
    v = o.v3 || {};
  const keys = Object.keys(brands61);
  const chosen = (c.lineup || keys.join(","))
    .split(",")
    .filter((k) => keys.includes(k));
  const order = [...new Set([...chosen, ...keys])];
  el.innerHTML = `<div class="box"><div class="row"><h3>联系信息</h3><a target="_blank" href="/contact">查看联系页 ↗</a></div><p>邮箱、电话及 WhatsApp 在网站设置统一维护。以下资料对外公开，非中文页面使用英文介绍。</p>
 <div class="actions">${jump61("settings", "网站设置")}${jump61("brand", "企业页面")}${jump61("social", "社交链接")}${jump61("policies", "售后政策")}</div></div>
 <form id="company61"><div class="box form">${text2("intro", "联系页英文引言", c.intro)}${text2("introZh", "联系页中文引言", c.introZh)}
 ${Object.entries({
   operator: "公开经营主体 · 英文全称",
   city: "所在城市及国家",
   office: "办公地址 · 建议英文",
   hours: "工作时间和时区",
   support: "售后邮箱",
   languages: "可服务语言",
   region: "服务地区",
   reply: "可承诺的响应时间",
 })
   .map(([k, t]) =>
     field(k, t, c[k], k === "support" ? "email" : "text", 'maxlength="150"'),
   )
   .join("")}</div>
 <div class="box"><div class="row"><h3>关于我们 · 展示卡片</h3><a href="/about" target="_blank">查看页面 ↗</a></div><small>在「品牌与市场」维护真实信息和图片。先选卡片，再发布对应语言或英文页面。取消展示不会删除页面或原有目录链接。</small>
 <div id="lineup61">${order
   .map(
     (k) =>
       `<div class="row d61order"><label class="check"><input type="checkbox" data-item="${k}" ${chosen.includes(k) && !c.hideCompany ? "checked" : ""}>${brands61[k]}</label><small>${
         Object.entries(v.pages || {})
           .filter(([slug, p]) => p.on && slug.endsWith("/" + k))
           .map(([key]) => e(key.split("/")[0]))
           .join(" / ") || "未发布"
       }</small><button type="button">↑ 上移</button></div>`,
   )
   .join("")}</div>
 <button class="btn">保存并发布</button></div></form>`;
  wire61(el);
  el.querySelectorAll(".d61order button").forEach(
    (b) =>
      (b.onclick = () => {
        const box = b.parentElement;
        box.previousElementSibling?.before(box);
      }),
  );
  $("#company61").onsubmit = guard(async (ev) => {
    const c = Object.fromEntries(new FormData(ev.target));
    const keys = $$("[data-item]:checked").map((n) => n.dataset.item);
    c.hideCompany = !keys.length;
    c.lineup = keys.join(",");
    await publish({ ...o, showcase: c });
  });
}
const templates61 = {
  warranty: [
    "Limited Warranty",
    "## Coverage",
    "Products and territories covered",
    "Warranty period and start date",
    "## Claims",
    "Evidence required and service contact",
    "Remedy, exclusions and any non-excludable rights",
  ],
  returns: [
    "Returns & RMA",
    "## Requesting a return",
    "Eligibility and time limits",
    "Contact and return authorization process",
    "## Shipping and resolution",
    "Packing, freight responsibilities and service location",
    "Inspection and credit, repair or replacement timing",
  ],
  shipping: [
    "Shipping & Delivery",
    "## Before dispatch",
    "Production lead time and confirmation process",
    "Shipping documents and packing",
    "## Delivery",
    "Agreed delivery terms, duties and insurance",
    "Transit damage reporting steps",
  ],
  support: [
    "Technical Support",
    "## Contact",
    "Support hours, time zone and contact details",
    "## Prepare your request",
    "Model, issue and acceptable non-confidential supporting information",
    "Escalation and response process",
  ],
  terms: [
    "Terms of Use",
    "Site operator and scope",
    "Intellectual property and permitted uses",
    "Quotation process and relationship to signed sales contracts",
    "Liability, applicable law and dispute resolution after review",
  ],
  cookies: [
    "Cookies & Storage",
    "Necessary storage and duration",
    "Optional analytics and marketing providers actually enabled",
    "How to withdraw consent and contact the operator",
  ],
  legal: [
    "Legal Notice",
    "Registered operator, address and business registration details",
    "Authorized representative and contact information",
    "Applicable market-specific disclosures",
  ],
  copyright: [
    "Copyright",
    "Rights holder and licensed third-party material",
    "Permitted use and removal request channel",
  ],
};
function templatesUI61() {
  const form = $("#pages3");
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "载入售后或条款英文提纲";
  form.before(btn);
  btn.onclick = () => {
    const f = form.elements,
      t = templates61[f.slug.value];
    if (!t)
      return toast(
        "请先选择保修、退换、运输、售后、使用条款、Cookie、法律声明或知识产权栏目",
      );
    if (f.body.value && !confirm("替换当前表单文字？保存前不影响前台。"))
      return;
    if (db.options.v3?.pages?.["en/" + f.slug.value]?.on)
      return toast("已有上线英文版本，请先另存正文，避免覆盖");
    f.code.value = "en";
    f.code.onchange();
    f.on.checked = false;
    f.title.value = t[0];
    f.body.value = t
      .slice(1)
      .map((s) => (s.startsWith("## ") ? s : "[[ " + s + " ]]"))
      .join("\n");
    toast("已载入英文提纲，需逐项填写并审核后发布");
  };
}
function audit61(el) {
  const live = db.products.filter((x) => x.active);
  const norm = (s) =>
    String(s || "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ");
  const groups = new Map();
  for (const p of live) {
    const t = norm(p.text);
    groups.set(t, (groups.get(t) || 0) + 1);
  }
  const rows = live
    .map((p) => {
      const a = [],
        spec = p.specs?.trim() || "",
        t = norm(p.text);
      if (!spec) a.push("无专属参数");
      else if (spec.split("\n").length < 3) a.push("核实关键参数");
      if (!t || groups.get(t) > 1) a.push(t ? "正文重复" : "缺介绍");
      if (!p.faq?.includes("|")) a.push("缺专属问答");
      if (!p.gallery?.length) a.push("补细节图");
      if (!p.installation && !p.packaging) a.push("核实安装或包装");
      if (
        /[\u4e00-\u9fff]/.test(
          p.text +
            " " +
            p.name +
            " " +
            spec
              .split("\n")
              .map((x) => x.split("|")[2])
              .join(" "),
        )
      )
        a.push("英文混入中文");
      const missing = ["de", "fr", "es", "zh"].filter(
        (k) =>
          !p[k] || !(k === "zh" ? p.cn : p[k + "Name"]) || norm(p[k]) === t,
      );
      if (missing.length) a.push("翻译 " + missing.join("/"));
      const key = db.options.seoPages?.["/product/" + p.id]?.focus;
      if (!key) a.push("未设主关键词");
      else if (!norm(p.name + " " + p.text).includes(norm(key)))
        a.push("人工核实关键词匹配");
      const pct = Math.round((100 * (8 - a.length)) / 8);
      return { p, a, pct };
    })
    .sort((a, b) => a.pct - b.pct);
  const links = new Set(db.menuPaths),
    broken = new Set();
  const check = (url) => {
    if (!url || !url.startsWith("/")) return;
    const path = url.split(/[?#]/)[0];
    if (
      !links.has(path) &&
      !path.startsWith("/p/") &&
      !/^\/(de|es|fr|zh)\//.test(path)
    )
      broken.add(url);
  };
  for (const root of db.options.topMenu || [])
    for (const x of [root, ...root.children]) if (!x.hidden) check(x.url);
  for (const p of [...db.posts, ...db.news])
    if (p.active && !planned61(p))
      for (const id of (p.relatedIds || "").split(/[, ]+/).filter(Boolean))
        check("/product/" + id);
  el.innerHTML = `<div class="box"><h3>产品内容核查 · ${live.length} 款已公开</h3><p>每款按 8 项资料完整度等权计分，涵盖参数、介绍、问答、图库、服务说明、英文、翻译及关键词。分数不代表搜索排名。无对应资料时按实际情况处理。</p>
 <p>${rows.filter((r) => r.a.includes("正文重复")).length} 款共用正文　·　${live.filter((p) => !p.specs).length} 款未填参数　·　${live.filter((p) => p.faq).length} 款有问答</p>
 <small>自定义导航及文章产品代码核查，跳过外链、语言前缀和短链接。${broken.size ? "待确认 " + e([...broken].join(" / ")) : "未发现失效的标准路径"}</small><div class="actions">${jump61("keywords", "关键词优化")}${jump61("seo", "SEO 与 GEO")}${jump61("navigation", "导航")}</div></div>
 <div class="box"><input type="search" id="find61" placeholder="输入型号、分类或缺失项目"><div id="res61"></div></div>`;
  wire61(el);
  const draw = () => {
    const term = norm($("#find61").value);
    $("#res61").innerHTML =
      rows
        .filter(({ p, a }) =>
          norm(
            [p.id, p.name, p.cn, db.groups[p.group][1], ...a].join(" "),
          ).includes(term),
        )
        .map(
          ({ p, a, pct }) =>
            `<div class="d61item"><b>${pct}%</b><div><strong>${e(p.cn || p.name)}</strong><small>${e(a.join(" · ") || "基础字段齐全，请复核真实性")}</small></div><button data-openproduct="${e(p.id)}">编辑</button></div>`,
        )
        .join("") || "暂无匹配产品";
    el.querySelectorAll("[data-openproduct]").forEach(
      (b) =>
        (b.onclick = () => {
          const p = db.products.find((x) => x.id === b.dataset.openproduct);
          tab = "products";
          show();
          edit(p);
        }),
    );
  };
  $("#find61").oninput = draw;
  draw();
}
async function launch61(el, o) {
  const [x, g, live] = await Promise.all([
    api("launch"),
    api("guard"),
    api("dispatch"),
  ]);
  if (!el.isConnected || tab !== "launch") return;
  const v = o.v3 || {},
    job = (k) => x.jobs.find((j) => j.key === k);
  const recent = (k, h) =>
    job(k) &&
    Date.now() - Date.parse(job(k).at) < h * 3600000 &&
    !job(k).detail.startsWith("FAILED");
  const pub = (k) => !!v.pages?.["en/" + k]?.on;
  const open = x.leads.late,
    missing = [
      "privacy",
      "cookies",
      "warranty",
      "returns",
      "shipping",
      "support",
    ].filter((k) => !pub(k));
  const list = [
    [
      "数据库连接",
      true,
      "已读取当前数据库。请核对是否为预期的生产库。",
      "backup",
    ],
    [
      "正式网址",
      x.domain,
      x.canonical || "SITE_ORIGIN 未设置或格式不正确",
      "guide",
    ],
    [
      "企业身份",
      !!o.showcase?.operator && !!o.showcase?.city,
      "核对公开的公司名称与所在城市",
      "company61",
    ],
    [
      "公开联系方式",
      !!db.settings.email,
      db.settings.email || "先填写对外业务邮箱",
      "settings",
    ],
    [
      "询盘通知配置",
      g.mail,
      ["API 密钥", "发件人", "通知收件人"]
        .filter((_, i) => ![x.key, x.from, x.to][i])
        .join("、") || "已填写。请用测试邮件和真实询盘确认收件。",
      "security",
    ],
    [
      "收件箱验证",
      !!live.verified && g.mail,
      live.verified
        ? "验证时间 " + live.verified + "，请另测前台实际收件"
        : "请从上线工作台发送测试询盘并填写邮箱验证码",
      "workbench",
    ],
    [
      "通知异常",
      !x.queue.failed,
      "自动发送失败 " + x.queue.failed + " 条，请核对收件后再手动重发",
      "leads",
    ],
    [
      "邮件重试任务",
      g.mail &&
        !!recent("mail-retry", 1) &&
        (!live.worker ||
          (live.worker.active &&
            Date.parse(live.beat?.at) >= Date.parse(live.worker.since))),
      job("mail-retry")
        ? job("mail-retry").at + " " + job("mail-retry").detail
        : "暂无执行记录，请在上线工作台核对自动重试",
      "workbench",
    ],
    [
      "未处理询盘",
      open === 0,
      open + " 条待处理超过 24 小时，历史未配置通知 " + x.leads.silent + " 条",
      "leads",
    ],
    [
      "管理员动态验证",
      g.members.filter((m) => m.role === "admin").every((m) => m.mfa),
      "检查恢复方式及员工账号",
      "security",
    ],
    [
      "询盘与登录人机验证",
      g.turnstile && g.loginCheck,
      g.turnstile
        ? "询盘密钥齐全，登录验证" + (g.loginCheck ? "已开" : "未开")
        : "未配齐 Turnstile",
      "security",
    ],
    [
      "私有文件",
      !g.queue.length && (!g.active || g.mode === "scan"),
      (g.active
        ? g.mode === "scan"
          ? "已绑定扫描服务，需实测"
          : "基础检查，无病毒扫描"
        : "暂停接收新附件") +
        " · 隔离队列 " +
        g.queue.length +
        " 条（最多显示 50）",
      "security",
    ],
    [
      "自动归档",
      !!recent("backup", 36),
      job("backup")
        ? job("backup").at + " " + job("backup").detail
        : "暂无归档记录",
      "backup",
    ],
    [
      "工厂实景及证书",
      ["factory", "certificate"].every((kind) =>
        o.work62?.gallery?.some(
          (a) =>
            a.kind === kind &&
            a.on &&
            a.rights &&
            (!a.expiry || a.expiry >= new Date().toISOString().slice(0, 10)),
        ),
      ),
      "只发布已授权的有效资料。没有适用证书可留空。",
      "workbench",
    ],
    [
      "配件规格",
      !db.products.some(
        (p) => p.active && p.group === "gear" && !p.specs?.trim(),
      ),
      "公开且缺少参数的配件 " +
        db.products.filter(
          (p) => p.active && p.group === "gear" && !p.specs?.trim(),
        ).length +
        " 款",
      "workbench",
    ],
    [
      "公司资料",
      Object.keys(v.pages || {}).some(
        (k) =>
          /^en\/(factory|capacity|story|projects|quality)$/.test(k) &&
          v.pages[k].on,
      ),
      "核实英文企业资料和授权照片",
      "brand",
    ],
    [
      "隐私与服务",
      !missing.length && !!v.controller && !!v.privacyEmail,
      (missing.length ? "英文待补 " + missing.join(", ") : "英文页面已发布") +
        "，请另核对主体、邮箱和适用市场",
      "policies",
    ],
    [
      "站点验证",
      !!v.searchCode,
      v.searchCode
        ? "已填 Google 验证码，实际验证状态需查看平台"
        : "可选，也可使用 DNS 验证",
      "marketing",
    ],
  ];
  const n = list.filter((v) => v[1]).length;
  el.innerHTML = `<div class="box d61head"><small>DINBYE　 /　上线检查　·　6.4.0</small><h3>${n} / ${list.length} 项符合建议条件</h3><progress value="${n}" max="${list.length}"></progress><p>检查当前环境　${e(x.site)}。配置存在不等同于服务可用，按业务选择可选项。</p><button id="again61">重新检查</button></div>
 <div class="box"><h3>业务通知记录 · V6.1 新询盘</h3><div class="sMetrics">${[
   ["服务商已接受", x.queue.accepted],
   ["待处理或重试", x.queue.waiting],
   ["失败待核对", x.queue.failed],
   ["超 24 小时未处理", open],
 ]
   .map(([k, v]) => `<div><b>${Number(v || 0)}</b><small>${k}</small></div>`)
   .join(
     "",
   )}</div>${jump61("leads", "核对询盘")} ${jump61("audit61", "产品资料核查")}</div>
 <div class="box">${list.map(([label, ok, msg, dest]) => `<div class="d61item"><b class="${ok ? "sGood" : "sWarn"}">${ok ? "符合" : "核对"}</b><div><strong>${e(label)}</strong><small>${e(msg)}</small></div>${jump61(dest, "查看")}</div>`).join("")}</div>
 <div class="box"><h3>人工验收</h3><p>在正式域名用手机和电脑各提交一次测试询盘。核对产品尺寸、编号、入库、销售收件和回复地址。检查域名证书、管理员双重验证、备份恢复、隐私说明、售后承诺和图片授权。</p>${jump61("guide", "域名与邮箱")} ${jump61("privacy", "隐私中心")}</div>`;
  wire61(el);
  $("#again61").onclick = guard(() => launch61(el, o));
}
function domain61(el) {
  el.innerHTML = `<div class="box"><h3>配置向导 · 1 / 域名</h3><p>域名注册并在原 Pages 项目绑定后，填入选定的公开主机名。此工具生成配置示例，不修改 DNS、账号或密钥。</p>
 <form id="domain61" class="form"><label>正式主机名<input name="host" placeholder="www.example.com" required></label><label>系统通知邮箱<input name="to" type="email" required value="${e(db.settings.email)}"></label><button class="btn">生成配置</button></form>
 <div id="domainResult"></div></div>
 <div class="box"><h3>2 / Cloudflare Production</h3><p>在 Custom domains 添加域名。等待 HTTPS 正常后再统一旧地址和 www 跳转。保留 DB、FILES 和原密钥。把新主机名加入 Turnstile。使用管理专用域名时核对 ADMIN_HOSTS 与 Access。</p><h3>3 / 邮件</h3><p>先开通可收件的企业邮箱，按照服务商生成的记录配置 MX、SPF、DKIM、DMARC。在 Resend 验证发件域名。生产环境使用 Secret 保存 RESEND_API_KEY，发件人使用 MAIL_FROM，系统通知使用 MAIL_TO。询盘默认只发给 info@dinbyedisplay.com，请在上线工作台验证。新站优先使用上线工作台的独立定时任务，旧维护 Worker 不要重复开启 RETRY_MAIL。不要将密钥写入网站表单或 GitHub。</p>
 <h3>4 / 验收</h3><p>重新部署后到安全设置发测试邮件。用自己的外部邮箱进行一次询盘，确认销售实际收到邮件。到 Search Console 核对正式站点地图和主推产品页。</p>${jump61("security", "安全设置")} ${jump61("launch", "上线检查")}</div>`;
  wire61(el);
  $("#domain61").onsubmit = guard((ev) => {
    const { host, to } = Object.fromEntries(new FormData(ev.target)),
      name = host.toLowerCase().trim();
    if (
      name.length > 253 ||
      !/^([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(name)
    )
      throw Error("请只填写域名，不要输入协议或路径");
    const root = name.replace(/^www\./, "");
    $("#domainResult").innerHTML =
      `<pre class="guide61">SITE_ORIGIN = https://${e(name)}
MAIL_TO = ${e(to)}
MAIL_FROM = quotes@notify.${e(root)}</pre><small>发件人仅为示例，需换成已验证的地址。</small><p>站点地图　https://${e(name)}/sitemap.xml</p>`;
  });
}
