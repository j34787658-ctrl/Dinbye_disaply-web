// Each product has one stable group code. The header points to that group's live catalog.
function categoryPanel(el, o) {
  const custom = o.categories || [],
    menu = o.topMenu;
  const path = (id) => "/products/" + id;
  const where = (id) =>
    menu?.findIndex(
      (r) => r.url === path(id) || r.children.some((n) => n.url === path(id)),
    ) ?? 0;
  const caption = (node) => node.labels.zh || node.labels.en;
  const findParent = () =>
    menu?.findIndex(
      (r) =>
        r.url === "/products" ||
        r.children.some((c) => c.url === "/products") ||
        /^products$/i.test(r.labels.en) ||
        r.labels.zh === "产品中心",
    ) ?? 0;
  const save = async (next, msg) => {
    await api("save", {
      kind: "options",
      items: [next],
      settingsVersion: db.settingsVersion,
    });
    await load();
    toast(msg);
  };
  const labelsFor = (c) =>
    Object.fromEntries(
      Object.keys(languages).map((k) => [k, c.labels[k] || c.labels.en]),
    );
  function editCategory(c) {
    const fresh = !c;
    const parent = fresh ? findParent() : where(c.id);
    const form = modal(
      fresh ? "新增产品分类" : "编辑产品分类",
      `
 <label class="span">分类代码 · 保存后固定<input name="code" maxlength="50" required placeholder="led-posters" pattern="[a-z][a-z0-9]*(?:-[a-z0-9]+)*" ${fresh ? "" : "readonly"} value="${e(c?.id)}"><small id="categoryPath"></small></label>
 <label>英文名称<input name="en" required maxlength="70" placeholder="LED Posters" value="${e(c?.labels.en)}"></label>
 <label>中文名称<input name="zh" maxlength="70" placeholder="LED 海报屏" value="${e(c?.labels.zh)}"></label>
 <label class="span">上级产品分类（与导航位置分别设置）${selector(
   "parentGroup",
   {
     "": "独立分类",
     ...Object.fromEntries(
       Object.entries(db.groups)
         .filter(([id]) => !custom.some((x) => x.id === id))
         .map(([id, v]) => [id, v[1]]),
     ),
   },
   c?.parent || "",
 )}</label><details class="span stWords"><summary>德语、法语和西班牙语</summary>${["de", "fr", "es"].map((k) => `<label>${languages[k]}<input name="${k}" maxlength="70" value="${e(c?.labels[k])}"></label>`).join("")}</details>
 ${fresh && menu ? `<label class="span">加入顶部导航${selector("parent", Object.fromEntries([["-1", "稍后在「顶部导航」中添加"], ...menu.map((r, i) => [i, caption(r) + (r.hidden ? " · 已隐藏" : "")])]), String(parent))}</label>` : ""}
 <small class="span">${fresh ? (menu ? (parent < 0 ? "请选择要加入的一级栏目。" : "已定位 Products，可更改上级栏目。") : "默认会加入 Products（产品中心）。") : "修改名称不会改变链接。自定义菜单中单独改过的名称请在「顶部导航」调整。"}首款产品发布后展示分类，空分类自动收起。未翻译的名称沿用英文。</small>`,
      "保存分类",
    );
    const f = form.elements;
    f.code.oninput = () =>
      ($("#categoryPath").textContent =
        "分类网址  " + path(f.code.value || "led-posters"));
    f.code.oninput();
    form.onsubmit = guard(async () => {
      const id = f.code.value.trim();
      if (fresh && Object.hasOwn(db.groups, id))
        throw Error("该分类代码已存在");
      const category = {
        parent: f.parentGroup.value,
        id,
        labels: Object.fromEntries(
          Object.keys(languages).map((k) => [k, f[k].value.trim()]),
        ),
      };
      const next = structuredClone(o);
      next.categories = fresh
        ? [...custom, category]
        : custom.map((x) => (x.id === id ? category : x));
      if (next.topMenu) {
        if (fresh && +f.parent.value >= 0) {
          const root = next.topMenu[+f.parent.value];
          if (!root.children.some((n) => n.url === path(id)))
            root.children.push({
              labels: labelsFor(category),
              url: path(id),
              children: [],
            });
        } else if (!fresh) {
          const before = labelsFor(c),
            after = labelsFor(category);
          for (const r of next.topMenu)
            for (const x of [r, ...r.children])
              if (x.url === path(id))
                for (const k in languages)
                  if (x.labels[k] === before[k]) x.labels[k] = after[k];
        }
      }
      await api("save", {
        kind: "options",
        items: [next],
        settingsVersion: db.settingsVersion,
      });
      editor.close();
      await load();
      toast(fresh ? "已创建，点「添加产品」继续" : "分类已保存");
    });
  }
  function renderRow(id) {
    const g = db.groups[id],
      c = custom.find((x) => x.id === id);
    const list = db.products.filter((p) => p.group === id),
      count = list.filter((p) => p.active).length;
    const root = menu?.[where(id)];
    const visible =
      !menu ||
      menu.some(
        (p) =>
          !p.hidden &&
          (p.url === path(id) ||
            p.children.some((n) => !n.hidden && n.url === path(id))),
      );
    const label =
      c && !count
        ? "等待发布产品"
        : visible
          ? "导航 · " + (root ? caption(root) : "Products")
          : "未显示在导航";
    return `<div class="groupRow" data-groupcode="${id}"><div><b>${e(g[1])}</b><small>${e(g[0])} · ${id}</small></div>
 <div><span>${count} 款已发布 · ${list.length - count} 款草稿</span><small>${e(label)}</small></div>
 <div class="actions"><button class="stJump" data-newproduct="${id}">＋ 添加产品</button><button data-products="${id}">管理产品</button>
 ${count || !c ? `<a href="${path(id)}" target="_blank" rel="noopener">查看 ↗</a>` : ""}
 ${c ? `<button data-editgroup="${id}">编辑</button><button class="stDanger" data-deletegroup="${id}">删除</button>` : ""}</div></div>`;
  }
  el.innerHTML = `<div class="box stHead"><div><h3>分类与产品</h3><small>创建分类 → 添加产品 → 勾选「立即发布」并保存。更改下拉顺序请到「顶部导航」。</small></div><button class="btn" id="newCategory">＋ 新增分类</button></div>
 <div class="box"><h3>自定义分类 · ${custom.length}</h3>${custom.map((x) => renderRow(x.id)).join("") || "<small>尚未创建分类。可添加 LED 海报屏、会议预约屏等产品系列。</small>"}</div>
 <div class="box"><h3>内置分类</h3>${Object.keys(db.groups)
   .filter((id) => !custom.some((c) => c.id === id))
   .map(renderRow)
   .join("")}</div>`;
  $("#newCategory").onclick = () => editCategory();
  el.querySelectorAll("[data-editgroup]").forEach(
    (b) =>
      (b.onclick = () =>
        editCategory(custom.find((c) => c.id === b.dataset.editgroup))),
  );
  el.querySelectorAll("[data-deletegroup]").forEach(
    (b) =>
      (b.onclick = guard(async () => {
        const id = b.dataset.deletegroup;
        if (db.products.some((p) => p.group === id))
          throw Error("请先移走该分类的全部产品，包括草稿");
        if (confirm("删除此分类及对应的导航链接和 SEO 设置？"))
          await save(
            { ...o, categories: custom.filter((x) => x.id !== id) },
            "已删除空分类",
          );
      })),
  );
  for (const attr of ["newproduct", "products"])
    el.querySelectorAll("[data-" + attr + "]").forEach(
      (b) =>
        (b.onclick = () => {
          const code = b.dataset[attr];
          tab = "products";
          offset = 0;
          show();
          $("#filter").value = code;
          $("#filter").dispatchEvent(new Event("change"));
          $("#search").dispatchEvent(new Event("input"));
          window.scrollTo(0, 0);
          if (attr === "newproduct") edit(null, code);
        }),
    );
}
