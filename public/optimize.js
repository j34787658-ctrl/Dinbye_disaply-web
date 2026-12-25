// Editorial targets are private to staff. Published metadata uses the established SEO fields.
let returnTarget = null;
function keywordPanel(el, o) {
  const names = {
    "/": "首页",
    "/products": "产品中心",
    "/news": "行业新闻",
    "/articles": "文章中心",
    "/resources": "选型指南",
    "/about": "关于我们",
    "/quote": "询价",
    "/solutions": "行业方案",
  };
  for (const [type, prefix] of [
    ["news", "/news/"],
    ["posts", "/resources/"],
    ["products", "/product/"],
  ])
    for (const x of db[type])
      names[prefix + x.id] = (x.cn || x.name) + (x.active ? "" : " · 草稿");
  for (const x of o.standalone || [])
    names["/page/" + x.slug] =
      (x.words.zh?.title || x.words.en.title) + (x.on ? "" : " · 草稿");
  const pagesMap = Object.fromEntries(
    db.links.map((k) => [k, names[k] ? names[k] + "   " + k : k]),
  );
  const start = returnTarget || { lang: "en", route: "/" };
  returnTarget = null;
  const at = (id) => el.querySelector("#" + id);
  el.innerHTML = `<div class="kwIntro"><div><small>DINBYE   /   SEO</small><h3>确定每个页面的搜索主题</h3><p>按语言设置一个主关键词，用相关词补充搜索意图。保存后，标题和描述会同步到「SEO 与 GEO」。</p></div><div id="kwTotal"></div></div>
 <div class="kwMain"><form class="box" id="kwForm">
 <div class="kwRow"><label>语言${selector("lang", languages, start.lang)}</label><label>目标页面${selector("route", pagesMap, start.route)}</label></div>
 <label>主关键词<input name="focus" maxlength="100" placeholder="如 interactive flat panel"></label>
 <label>相关关键词 · 最多 12 个<textarea name="related" rows="2" placeholder="用逗号或换行分隔"></textarea></label>
 <div id="kwClash" hidden></div>
 <label>搜索标题<input name="title" maxlength="150" placeholder="留空使用原自动标题"></label>
 <label>搜索描述<textarea name="desc" maxlength="350" rows="4" placeholder="用一句话说明产品、场景和买家能获取的信息"></textarea></label>
 <div class="actions"><button type="button" id="kwSuggest">用主词起草标题</button><button type="button" id="kwCopy">引用页面首段</button></div>
 <small>主词和相关词仅供运营检查。保存前请核实文案，标题和描述留空会恢复自动生成。</small>
 <button class="btn" id="kwSubmit">保存并发布</button></form>
 <div class="kwAside"><div class="box"><div class="row"><h3>搜索预览</h3><a id="kwOnline" target="_blank" rel="noopener">访问网页 ↗</a></div><div id="kwSample"></div></div>
 <div class="box"><div class="row"><h3>关键词检查</h3><button id="kwCheck">重新检查</button></div><div id="kwReport" role="status"></div><a id="kwEdit" target="_blank" rel="noopener">在前台编辑正文 ↗</a></div></div></div>
 <div class="box"><div class="row"><h3>关键词清单</h3><input id="kwFilter" type="search" placeholder="筛选关键词或网址"></div><div id="kwList"></div></div>`;
  const form = at("kwForm"),
    f = form.elements,
    geo = () => (f.lang.value === "en" ? "" : "/" + f.lang.value),
    key = () => geo() + f.route.value;
  const norm = (x) =>
    String(x || "")
      .normalize("NFKC")
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();
  const related = () => [
    ...new Set(
      f.related.value
        .split(/[,，\n;；]/)
        .map((x) => x.trim())
        .filter(Boolean),
    ),
  ];
  const rows = Object.entries(o.seoPages).filter(
    ([, v]) => v.focus || v.related?.length,
  );
  const langFor = (x) => x.match(/^\/(de|fr|es|zh)\//)?.[1] || "en";
  at("kwTotal").innerHTML = `<b>${rows.length}</b> 已配置页面·语言`;
  let snapshot = {},
    seq = 0,
    loaded = {},
    baseline = "",
    err = "";
  const shape = () =>
    JSON.stringify([
      f.focus.value,
      f.related.value,
      f.title.value,
      f.desc.value,
    ]);
  function paint() {
    const term = norm(f.focus.value),
      terms = related();
    const title =
      f.title.value.trim() ||
      (!loaded.title && snapshot.title) ||
      "自动生成标题";
    const desc =
      f.desc.value.trim() || (!loaded.desc && snapshot.desc) || "自动生成描述";
    const hits = rows.filter(
      ([k, v]) =>
        k !== key() &&
        langFor(k) === f.lang.value &&
        term &&
        norm(v.focus) === term,
    );
    at("kwClash").hidden = !hits.length;
    at("kwClash").textContent =
      "相同主词也用于 " +
      hits.map((x) => x[0]).join("、") +
      "。请核对页面是否面向不同需求。";
    at("kwSample").innerHTML =
      `<small>${e(snapshot.url || at("kwOnline").href)}</small><h4>${e(title)}</h4><p>${e(desc)}</p><small>标题 ${title.length} 字符 · 描述 ${desc.length} 字符</small>`;
    if (err || !snapshot.url) {
      at("kwReport").textContent = err || "正在读取正式页面…";
      return;
    }
    const has = (t) => term && norm(t).includes(term);
    const found = terms.filter((k) => norm(snapshot.body).includes(norm(k)));
    const checks = [
      ["搜索标题", has(title)],
      ["搜索描述", has(desc)],
      ["页面主标题 H1", has(snapshot.h1)],
      ["正文段落", has(snapshot.body)],
      ["图片说明 ALT", has(snapshot.alt)],
    ];
    at("kwReport").innerHTML =
      `<p class="kwState">${snapshot.blocked ? "当前标记为不收录，请检查 SEO 设置和正文翻译。" : "页面未标记为禁止收录。实际收录情况请查看搜索平台。"}</p>${term ? checks.map(([label, yes]) => `<div class="kwLine"><span>${label}</span><b class="${yes ? "kwOK" : ""}">${yes ? "已包含" : "未匹配"}</b></div>`).join("") : "<small>填写主关键词后显示匹配位置。</small>"}${terms.length ? `<p>正文覆盖相关词 ${found.length} / ${terms.length}</p>${terms.map((x) => `<span class="kwTag ${found.includes(x) ? "kwOK" : ""}">${e(x)}</span>`).join("")}` : ""}<small>检查当前输入的标题、描述和线上正文。仅检查文字匹配，按语义自然使用，图片说明应描述真实画面。</small>`;
  }
  function list() {
    const match = norm(at("kwFilter").value);
    const subset = rows.filter(([k, v]) =>
      norm([k, v.focus, ...(v.related || [])].join(" ")).includes(match),
    );
    at("kwList").innerHTML =
      subset
        .map(
          ([k, v]) =>
            `<button class="kwEntry" data-target="${e(k)}"><b>${e(v.focus || "未指定主词")}</b><span>${e(k)}</span><small>${e((v.related || []).join(" · "))}</small>↗</button>`,
        )
        .join("") || "<p>没有匹配的关键词记录。</p>";
    el.querySelectorAll("[data-target]").forEach(
      (b) =>
        (b.onclick = () => {
          const path = b.dataset.target,
            lang = langFor(path),
            route = lang === "en" ? path : path.slice(3);
          if (!Object.hasOwn(pagesMap, route)) return toast("对应页面已移除");
          if (!leave()) return;
          f.route.value = route;
          f.lang.value = lang;
          read();
          form.scrollIntoView({ block: "start" });
        }),
    );
  }
  const leave = () =>
    shape() === baseline || confirm("当前修改尚未保存，切换后将丢失。继续吗？");
  async function read(reset = true) {
    const n = ++seq;
    const value = o.seoPages[key()] || {};
    if (reset) {
      loaded = { ...value, lang: f.lang.value, route: f.route.value };
      for (const k of ["title", "desc", "focus"]) f[k].value = value[k] || "";
      f.related.value = (value.related || []).join(", ");
      baseline = shape();
    }
    const path = value.slug ? geo() + "/p/" + value.slug : key();
    at("kwOnline").href = path;
    at("kwEdit").href = root63+"/edit?page=" + encodeURIComponent(key());
    at("kwEdit").hidden =
      !/^\/($|(?:products?|page|solutions|news|articles|resources|quote|downloads|about)(?:\/|$))/.test(
        f.route.value,
      );
    snapshot = {};
    err = "";
    paint();
    try {
      const res = await fetch(path, { cache: "no-store", redirect: "error" });
      if (!res.ok) throw Error();
      const html = await res.text();
      if (n !== seq || !el.isConnected) return;
      const tpl = document.createElement("template");
      tpl.innerHTML = html;
      const root = tpl.content,
        t = (q) => root.querySelector(q)?.textContent || "",
        m = (q) => root.querySelector(q)?.getAttribute("content") || "";
      const text = [
        ...root.querySelectorAll(
          "main p,main li,main td,main h2,main h3,main figcaption,main summary",
        ),
      ]
        .map((x) => x.textContent.trim())
        .filter(Boolean);
      snapshot = {
        title: t("title"),
        desc: m('[name="description"]'),
        url:
          root.querySelector('link[rel="canonical"]')?.getAttribute("href") ||
          res.url,
        h1: t("h1"),
        body: text.join(" "),
        first: text.find((x) => x.length >= 18),
        alt: [...root.querySelectorAll("main img")].map((x) => x.alt).join(" "),
        blocked: m('[name="robots"]').includes("noindex"),
      };
    } catch {
      if (n !== seq) return;
      err = "页面未发布、已重定向或暂时无法读取。仍可先保存关键词。";
    }
    paint();
  }
  f.route.onchange = f.lang.onchange = () => {
    if (leave()) read();
    else {
      f.lang.value = loaded.lang;
      f.route.value = loaded.route;
      paint();
    }
  };
  form.oninput = paint;
  at("kwSuggest").onclick = () => {
    const term = f.focus.value.trim();
    if (!term) return toast("请先填写主关键词");
    if (f.title.value && !confirm("替换当前标题草稿？")) return;
    f.title.value = [
      term,
      snapshot.h1 && !norm(snapshot.h1).includes(norm(term)) ? snapshot.h1 : "",
      "Dinbye",
    ]
      .filter(Boolean)
      .join(" | ")
      .slice(0, 150);
    paint();
  };
  at("kwCopy").onclick = () => {
    if (!snapshot.first) return toast("未读取到适合的段落");
    if (f.desc.value && !confirm("替换当前描述草稿？")) return;
    f.desc.value = snapshot.first.slice(0, 170);
    paint();
  };
  at("kwCheck").onclick = () => read(false);
  at("kwFilter").oninput = list;
  form.onsubmit = guard(async () => {
    const words = related();
    if (words.length > 12 || words.some((x) => x.length > 100))
      throw Error("最多填写 12 个相关词，每个不超过 100 字符");
    const item = {
      ...o.seoPages[key()],
      focus: f.focus.value.trim(),
      related: words,
      title: f.title.value.trim(),
      desc: f.desc.value.trim(),
    };
    const next = { ...o, seoPages: { ...o.seoPages, [key()]: item } };
    await api("save", {
      kind: "options",
      items: [next],
      settingsVersion: db.settingsVersion,
    });
    returnTarget = { lang: f.lang.value, route: f.route.value };
    await load();
    toast("关键词已保存，标题与描述已发布");
  });
  list();
  read();
}
