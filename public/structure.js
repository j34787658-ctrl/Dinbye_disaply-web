// Pages and menu are different records. Only explicit publishing can change the site.
function standalonePanel(el, o) {
  const list = o.standalone || [];
  const route = (x) => "/page/" + x.slug;
  const renderList = () => {
    el.innerHTML = `<div class="box stHead"><div><h3>单独管理每一页</h3><small>先保存草稿，再点「图文布局」加图片和版块。发布后，可在「顶部导航」添加入口。</small></div><button id="newDoc" class="btn">＋ 新增独立页面</button></div>
 <div class="box">${
   list
     .map(
       (
         x,
         i,
       ) => `<div class="stDoc"><div><strong>${e(x.words.zh?.title || x.words.en.title)}</strong><small>${e(route(x))}</small></div><span class="stBadge">${x.on ? "已发布" : "草稿"}</span>
 <div class="actions">${x.on ? `<a target="_blank" rel="noopener" href="${e(route(x))}">查看 ↗</a>` : ""}<button data-editdoc="${i}">编辑</button><a class="stJump" href="${root63}/edit?panel=layout&page=${e(route(x))}">图文布局 ↗</a><button data-toggledoc="${i}">${x.on ? "下架" : "发布"}</button><button data-deldoc="${i}" class="stDanger">删除</button></div></div>`,
     )
     .join("") ||
   "<p>尚未创建独立页面。可从工厂介绍、品牌活动或定制服务开始。</p>"
 }</div>`;
    $("#newDoc").onclick = () => edit(-1);
    $$("[data-editdoc]").forEach(
      (b) => (b.onclick = () => edit(+b.dataset.editdoc)),
    );
    $$("[data-toggledoc]").forEach(
      (b) =>
        (b.onclick = guard(async () => {
          const next = structuredClone(list),
            doc = next[+b.dataset.toggledoc];
          if (
            !confirm(
              (doc.on ? "下架后对应导航链接将自动隐藏。下架" : "发布") +
                "《" +
                doc.words.en.title +
                "》？",
            )
          )
            return;
          doc.on = !doc.on;
          await save(next);
        })),
    );
    $$("[data-deldoc]").forEach(
      (b) =>
        (b.onclick = guard(async () => {
          const i = +b.dataset.deldoc;
          if (
            confirm(
              "删除《" +
                list[i].words.en.title +
                "》及翻译、布局、SEO 和直接指向本页的顶部链接？如需保留请改用下架。",
            )
          )
            await save(list.filter((_, j) => j !== i));
        })),
    );
  };
  async function save(next) {
    await api("save", {
      kind: "options",
      items: [{ ...o, standalone: next }],
      settingsVersion: db.settingsVersion,
    });
    await load();
    toast("独立页面已保存");
  }
  function edit(i) {
    const x = list[i] || { slug: "", words: {}, on: false };
    el.innerHTML = `<form id="stForm" class="box"><div class="stHead"><h3>${i < 0 ? "新增独立页面" : "编辑独立页面"}</h3><button type="button" id="stBack">返回列表</button></div>
 <label>短网址 · 保存后固定<input name="slug" required maxlength="60" placeholder="factory-tour" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" value="${e(x.slug)}" ${i >= 0 ? "readonly" : ""}></label><small id="stPath"></small>
 ${Object.entries(languages)
   .map(
     ([
       c,
       name,
     ]) => `<details class="stWords" ${c === "en" ? "open" : ""}><summary>${e(name)}${c === "en" ? " · 默认语言" : ""}</summary>
 <label>页面标题<input name="${c}Title" maxlength="150" ${c === "en" ? "required" : ""} value="${e(x.words[c]?.title || "")}" placeholder="${c === "en" ? "Factory Tour" : "可选"}"></label>
 <label>正文<textarea name="${c}Body" rows="6" maxlength="12000" placeholder="支持 ## 小标题、- 列表、**加粗**">${e(x.words[c]?.body || "")}</textarea></label></details>`,
   )
   .join("")}
 <small>未翻译内容沿用英文。仅标题和正文齐全的语言版本可进入站点地图。保存草稿后从列表进入「图文布局」。</small>
 <div class="actions">${x.on ? "" : '<button value="draft" class="stJump">保存草稿</button>'}<button value="on" class="btn">保存并发布</button></div></form>`;
    const form = $("#stForm"),
      f = form.elements;
    f.slug.oninput = () =>
      ($("#stPath").textContent =
        "默认地址 " +
        location.origin +
        "/page/" +
        (f.slug.value || "factory-tour"));
    f.slug.oninput();
    $("#stBack").onclick = renderList;
    form.onsubmit = guard(async (ev) => {
      const slug = f.slug.value.trim(),
        words = {};
      if (list.some((p, j) => p.slug === slug && j !== i))
        throw Error("短网址已存在，请换一个");
      for (const c in languages)
        words[c] = {
          title: f[c + "Title"].value.trim(),
          body: f[c + "Body"].value.trim(),
        };
      const next = list.slice();
      next[i === -1 ? list.length : i] = {
        slug,
        words,
        on: ev.submitter?.value === "on",
      };
      await save(next);
    });
  }
  renderList();
}
function navigationPanel(el, o) {
  let tree = structuredClone(o.topMenu ?? db.menuDefaults),
    selected = tree[0],
    open = new Set(),
    language = "en";
  const paths = new Map(),
    names = {
      "/": "首页",
      "/about": "关于我们",
      "/quote": "获取报价",
      "/products": "产品中心",
      "/solutions": "解决方案",
      "/resources": "资源中心",
      "/news": "行业新闻",
      "/articles": "文章中心",
      "/downloads": "下载中心",
    };
  for (const p of o.standalone || [])
    if (p.on)
      paths.set(
        "/page/" + p.slug,
        "独立页面 · " + (p.words.zh?.title || p.words.en.title),
      );
  for (const r of db.menuDefaults)
    for (const item of [r, ...r.children])
      if (item.url) names[item.url] = item.labels.zh || item.labels.en;
  for (const p of db.menuPaths) if (!paths.has(p)) paths.set(p, names[p] || "");
  paths.set("/quote?intent=distributor", "经销合作");
  const name = (r, l = "zh") => r.labels[l] || r.labels.en || "未命名栏目";
  const waiting = new Set(
    (o.categories || [])
      .filter((c) => !db.products.some((p) => p.active && p.group === c.id))
      .map((c) => "/products/" + c.id),
  );
  const valid = (r) =>
    r.url &&
    !waiting.has(r.url) &&
    (r.url.startsWith("https://") || paths.has(r.url));
  const live = (r) =>
    !r.hidden && (valid(r) || r.children.some((c) => !c.hidden && valid(c)));
  const allItems = () => tree.flatMap((p) => [p, ...p.children]);
  const blank = () => ({ labels: {}, url: "", children: [], hidden: false });
  const fresh = () => JSON.stringify(tree);
  let base = fresh();
  el.innerHTML = `<div class="box stHead"><div><h3>顶部菜单预览</h3><small>点带箭头的栏目展开下拉菜单。仅更改顶部导航，原页面和页脚保留。</small></div>${selector("navlang", languages, language)}</div>
 <div class="box stPreview" id="stPreview"></div>
 <div class="stColumns"><div class="box"><div class="stHead"><h3>栏目顺序</h3><button class="stJump" id="addRoot">＋ 一级栏目</button></div><div id="stTree"></div><small>点栏目名称编辑。点「＋ 子栏目」为该项设置下拉菜单。</small></div>
 <div class="box" id="stProps"></div></div>
 <div class="stHead box stPublish"><button id="restoreMenu">恢复默认菜单</button><small id="stDirty"></small><button id="applyMenu" class="btn">保存并发布导航</button></div>`;
  function preview() {
    $("#stPreview").innerHTML =
      tree
        .filter(live)
        .map((r) => {
          const targets = [r, ...r.children].filter(
            (x) => valid(x) && !x.hidden,
          );
          const dropdown = targets.some((x) => x !== r);
          return dropdown
            ? `<details><summary>${e(name(r, language))} ﹀</summary><div>${targets.map((x) => `<span>${e(name(x, language))}</span>`).join("")}</div></details>`
            : `<span>${e(name(r, language))}</span>`;
        })
        .join("") || "<small>暂无可显示的栏目</small>";
    $("#stDirty").textContent = fresh() === base ? "" : "有未发布的改动";
  }
  function outline() {
    const entries = allItems();
    const row = (r, sub = false) => {
      const i = entries.indexOf(r),
        expand = open.has(r);
      return `<div class="stItem ${r === selected ? "stChosen" : ""} ${sub ? "stSub" : ""}"><button class="stName" data-node="${i}">${e(name(r))}<small>${r.hidden ? "已隐藏" : !live(r) ? "未启用" : ""} ${r.children.length ? "下拉 · " + r.children.length + " 项" : ""}</small></button>
 ${r.children.length ? `<button data-expand="${i}" title="展开或收起">${expand ? "−" : "⌄"}</button>` : ""}
 ${sub ? "" : `<button class="stChild" data-child="${i}">＋ 子栏目</button>`}<button data-upitem="${i}" title="上移">↑</button><button data-downitem="${i}" title="下移">↓</button></div>${expand ? r.children.map((x) => row(x, true)).join("") : ""}`;
    };
    $("#stTree").innerHTML = tree.map((r) => row(r)).join("");
    for (const op of ["node", "expand", "child", "upitem", "downitem"])
      $$("[data-" + op + "]").forEach(
        (b) =>
          (b.onclick = () => {
            const r = entries[+b.dataset[op]];
            if (op === "node") {
              selected = r;
              if (r.children.length) open.add(r);
            } else if (op === "expand") {
              if (open.has(r)) open.delete(r);
              else open.add(r);
            } else if (op === "child") {
              if (r.children.length >= 80) return toast("每组最多 80 项");
              selected = blank();
              r.children.push(selected);
              open.add(r);
            } else {
              const list = tree.includes(r)
                  ? tree
                  : tree.find((p) => p.children.includes(r)).children,
                i = list.indexOf(r),
                to = i + (op === "upitem" ? -1 : 1);
              if (to >= 0 && to < list.length)
                list.splice(to, 0, ...list.splice(i, 1));
            }
            render();
          }),
      );
  }
  function properties() {
    const x = selected,
      root = tree.includes(x);
    if (!x) {
      $("#stProps").innerHTML = "<p>先添加一级栏目，再选择链接。</p>";
      return;
    }
    const parent = tree.find((p) => p.children.includes(x));
    const external = x.url.startsWith("https://");
    const opts = {
      "": root ? "只做下拉分组 · 需添加子栏目" : "请选择目标页面",
      ...Object.fromEntries(
        [...paths].map(([k, v]) => [k, (v ? v + "  " : "") + k]),
      ),
      external: "站外 HTTPS 网址",
    };
    if (x.url && !external && !paths.has(x.url))
      opts[x.url] = "已下架 · " + x.url;
    $("#stProps").innerHTML =
      `<h3>${root ? "一级栏目" : "子栏目 · " + e(name(parent))}</h3>
 <label>链接到${selector("navTarget", opts, external ? "external" : x.url)}</label>
 <label id="externalLink" ${external ? "" : "hidden"}>站外网址<input id="navUrl" maxlength="600" placeholder="https://…" value="${external ? e(x.url) : ""}"></label>
 <small>${root ? "有子栏目时自动显示下拉菜单。保留父级链接时，下拉第一项会打开原页面。" : "找不到目标？请先到「独立页面」发布，再返回这里添加。"}</small>
 ${Object.entries(languages)
   .map(
     ([c, l]) =>
       `<label>${l}名称${c === "en" ? " · 必填" : ""}<input data-label="${c}" maxlength="90" value="${e(x.labels[c] || "")}" placeholder="${c === "en" ? "Factory Tour" : "留空沿用英文"}"></label>`,
   )
   .join("")}
 <label class="check"><input type="checkbox" id="hideItem" ${x.hidden ? "checked" : ""}>隐藏此栏目${root ? "及其子栏目" : ""}</label>
 <button class="stDanger" id="removeNode">移除栏目</button>`;
    const update = () => {
      outline();
      preview();
    };
    const target = $("[name=navTarget]");
    target.onchange = () => {
      const value = target.value;
      $("#externalLink").hidden = value !== "external";
      x.url = value === "external" ? $("#navUrl").value.trim() : value;
      const doc = (o.standalone || []).find((p) => "/page/" + p.slug === value);
      const category = Object.entries(db.groups).find(
        ([k]) => "/products/" + k === value,
      );
      if (category && !x.labels.en) {
        const item = db.menuDefaults[0].children.find((a) => a.url === value);
        if (item) {
          x.labels = { ...item.labels };
          properties();
        }
      }
      if (doc && !x.labels.en) {
        for (const c in languages)
          x.labels[c] = (doc.words[c]?.title || "").slice(0, 90);
        properties();
      }
      update();
    };
    $("#navUrl").oninput = (ev) => {
      x.url = ev.target.value.trim();
      update();
    };
    $$("[data-label]").forEach(
      (b) =>
        (b.oninput = () => {
          x.labels[b.dataset.label] = b.value.trim();
          update();
        }),
    );
    $("#hideItem").onchange = (ev) => {
      x.hidden = ev.target.checked;
      update();
    };
    $("#removeNode").onclick = () => {
      if (
        !confirm(
          "移除此导航入口" +
            (x.children.length ? "和下属入口" : "") +
            "？关联页面将保留。",
        )
      )
        return;
      const list = root ? tree : parent.children;
      list.splice(list.indexOf(x), 1);
      selected = parent || tree[0];
      render();
    };
  }
  function render() {
    outline();
    properties();
    preview();
  }
  $("#addRoot").onclick = () => {
    if (tree.length >= 12) return toast("最多 12 个一级栏目");
    selected = blank();
    tree.push(selected);
    render();
    $("#stProps").scrollIntoView({ block: "nearest" });
  };
  $("#restoreMenu").onclick = () => {
    if (confirm("将默认菜单载入当前编辑区？保存后才会生效。")) {
      tree = structuredClone(db.menuDefaults);
      selected = tree[0];
      open.clear();
      render();
    }
  };
  $("[name=navlang]").onchange = (ev) => {
    language = ev.target.value;
    preview();
  };
  $("#applyMenu").onclick = guard(async () => {
    for (const r of allItems())
      if (!r.labels.en || (!r.url && !r.children.length)) {
        selected = r;
        const p = tree.find((x) => x.children.includes(r));
        if (p) open.add(p);
        render();
        throw Error("请补充英文名称和目标页面。分组至少要有一个子栏目。");
      }
    if (!tree.some(live) && !confirm("全部栏目均未显示，仍要发布吗？")) return;
    await publish({ ...o, topMenu: tree });
  });
  render();
}
