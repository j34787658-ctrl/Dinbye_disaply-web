const panels2 = {
  monitor: "安全监控中心",
  workbench: "上线工作台",
  launch: "上线检查中心",
  guide: "域名与邮箱",
  company61: "企业与联系",
  audit61: "产品资料核查",
  categories: "产品分类",
  standalone: "独立页面",
  navigation: "顶部导航",
  layout: "页面布局",
  social: "页脚社交链接",
  keywords: "关键词优化",
  privacy: "隐私中心",
  policies: "政策管理",
  security: "安全设置",
  brand: "品牌与市场",
  assets: "素材与菜单",
  marketing: "渠道与 SEO 检查",
  canvas: "前台编辑",
  builder: "可视化装修",
  seo: "SEO 与 GEO",
  library: "下载中心",
  inbox: "在线客服",
  crm: "客户与待办",
  insights: "访问分析",
  backup: "备份与恢复",
  team: "权限与服务",
};
const scopes = {
  admin: Object.keys(panels2),
  editor: [
    "audit61",
    "categories",
    "standalone",
    "navigation",
    "layout",
    "social",
    "keywords",
    "canvas",
    "builder",
    "seo",
    "library",
    "insights",
  ],
  sales: ["crm", "insights"],
  support: ["inbox"],
};
const accessible = (k) =>
  scopes[db.role].includes(k) ||
  k === "home" ||
  (["admin", "editor"].includes(db.role) &&
    ["products", "posts", "news", "settings"].includes(k)) ||
  (["admin", "sales"].includes(db.role) && k === "leads");
const text2 = (name, title, value, rows = 3) =>
  `<label class="span">${title}<textarea name="${name}" rows="${rows}">${e(value)}</textarea></label>`;
function selector(name, list, selected = "") {
  return `<select name="${name}">${Object.entries(list)
    .map(
      ([k, v]) =>
        `<option value="${e(k)}" ${selected === k ? "selected" : ""}>${e(v)}</option>`,
    )
    .join("")}</select>`;
}
const languages = {
  en: "英语",
  zh: "简体中文",
  de: "德语",
  fr: "法语",
  es: "西班牙语",
};
function extraEdit(x, prod) {
  return `<div class="span formats"><b>图文排版</b><button type="button" data-format="## ">小标题</button><button type="button" data-format="**">粗体</button><button type="button" data-format="__">斜体</button><button type="button" data-format="- ">列表</button><button type="button" data-format="link">链接</button><button type="button" data-format="view">预览</button></div>
 <div class="span rich" id="richPreview" hidden></div>
 ${prod ? `<details class="span" open><summary>相册、视频与常见问题</summary><div id="gallery"></div><input type="file" id="galleryUpload" accept="image/png,image/jpeg,image/webp" multiple>${field("video", "视频地址 · HTTPS MP4 / YouTube 隐私嵌入 / Vimeo 嵌入", x.video)}${text2("faq", "FAQ · 每行 英文问题|英文回答|中文问题|中文回答", x.faq)}</details>` : ""}
 <details class="span"><summary>德语 / 法语 / 西班牙语</summary>${["de", "fr", "es"].map((k) => field(k + "Name", languages[k] + "标题", x[k + "Name"]) + text2(k, languages[k] + "正文", x[k])).join("")}</details>
 ${db.features.ai ? `<div class="span actions">${selector("targetLang", { de: "德语", fr: "法语", es: "西班牙语", zh: "中文" })}<button type="button" id="translate">翻译英文标题及正文</button>${prod ? "" : '<button type="button" id="writer">撰写英文指南</button>'}</div>` : ""}`;
}
function initEdit(form, x, prod) {
  let focus = form.elements.text;
  form.querySelectorAll("textarea").forEach((el) => {
    if (["text", "zh", "fr", "de", "es"].includes(el.name))
      el.onfocus = () => (focus = el);
  });
  form.querySelectorAll("[data-format]").forEach(
    (b) =>
      (b.onclick = () => {
        const key = b.dataset.format,
          sel =
            focus.value.slice(focus.selectionStart, focus.selectionEnd) ||
            "Text";
        if (key === "view") {
          const div = $("#richPreview");
          div.hidden = !div.hidden;
          div.innerHTML = focus.value
            .split("\n")
            .map((l) => {
              const tag = l.startsWith("## ")
                ? "h3"
                : l.startsWith("- ")
                  ? "li"
                  : "p";
              return (
                "<" +
                tag +
                ">" +
                e(l.replace(/^(## |- )/, ""))
                  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
                  .replace(/__(.+?)__/g, "<em>$1</em>")
                  .replace(
                    /\[([^\]]+)\]\((https:\/\/[^\s)]+)\)/g,
                    '<a href="$2" target="_blank" rel="noopener">$1</a>',
                  ) +
                "</" +
                tag +
                ">"
              );
            })
            .join("");
          return;
        }
        focus.setRangeText(
          key === "link"
            ? "[" + sel + "](https://example.com)"
            : key.endsWith(" ")
              ? "\n" + key + sel
              : key + sel + key,
          focus.selectionStart,
          focus.selectionEnd,
          "end",
        );
        focus.focus();
      }),
  );
  form.galleryValues = [...(x.gallery || [])];
  if (prod) {
    const a = form.galleryValues;
    const repaint = () => {
      $("#gallery").innerHTML = a
        .map(
          (url, i) =>
            `<div><img src="${e(url)}"><button type="button" data-shift="${i}">前移</button><button type="button" data-drop="${i}">删除</button></div>`,
        )
        .join("");
      $$("[data-drop]").forEach(
        (b) =>
          (b.onclick = () => {
            a.splice(+b.dataset.drop, 1);
            repaint();
          }),
      );
      $$("[data-shift]").forEach(
        (b) =>
          (b.onclick = () => {
            const i = +b.dataset.shift;
            if (i) a.splice(i - 1, 0, ...a.splice(i, 1));
            repaint();
          }),
      );
    };
    repaint();
    $("#galleryUpload").onchange = guard(async (ev) => {
      if (a.length + ev.target.files.length > 12) throw Error("最多 12 张附图");
      form.querySelector(".btn").disabled = true;
      try {
        for (const file of ev.target.files) {
          const fd = new FormData();
          fd.append("file", file);
          a.push((await api("upload", fd)).image);
          repaint();
        }
      } finally {
        form.querySelector(".btn").disabled = false;
      }
    });
  }
  const f = form.elements;
  if ($("#translate"))
    $("#translate").onclick = guard(async () => {
      const lang = f.targetLang.value,
        title = f[lang === "zh" ? "cn" : lang + "Name"];
      if ((f[lang].value || title.value) && !confirm("替换现有翻译？")) return;
      const res = await api("ai", {
        mode: "translate",
        lang,
        text: f.name.value + "\n" + f.text.value,
      });
      const [head, ...rest] = res.text.trim().split("\n");
      title.value = head;
      f[lang].value = rest.join("\n").trim();
      toast("草稿已生成，核对后再保存");
    });
  if ($("#writer"))
    $("#writer").onclick = guard(async () => {
      if (f.text.value && !confirm("覆盖英文正文？")) return;
      f.text.value = (
        await api("ai", {
          mode: "article",
          text: f.name.value + "\n" + f.text.value,
        })
      ).text;
    });
}
function extendLead(x) {
  const team = Object.fromEntries(
    [...db.owners, x.owner || "管理员"].map((k) => [k, k]),
  );
  return `<div class="span"><b>${e({ sample: "申请样品", meeting: "预约会议", distributor: "经销商合作", catalog: "索取目录", support: "技术支持" }[x.intent] || "询价")} · ${e(x.priority || "—")} · ${e(x.schedule || "")}</b><br>${(x.items || []).map((o) => `<div class="row"><b>${e(o.product)} ${e(o.size)}${o.size ? "″" : ""}</b>× ${e(o.qty)}</div>`).join("")}<small>来源 · ${e(x.source || "—")}　入口 · ${e(x.page || "—")}</small></div><label>负责人${selector("owner", team, x.owner)}</label>${field("due", "下次跟进", x.due, "date", "required")}<label class="check"><input type="checkbox" name="done" ${x.done ? "checked" : ""}> 本次待办已完成</label>${db.role === "admin" && (db.features.crm || db.features.mail) ? '<button type="button" id="resend">重新发送通知</button>' : ""}`;
}
function downloadJSON(o, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(o)], { type: "application/json" }),
  );
  a.download = name + "-" + new Date().toISOString().slice(0, 10) + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
async function publish(o) {
  await api("save", {
    kind: "options",
    items: [o],
    settingsVersion: db.settingsVersion,
  });
  await load();
  toast("设置已发布");
}
function builder(el, o) {
  const blocks = {
    hero: "首页轮播",
    categories: "分类入口",
    featured: "精选产品",
    industries: "行业方案",
    articles: "文章中心",
    news: "行业新闻",
    cta: "联系横幅",
    banner: "自定义图文",
  };
  for (const [i, x] of (o.visual?.layouts?.["/"] || []).entries())
    if (x.id.startsWith("b-"))
      blocks[x.id] =
        "扩展 " +
        (i + 1) +
        " · " +
        ({
          split: "图文",
          text: "文本",
          picture: "大图",
          gallery: "图集",
          catalog: "产品",
          stories: "文章",
          press: "新闻",
          action: "横幅",
          faq: "问答",
        }[x.type] || "模块");
  if (
    !o.newsConfigured &&
    !o.visual?.layouts?.["/"] &&
    !o.modules.includes("news")
  )
    o.modules.splice(
      o.modules.includes("cta") ? o.modules.indexOf("cta") : o.modules.length,
      0,
      "news",
    );
  const order = [...new Set([...o.modules, ...Object.keys(blocks)])];
  el.innerHTML = `<div class="box journalHead"><strong>新增图文、相册、产品和新闻模块</strong><a href="${root63}/edit?panel=layout" class="btn small">进入页面布局 →</a></div><div class="designer"><div class="box"><div class="row"><h3>页面结构</h3><small>拖动或点箭头排序</small></div><div id="blocks">${order.map((k) => `<div draggable="true" data-key="${k}"><span>⠿</span><label><input type="checkbox" ${o.modules.includes(k) ? "checked" : ""}> ${blocks[k]}</label><button data-up>↑</button><button data-down>↓</button></div>`).join("")}</div><div class="row">主题色 <input type="color" id="color" value="${o.accent}"></div><label>图片圆角<input type="range" min="0" max="36" value="${o.radius}" id="radius"></label><label>桌面产品列数${selector("columns", { 2: 2, 3: 3, 4: 4 }, String(o.columns))}</label></div><div class="box"><div class="row"><h3>实时预览</h3><small>仅保存后生效</small></div><div id="stage"><iframe title="装修预览" src="${root63}/preview"></iframe></div></div></div>
 <form id="profile" class="box form">${text2("banner", "自定义模块 · 英文，支持 ## 标题和 - 列表", o.banner)}${text2("bannerCn", "自定义模块 · 中文", o.bannerCn)}<h3 class="span">公司与服务 · 显示在关于页面</h3>${[
   ["company", "公司全称"],
   ["address", "地址"],
   ["oem", "OEM / ODM 服务"],
   ["warranty", "售后政策"],
   ["certs", "资质与认证"],
   ["privacy", "隐私声明 · 英文"],
   ["privacyCn", "隐私声明 · 中文"],
 ]
   .map(([k, title]) => text2(k, title, o[k], 2))
   .join("")}${["de", "fr", "es"]
   .map(
     (code) =>
       `<details class="span"><summary>${languages[code]} · 自定义文案，留空使用内置文案</summary>${[
         ["Title", "首页标题"],
         ["Subtitle", "首页副标题"],
         ["About", "关于我们"],
         ["Banner", "自定义模块"],
         ["Privacy", "隐私声明"],
       ]
         .map(([key, title]) =>
           text2(code + key, title, o[code + key], key === "Title" ? 1 : 3),
         )
         .join("")}</details>`,
   )
   .join("")}<button class="span btn">发布页面</button></form>`;
  const frame = $("#stage iframe"),
    holder = $("#blocks");
  function update() {
    const doc = frame.contentDocument;
    o.newsConfigured = true;
    o.modules = $$("[data-key]")
      .filter((x) => x.querySelector("input").checked)
      .map((x) => x.dataset.key);
    o.accent = $("#color").value;
    o.columns = +$("[name=columns]").value;
    o.radius = +$("#radius").value;
    if (!doc?.querySelector("main")) return;
    const root = doc.documentElement.style;
    root.setProperty("--orange", o.accent);
    root.setProperty("--cols", o.columns);
    root.setProperty("--round", o.radius + "px");
    doc
      .querySelectorAll("[data-block]")
      .forEach((node) => (node.hidden = true));
    for (const k of o.modules) {
      const node = doc.querySelector('[data-block="' + k + '"]');
      if (!node) continue;
      node.hidden = false;
      doc.querySelector("main").append(node);
      if (k === "banner")
        node.textContent = $("[name=banner]").value || "Custom section";
    }
  }
  let dragging;
  $$("[data-key]").forEach((n) => {
    n.ondragstart = () => (dragging = n);
    n.ondragover = (e) => e.preventDefault();
    n.ondrop = (e) => {
      e.preventDefault();
      if (dragging && n !== dragging) {
        if (
          [...holder.children].indexOf(dragging) <
          [...holder.children].indexOf(n)
        )
          n.after(dragging);
        else n.before(dragging);
      }
      update();
    };
    n.querySelector("[data-up]").onclick = () => {
      n.previousElementSibling?.before(n);
      update();
    };
    n.querySelector("[data-down]").onclick = () => {
      n.nextElementSibling?.after(n);
      update();
    };
  });
  frame.onload = update;
  const obs = new ResizeObserver(() => {
    if (!frame.isConnected) {
      obs.disconnect();
      return;
    }
    const scale = frame.parentElement.clientWidth / 1280;
    frame.style.transform = "scale(" + scale + ")";
    frame.height = Math.ceil(540 / scale);
  });
  obs.observe(frame.parentElement);
  el.oninput = update;
  $("#profile").onsubmit = guard((ev) => {
    update();
    return publish({ ...o, ...Object.fromEntries(new FormData(ev.target)) });
  });
}
function searchChannel(value) {
  const k = String(value || "")
    .toLowerCase()
    .replace(/^www\./, "");
  const groups = [
    ["AI · ChatGPT", /^(chatgpt|chatgpt\.com|chat\.openai\.com|openai\.com)$/],
    ["AI · Perplexity", /^(perplexity|perplexity\.ai)$/],
    ["AI · Claude", /^(claude|claude\.ai)$/],
    ["AI · Gemini", /^(gemini|gemini\.google\.com)$/],
    ["AI · Copilot", /^(copilot|copilot\.microsoft\.com)$/],
    ["AI · DeepSeek", /^(deepseek|chat\.deepseek\.com)$/],
    ["Google", /^(google|google\.[a-z]{2,3}(\.[a-z]{2})?)$/],
    ["Bing", /^(bing|bing\.com|cn\.bing\.com)$/],
    ["DuckDuckGo", /^(duckduckgo|duckduckgo\.com)$/],
    ["百度", /^(baidu|baidu\.com|m\.baidu\.com)$/],
  ];
  return groups.find(([, re]) => re.test(k))?.[0];
}
function searchStats(rows) {
  const channels = new Map();
  for (const [source, n] of rows) {
    const label = searchChannel(source);
    if (label) channels.set(label, (channels.get(label) || 0) + Number(n));
  }
  return [...channels].sort((a, b) => b[1] - a[1]);
}
function seoPanel(el, o) {
  el.innerHTML = `<div class="box"><div class="row"><h3>SEO 与生成式搜索</h3><div class="actions"><a target="_blank" href="/sitemap.xml">站点地图 ↗</a> <a target="_blank" href="/robots.txt">抓取规则 ↗</a></div></div><p id="seoTraffic">正在读取渠道数据…</p><small>近 30 天经许可的浏览次数，按来源域名或 UTM 识别。无法据此确认自然排名、引用或未带来源的访问。</small></div>
 <form id="seoform" class="box form"><label>页面${selector("route", Object.fromEntries(db.links.map((k) => [k, k])))}</label><label>语言${selector("language", languages)}</label>
 ${field("title", "搜索结果标题", "", "text", 'maxlength="150"')}${field("slug", "自定义网址末段 · 可留空", "", "text", 'maxlength="80" pattern="[a-z0-9][a-z0-9\\-]*"')}
 ${text2("desc", "搜索描述 · 留空自动生成", "", 3)}
 <div class="span snippet"><small></small><h3></h3><p></p><div id="seoLengths"></div></div>
 <div class="span"><b>GEO · 买家问答</b><p>每种语言可单独添加一组公开问答。建议用一两句话回答买家问题，写清型号、单位和适用条件。只填写已确认的资料。</p></div>
 <label class="span">客户常搜的问题<input name="question" maxlength="160" placeholder="例如，75 英寸 V100 的安装孔距是多少？"></label>
 ${text2("answer", "简短答案 · 将显示在正文末尾，留空可关闭", "", 4)}
 <label class="span check"><input name="noindex" type="checkbox">不建议搜索引擎收录此语言页面，并从站点地图移除</label>
 <small class="span">原始网址会自动 301 跳转到 /p/短名称。改名会保留最近 12 个旧短名并自动跳转。隐藏收录不能保护私密资料。</small>
 <button class="btn span">保存并发布</button></form>
 <div class="box"><div class="row"><h3>当前已发布页面检查</h3><a id="seoLive" target="_blank">打开前台 ↗</a></div><div id="seoAudit" role="status"></div></div>`;
  const form = el.querySelector("#seoform"),
    f = form.elements,
    pre = () => (f.language.value === "en" ? "" : "/" + f.language.value),
    key = () => pre() + f.route.value;
  const at = (s) => el.querySelector(s);
  let saved = {},
    seq = 0;
  f.desc.maxLength = 350;
  f.answer.maxLength = 800;
  api("insights")
    .then(({ results }) => {
      const list = searchStats(
        results
          .filter((x) => x.dimension === "source")
          .map((x) => [x.label, x.n]),
      );
      if (at("#seoTraffic"))
        at("#seoTraffic").textContent =
          list.map(([name, n]) => name + "  " + n).join("   /   ") ||
          "暂无可识别的搜索或 AI 渠道访问";
    })
    .catch(() => {
      if (at("#seoTraffic"))
        at("#seoTraffic").textContent = "渠道统计暂时不可用";
    });
  function preview() {
    const name = f.title.value.trim() || saved.title || "自动使用页面标题",
      description =
        f.desc.value.trim() ||
        f.answer.value.trim().slice(0, 170) ||
        saved.desc ||
        "自动使用页面摘要";
    at(".snippet small").textContent =
      (saved.host || location.origin) +
      (f.slug.value ? pre() + "/p/" + f.slug.value : key());
    at(".snippet h3").textContent = name;
    at(".snippet p").textContent = description;
    at("#seoLengths").textContent =
      `标题 ${name.length} 字符  ·  描述 ${description.length} 字符  ·  ${f.noindex.checked ? "不收录" : "结果样式仅供参考"}`;
    f.answer.required = !!f.question.value.trim();
  }
  async function populate() {
    const current = ++seq,
      val = o.seoPages[key()] || {};
    for (const k of ["title", "slug", "desc", "question", "answer"])
      f[k].value = val[k] || "";
    f.noindex.checked = !!val.noindex;
    const path = val.slug ? pre() + "/p/" + val.slug : key();
    saved = {};
    preview();
    at("#seoLive").href = path;
    const audit = at("#seoAudit");
    audit.textContent = "正在检查页面…";
    try {
      const res = await fetch(path, { cache: "no-store" });
      if (!res.ok) throw Error();
      const html = await res.text();
      if (current !== seq || !el.isConnected) return;
      const temp = document.createElement("template");
      // Never execute the public scripts, request images, or attach the fetched markup.
      temp.innerHTML = html.slice(0, html.indexOf("</head>"));
      const root = temp.content,
        content = (q) => root.querySelector(q)?.getAttribute("content") || "",
        canonical = root
          .querySelector("link[rel=canonical]")
          ?.getAttribute("href");
      const graph =
        JSON.parse(
          root.querySelector('script[type="application/ld+json"]')
            ?.textContent || "{}",
        )["@graph"] || [];
      const types = graph.map((x) => x["@type"]).join(" · ");
      const h1 = (html.match(/<h1[\s>]/gi) || []).length;
      const index = !content('[name="robots"]').includes("noindex"),
        alternates = root.querySelectorAll("link[hreflang]").length;
      saved = {
        host: canonical ? new URL(canonical).origin : location.origin,
        title: root.querySelector("title")?.textContent,
        desc: content('[name="description"]'),
      };
      const report = [
        ["收录指令", index ? "允许收录" : "noindex · 已排除"],
        ["规范网址", canonical || "缺少 canonical"],
        ["一级标题", h1 === 1 ? "1 个" : h1 + " 个，请检查"],
        ["语言映射", alternates + " 条（含默认入口时计入）"],
        ["结构化数据", types || "无"],
        [
          "内容提示",
          [
            !saved.title
              ? "缺少标题"
              : saved.title.length > 70
                ? "检查标题截断"
                : "",
            !saved.desc
              ? "缺少描述"
              : saved.desc.length > 180
                ? "检查描述截断"
                : "",
            res.redirected ? "网址发生重定向，请检查跳转规则" : "",
            index && canonical && new URL(canonical).pathname !== path
              ? "规范地址与当前路径不同"
              : "",
            index && !types ? "缺少结构化数据" : "",
          ]
            .filter(Boolean)
            .join(" · ") || "未发现基本字段问题",
        ],
      ];
      audit.innerHTML = report
        .map(
          ([label, value]) =>
            `<div class="record"><b>${e(label)}</b><span>${e(value)}</span></div>`,
        )
        .join("");
      preview();
    } catch {
      if (current === seq)
        audit.textContent =
          "未找到可检查的页面。请确认产品或文章已发布，或检查网址。";
    }
  }
  f.language.onchange = f.route.onchange = populate;
  form.oninput = preview;
  form.onsubmit = guard(async () => {
    const fields = ["title", "slug", "desc", "question", "answer"];
    const item = Object.fromEntries(fields.map((k) => [k, f[k].value.trim()]));
    if (item.question && !item.answer) throw Error("请填写对应答案");
    const previous = o.seoPages[key()] || {};
    item.aliases = [...new Set([previous.slug, ...(previous.aliases || [])])]
      .filter((x) => x && x !== item.slug)
      .slice(0, 12);
    const next = {
      ...o,
      seoPages: {
        ...o.seoPages,
        [key()]: { ...previous, ...item, noindex: f.noindex.checked },
      },
    };
    await api("save", {
      kind: "options",
      items: [next],
      settingsVersion: db.settingsVersion,
    });
    db.settingsVersion = (await api("state")).settingsVersion;
    o = next;
    db.options = next;
    await populate();
    toast("页面 SEO 与 GEO 已发布");
  });
  populate();
}

function documentsPanel(el, o) {
  el.innerHTML = `<div class="box"><h3>产品目录与规格书</h3><p>系统根据已发布产品即时生成英文 PDF。可在此增加正式手册、检测报告或安装说明。</p><a href="/downloads" target="_blank">查看下载中心 ↗</a></div><form id="docForm" class="box form">${field("title", "下载名称", "", "text", "required")}<label>关联产品${selector("product", { "": "全站资料", ...Object.fromEntries(db.products.map((x) => [x.id, x.name])) })}</label><input type="file" accept=".pdf" required><button class="btn">上传并发布 PDF</button></form><div class="box">${o.docs.map((d, i) => `<div class="record"><a href="${e(d.url)}" download>${e(d.title)} ↗</a><button data-undoc="${i}">下架</button></div>`).join("") || "尚未添加额外资料"}</div>`;
  $("#docForm").onsubmit = guard(async (ev) => {
    const form = ev.target,
      fd = new FormData();
    fd.append("file", form.querySelector("[type=file]").files[0]);
    const { url } = await api("pdf", fd);
    o.docs.push({
      title: form.elements.title.value,
      product: form.elements.product.value,
      url,
    });
    await publish(o);
  });
  $$("[data-undoc]").forEach(
    (b) =>
      (b.onclick = guard(async () => {
        if (confirm("从下载中心移除？旧链接仍可访问。")) {
          o.docs.splice(+b.dataset.undoc, 1);
          await publish(o);
        }
      })),
  );
}

function blobData(blob) {
  return new Promise((resolve, reject) => {
    const f = new FileReader();
    f.onload = () => resolve(f.result);
    f.onerror = reject;
    f.readAsDataURL(blob);
  });
}
async function backupPanel(el) {
  const { list } = await api("snapshots");
  el.innerHTML = `<div class="box"><h3>整站数据包</h3><p>含内容改动、客户、询盘、访客消息、统计及全部上传文件。备份含敏感信息，请离线保管。建议与同一版本源码一同保存。</p><div class="actions"><button id="archive" class="btn">导出完整备份</button><input id="backupFile" type="file" accept=".json"><button id="restore">恢复数据包</button></div><small id="progress"></small></div>
 <div class="box"><h3>自动内容快照</h3><p>保存或删除内容前自动保留最近 12 个版本。回滚不影响客户与询盘。</p>${list.map((x) => `<div class="record"><div>${e(x.label)}<small>${e(x.actor)} · ${e(new Date(x.created).toLocaleString())}</small></div><button data-snapshot="${e(x.id)}">恢复此版本</button></div>`).join("") || "首次编辑后生成快照"}</div>`;
  $("#archive").parentElement.insertAdjacentHTML(
    "beforebegin",
    '<label>备份密码或自动备份密钥<input id="pass3" type="password" autocomplete="new-password" placeholder="导出须至少 16 位，妥善保管"></label><details><summary>恢复分批归档时选择加密分片目录</summary><label>选择下载的 parts 文件夹，清单请在下方单独选择<input type="file" id="archiveParts" webkitdirectory multiple></label></details>',
  );
  $("#archive").onclick = guard(async () => {
    const secret = $("#pass3").value;
    if (secret.length < 16) throw Error("请先设置至少 16 位的独立备份密码");
    const state = await api("export");
    for (const [i, x] of state.assets.entries()) {
      $("#progress").textContent =
        "正在备份文件 " + (i + 1) + " / " + state.assets.length;
      const res = await fetch(
        (x.id.startsWith("private-")
          ? "/api/files/"
          : x.id.startsWith("d62bcafe-")
            ? "/api/showfile/"
            : "/media/") + x.id,
      );
      if (res.status === 423)
        throw Error("有隔离文件，备份中止，请在安全设置处理");
      if (!res.ok || res.headers.get("content-type") !== x.mime)
        throw Error("文件读取失败，已中止备份 " + x.id);
      x.file = await blobData(await res.blob());
    }
    downloadJSON(await protect3(state, secret), "Dinbye-locked");
    $("#progress").textContent = "备份已生成";
  });
  $("#restore").onclick = guard(async () => {
    const file = $("#backupFile").files[0];
    if (!file) throw Error("请先选择备份");
    let state = JSON.parse(await file.text());
    if (state.format) state = await protect3(state, $("#pass3").value, "open");
    if (
      ![2, 3].includes(state.version) ||
      !Array.isArray(state.assets) ||
      !Array.isArray(state.content)
    )
      throw Error("请选择 V2 或 V3 备份");
    const files = state.assets,
      key = $("#pass3").value;
    const parts = state.parts
      ? new Map([...$("#archiveParts").files].map((f) => [f.name, f]))
      : null;
    const read = async (x) => {
      const file = parts.get(x.part);
      if (!file) throw Error("缺少加密分片 " + x.part + "，请选择完整目录");
      const bytes = await file.arrayBuffer();
      const hash = Array.from(
        new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)),
        (n) => n.toString(16).padStart(2, "0"),
      ).join("");
      if (hash + ".json" !== x.part) throw Error("分片校验失败 " + x.part);
      const val = await protect3(
        JSON.parse(new TextDecoder().decode(bytes)),
        key,
        "open",
      );
      if (
        val.id !== x.id ||
        val.mime !== x.mime ||
        !val.file?.startsWith("data:" + x.mime + ";base64,")
      )
        throw Error("文件与清单不符");
      return val.file;
    };
    if (parts)
      for (const [i, x] of files.entries()) {
        $("#progress").textContent =
          "预检分片 " + (i + 1) + " / " + files.length;
        await read(x);
      }
    delete state.parts;
    delete state.assets;
    if (new Blob([JSON.stringify(state)]).size > 7950000)
      throw Error("数据过大，请改用 D1 备份恢复");
    if (
      !confirm(
        `恢复预览 · 内容 ${state.content.length} 条，询盘 ${state.leads?.length || 0} 条，文件 ${files.length} 个。` +
          "这会覆盖网站内容，并补充现有数据库中缺失的询盘和记录。同编号业务记录保留现值。仅恢复自己信任的备份。",
      )
    )
      return;
    for (const [i, x] of files.entries()) {
      if (parts) x.file = await read(x);
      if (
        !(
          x.id.startsWith("private-") &&
          x.file.startsWith("data:" + x.mime + ";base64,")
        ) &&
        !/^data:(application\/pdf|image\/(png|jpeg|webp));base64,/.test(x.file)
      )
        throw Error("文件数据错误");
      const binary = atob(x.file.split(",")[1]),
        buf = new Uint8Array(binary.length);
      for (let k = 0; k < binary.length; k++) buf[k] = binary.charCodeAt(k);
      const fd = new FormData();
      fd.append("id", x.id);
      fd.append("file", new Blob([buf], { type: x.mime }), "upload");
      await api("import-asset", fd);
      delete x.file;
      $("#progress").textContent = "已核对 " + (i + 1) + " 个文件";
    }
    await api("restore", { ...state, confirm: "RESTORE" });
    await load();
    toast("数据包已恢复");
  });
  $$("[data-snapshot]").forEach(
    (b) =>
      (b.onclick = guard(async () => {
        if (confirm("回滚全部内容与设置？当前内容也会创建快照。")) {
          await api("restore", { snapshot: b.dataset.snapshot });
          await load();
          toast("已回滚");
        }
      })),
  );
}
async function insightPanel(el) {
  const { results } = await api("insights");
  el.innerHTML = `<div class="analysis">${Object.entries({
    country: "访客地区",
    source: "流量渠道",
    product: "产品浏览",
    path: "访问页面",
  })
    .map(([k, title]) => {
      const lines = results.filter((x) => x.dimension === k).slice(0, 12);
      return `<div class="box"><h3>${title}</h3><small>近 30 天 · 浏览次数</small>${lines.map((l) => `<div class="report"><div class="row"><span>${e(l.label)}</span><b>${l.n}</b></div><meter min="0" max="${lines[0].n}" value="${l.n}"></meter></div>`).join("") || "<p>暂无记录</p>"}</div>`;
    })
    .join("")}</div>`;
}
async function crmPanel(el) {
  const { list } = await api("crm"),
    today = new Date().toISOString().slice(0, 10);
  const tasks = list
    .map(({ body, ...other }) => ({ ...JSON.parse(body), ...other }))
    .sort((a, b) => (a.due || "").localeCompare(b.due));
  const customers = new Map(),
    frequency = new Map();
  for (const row of tasks) {
    const key = row.email.trim().toLowerCase();
    frequency.set(key, (frequency.get(key) || 0) + 1);
    if (!customers.has(key) || customers.get(key).created < row.created)
      customers.set(key, row);
  }
  el.innerHTML = `<div class="metrics">${[
    ["客户", customers.size],
    ["未完成", tasks.filter((x) => !x.done).length],
    ["今天到期", tasks.filter((x) => x.due === today && !x.done).length],
    ["已逾期", tasks.filter((x) => x.due < today && !x.done).length],
  ]
    .map(([x, n]) => `<div class="box">${x}<strong>${n}</strong></div>`)
    .join("")}</div>
 <div class="box"><div class="actions">${selector("mode", { todo: "待跟进", today: "今天到期", overdue: "已逾期", all: "全部任务", clients: "按邮箱查看客户", repeat: "重复询盘邮箱（" + [...frequency.values()].filter((n) => n > 1).length + "）" })}${selector("assignee", { "": "全部负责人", ...Object.fromEntries(db.owners.map((v) => [v, v])) })}<input type="search" id="crmSearch" placeholder="邮箱 / 客户 / 产品"></div><div id="tasks"></div></div>
 <div class="box"><h3>百壹 CRM 5.3 桌面版</h3><p>选择桌面 CRM 最新完整 JSON 备份。浏览器在本地合并全部询盘，下载新文件，不上传原备份。返回桌面版后先备份再导入新文件。</p><div class="actions"><input id="mergeFile" type="file" accept=".json"><button class="btn" id="merge">生成合并副本</button></div></div>`;
  function display() {
    const mode = $("[name=mode]").value,
      owner = $("[name=assignee]").value,
      term = $("#crmSearch").value.toLowerCase();
    const lines = (mode === "clients" ? [...customers.values()] : tasks).filter(
      (x) =>
        (!owner || x.owner === owner) &&
        (mode !== "repeat" ||
          frequency.get(x.email.trim().toLowerCase()) > 1) &&
        (mode !== "todo" || !x.done) &&
        (mode !== "today" || (!x.done && x.due === today)) &&
        (mode !== "overdue" || (!x.done && x.due < today)) &&
        JSON.stringify(x).toLowerCase().includes(term),
    );
    $("#tasks").innerHTML =
      lines
        .map(
          (x) =>
            `<button class="record lead" data-task="${e(x.id)}"><div>${e(x.company || x.name)}<small>${e(x.email)}</small></div><div>${e(x.product || "咨询")}<small>${e(x.owner)}</small></div><em class="${x.done ? "won" : "new"}">${x.done ? "已完成" : e(x.due)}</em>→</button>`,
        )
        .join("") || "<p>暂无匹配任务</p>";
    $$("[data-task]").forEach(
      (b) =>
        (b.onclick = () => lead(tasks.find((x) => x.id === b.dataset.task))),
    );
  }
  el.oninput = display;
  display();
  if (db.role !== "admin") {
    $("#merge").closest(".box").remove();
    return;
  }
  $("#merge").onclick = guard(async () => {
    const f = $("#mergeFile").files[0];
    if (!f) throw Error("请先选择完整备份");
    await api("export-log", {});
    downloadJSON(
      dinbyeMerge(JSON.parse(await f.text()), list),
      "BaiyiCRM-Dinbye",
    );
  });
}
let roomTimer;
async function inboxPanel(el) {
  el.innerHTML = `<div class="box messenger"><div id="rooms"></div><div><h3>访客消息</h3><div class="thread">请选择会话</div><form id="reply" hidden><textarea required rows="3" maxlength="1500"></textarea><button class="btn">回复</button></form></div></div>`;
  if (db.options.v3?.replies?.length) {
    $("#reply").insertAdjacentHTML(
      "afterbegin",
      selector("templates", {
        "": "快捷回复",
        ...Object.fromEntries(
          db.options.v3.replies.map((r, i) => [String(i + 1), r]),
        ),
      }),
    );
    $("[name=templates]").onchange = (ev) => {
      if (ev.target.value)
        $("#reply textarea").value =
          db.options.v3.replies[+ev.target.value - 1];
    };
  }
  let room = "";
  async function refresh(text = "") {
    if (!el.isConnected) return;
    const { list } = await api("rooms");
    if (!el.isConnected) return;
    if (!room && list.length) room = list[0].room;
    $("#rooms").innerHTML =
      list
        .map(
          (x) =>
            `<button class="room ${x.room === room ? "current" : ""}" data-room="${e(x.room)}"><b>${x.speaker === "Dinbye" ? "已回复" : "访客"} · ${e(x.room.slice(0, 6))}</b><small>${e(x.text.slice(0, 36))}</small></button>`,
        )
        .join("") || "暂时没有访客消息";
    $$("[data-room]").forEach(
      (b) =>
        (b.onclick = guard(() => {
          room = b.dataset.room;
          return refresh();
        })),
    );
    if (room) {
      const messages = (await api("thread", { room, text })).list.reverse();
      if (!el.isConnected) return;
      $("#reply").hidden = false;
      const t = $(".thread");
      const html = messages
        .map(
          (x) =>
            `<div class="msg ${x.speaker === "Dinbye" ? "agent" : ""}"><small>${e(x.speaker)} · ${e(new Date(x.sent).toLocaleString())}</small>${e(x.text)}</div>`,
        )
        .join("");
      if (t.innerHTML !== html) {
        t.innerHTML = html;
        t.scrollTop = t.scrollHeight;
      }
    }
  }
  $("#reply").onsubmit = guard(async () => {
    const field = $("#reply textarea");
    await refresh(field.value);
    field.value = "";
  });
  await refresh();
  if (el.isConnected)
    roomTimer = setInterval(() => {
      if (!document.hidden) refresh().catch(() => clearInterval(roomTimer));
    }, 12000);
}
async function renderExtra() {
  const el = $("#proPanel");
  if (!el) return;
  const o = structuredClone(db.options);
  if (
    [
      "privacy",
      "policies",
      "security",
      "brand",
      "assets",
      "marketing",
    ].includes(tab)
  )
    return studio3(el, o);
  const fn = {
    monitor: monitorPanel63,
    workbench: workbench62,
    launch: launch61,
    guide: domain61,
    company61,
    audit61,
    builder,
    categories: categoryPanel,
    standalone: standalonePanel,
    navigation: navigationPanel,
    keywords: keywordPanel,
    library: documentsPanel,
    seo: seoPanel,
    backup: backupPanel,
    crm: crmPanel,
    inbox: inboxPanel,
    insights: insightPanel,
  };
  if (fn[tab]) return fn[tab](el, o);
  el.innerHTML = `<div class="box"><h3>角色与权限</h3><p>在 Cloudflare 项目设置中添加 Secret，重新部署后用相应密码登录。账号由部署方管理。</p>${[
    ["管理员", "全部权限，包括备份、恢复、删除询盘", "ADMIN_PASSWORD"],
    ["运营", "网站装修、产品、文章、下载、SEO 与统计", "EDITOR_PASSWORD"],
    ["业务员", "本人负责的客户、附件和待办", "SALES_PASSWORD"],
    ["客服", "管理访客会话", "SUPPORT_PASSWORD"],
  ]
    .map(
      (x) =>
        `<div class="record"><div><b>${x[0]}</b><small>${x[1]}</small></div><code>${x[2]}</code></div>`,
    )
    .join(
      "",
    )}<small>当前分配名单 · ${e(db.owners.join(" / "))}。多位业务员可配置 STAFF_JSON。</small></div><div class="box"><h3>服务配置</h3>${Object.entries(
    {
      r2: "R2 存储",
      ai: "AI 文案与翻译",
      crm: "CRM 推送",
      mail: "询盘邮件",
      turnstile: "Turnstile 人机验证",
    },
  )
    .map(
      ([k, v]) =>
        `<div class="record"><div>${v}</div>${(k === "turnstile" ? db.turnstile : db.features[k]) ? "已配置" : "未配置"}</div>`,
    )
    .join("")}</div>`;
}
