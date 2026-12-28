// Dinbye 6.2 · Admin launch workspace
let pane62 = "company",
  law62 = "en/privacy",
  pick62 = "";
const parts62 = {
  company: "公司信息",
  media: "工厂与证书",
  gear: "配件参数",
  law: "政策审核",
  mail: "邮箱验证",
  timer: "自动重试",
};
const policies62 = {
  privacy: "隐私政策",
  cookies: "Cookie 政策",
  warranty: "质保期限",
  support: "售后服务",
  returns: "退换货",
  shipping: "运输与交付",
  terms: "使用条款",
  legal: "法律声明",
  copyright: "知识产权",
  disclaimer: "免责声明",
  accessibility: "无障碍声明",
};
const choices62 = (list, sel) =>
  Object.entries(list)
    .map(
      ([id, label]) =>
        `<option value="${e(id)}" ${id === sel ? "selected" : ""}>${e(label)}</option>`,
    )
    .join("");
const stamp62 = (val) => (val ? new Date(val).toLocaleString() : "暂无");
function deskLink62(k) {
  return `<button data-part="${k}" type="button" aria-pressed="${k === pane62}">${parts62[k]}</button>`;
}
async function workbench62(el) {
  const current = pane62;
  let dirty = false;
  el.innerHTML = `<div class="desk62"><div class="d62bar"><div><small>DINBYE　 /　6.4.2</small><h3>上线工作台</h3></div><a href="/about" target="_blank">查看 About ↗</a></div><div class="d62tabs">${Object.keys(parts62).map(deskLink62).join("")}</div><div id="area62" aria-live="polite">正在读取资料…</div></div>`;
  const area = el.querySelector("#area62");
  const alertLeave = () =>
    !dirty || confirm("当前表单有未保存的内容。确定离开？");
  area.oninput = () => (dirty = true);
  const nav = (k) => {
    if (!alertLeave()) return;
    pane62 = k;
    workbench62(el).catch((err) => toast(err.message));
  };
  el.querySelectorAll("[data-part]").forEach(
    (b) => (b.onclick = () => nav(b.dataset.part)),
  );
  const back = async (notice) => {
    dirty = false;
    await load();
    toast(notice);
  };
  const set = (html) => (area.innerHTML = html);
  const info = await api("workspace");
  if (!area.isConnected || current !== pane62) return;
  const { w, v, settings: s, showcase: c } = info;
  let ver = info.ver;
  const store = async (x) => {
    const result = await api("workspace", { ...x, ver });
    await back(result.notice);
  };
  const action = async (x) => {
    const result = await api("dispatch", x);
    await back(result.notice);
  };
  const brief = (heading, desc) =>
    `<div class="d62brief"><h3>${heading}</h3><p>${desc}</p></div>`;
  const note = (val) => `<div class="d62note">${val}</div>`;
  if (current === "company") {
    set(`<form id="co62" class="box form">${brief("公司与联系信息", "请填写可公开的资料。公司全称和城市显示在 About、页脚及联系页。其他资料显示在联系页。")}
 ${[
   ["operator", "公司英文全称"],
   ["city", "城市与国家"],
   ["office", "办公地址"],
   ["hours", "营业时间与时区"],
   ["email", "公开业务邮箱", "email"],
   ["extraEmails", "其他公开邮箱（英文逗号分隔）"],
   ["support", "售后邮箱", "email"],
   ["phone", "电话（含国家区号）"],
   ["whatsapp", "WhatsApp（只填数字）"],
   ["languages", "服务语言"],
   ["region", "服务地区"],
   ["reply", "回复时间"],
   ["privacyEmail", "隐私事务邮箱（勾选同步才更新）", "email"],
 ]
   .map(([key, t, type]) =>
     field(
       key,
       t,
       key === "privacyEmail"
         ? v.privacyEmail
         : ["email", "extraEmails", "phone", "whatsapp"].includes(key)
           ? s[key]
           : c[key],
       type || "text",
       key === "extraEmails" ? 'maxlength="350"' : 'maxlength="150"',
     ),
   )
   .join("")}
 ${field("intro", "联系页介绍 · 英文", c.intro, "area", 'maxlength="650"')}${field("introZh", "联系页介绍 · 中文", c.introZh, "area", 'maxlength="650"')}
 <label class="check span"><input type="checkbox" name="sync">将公司全称、地址和隐私事务邮箱同步到隐私中心（会更新同意版本，已发布政策正文需另行审核）</label>
 <div class="actions span"><button class="btn">保存并发布</button><a href="/contact" target="_blank">联系页 ↗</a>${jump61("company61", "企业展示卡片")}</div></form>`);
    wire61(area);
    $("#co62").onsubmit = guard(async (ev) => {
      const f = ev.target,
        x = Object.fromEntries(new FormData(f));
      x.sync = f.elements.sync.checked;
      if (x.sync && (!x.operator || !x.office || !x.privacyEmail))
        throw Error("同步时需填写主体、地址和隐私邮箱");
      await store({ ...x, task: "company" });
    });
  } else if (current === "media") {
    set(`<div class="box">${brief("工厂实景与授权证书", "上传后先保存为未发布项，只有管理员能通过本工作台预览。证书可上传图片或 PDF。不要上传身份证、客户图纸或未脱敏的保密文件。")}
 <form id="batch62" class="form"><label>分类<select name="kind"><option value="factory">工厂照片</option><option value="certificate">认证与授权资料</option></select></label>
 <label>选择文件（可多选）<input type="file" name="files" multiple required accept="image/png,image/jpeg,image/webp"></label>
 <small class="span">每份 ≤ ${db.features.r2 ? "5 MB" : "800 KB"} · JPG / PNG / WebP · 证书可用 PDF · 已使用 ${w.gallery.length} / 60　${db.features.scan ? "已接入扫描服务" : "仅做基础格式校验，上传前请查毒"}</small>
 <button class="btn">批量上传为草稿</button><output id="done62"></output></form></div>
 <small>请逐份保存。上移或移除会刷新整个列表。</small><div id="gallery62">${
   w.gallery
     .map(
       (a, i) => `<form class="box d62asset" data-idx="${i}">
 <div><a href="/api/showfile/${e(a.id)}" target="_blank">${a.pdf ? '<b class="d62pdf">PDF ↓</b>' : `<img loading="lazy" alt="预览" src="/api/showfile/${e(a.id)}">`}</a><small>${a.kind === "factory" ? "工厂相册" : "证书资料"} · ${a.on ? (a.expiry && a.expiry < new Date().toISOString().slice(0, 10) ? "已过期隐藏" : "已公开") : "未公开"}</small></div>
 <div class="form">${field("title", "英文标题", a.title)}${field("cn", "中文标题", a.cn)}${field("caption", "公开说明 · 推荐英文", a.caption)}${a.kind === "certificate" ? field("expiry", "有效期至（过期自动隐藏）", a.expiry, "date") : ""}
 <label class="check span"><input type="checkbox" name="rights" ${a.rights ? "checked" : ""}>我已确认资料真实且有权公开</label>
 <label class="check span"><input type="checkbox" name="on" ${a.on ? "checked" : ""}>在 About 下方公开，允许访客查看或下载</label>
 <div class="actions span"><button class="btn" value="save">保存此项</button>${i ? '<button value="up">上移</button>' : ""}<button value="remove">移除</button></div></div></form>`,
     )
     .join("") ||
   '<div class="box">还没有上传资料。可以先选择几张工厂照片。</div>'
 }</div>`);
    let edited = null;
    area.querySelectorAll(".d62asset").forEach((f) =>
      f.addEventListener("input", () => {
        if (!edited) edited = f;
      }),
    );
    const form = $("#batch62");
    form.elements.kind.onchange = () => {
      form.elements.files.value = "";
      form.elements.files.accept =
        "image/png,image/jpeg,image/webp" +
        (form.elements.kind.value === "certificate" ? ",application/pdf" : "");
    };
    form.onsubmit = guard(async (ev) => {
      if (edited && !confirm("上传后会刷新列表并丢弃未保存的编辑。确定继续？"))
        return;
      const files = [...form.elements.files.files],
        kind = form.elements.kind.value;
      if (w.gallery.length + files.length > 60) throw Error("最多 60 份资料");
      let ok = 0,
        errors = [];
      for (const file of files) {
        if (!area.isConnected) break;
        const fd = new FormData();
        fd.append("task", "upload");
        fd.append("file", file);
        fd.append("kind", kind);
        fd.append("ver", ver);
        $("#done62").textContent = "正在上传 " + file.name;
        try {
          await api("workspace", fd);
          ok++;
          ver = (await api("workspace")).ver;
        } catch (err) {
          errors.push(file.name + " · " + err.message);
          if (err.message.includes("其他窗口")) break;
        }
      }
      await back("已保存 " + ok + " 份资料");
      if (errors.length)
        alert("未成功上传，请核对以下文件和剩余的选择：\n" + errors.join("\n"));
    });
    area.querySelectorAll("[data-idx]").forEach(
      (f) =>
        (f.onsubmit = guard(async (ev) => {
          const a = w.gallery[+f.dataset.idx],
            op = ev.submitter?.value || "save";
          if (
            edited &&
            (edited !== f || op === "up") &&
            !confirm("当前还有其他未保存的编辑，确定继续并刷新列表？")
          )
            return;
          if (
            op === "remove" &&
            !confirm("从资料列表和前台移除？历史备份与原始文件将保留。")
          )
            return;
          await store({
            ...Object.fromEntries(new FormData(f)),
            task: "media",
            id: a.id,
            op,
            rights: f.elements.rights.checked,
            on: f.elements.on.checked,
          });
        })),
    );
  } else if (current === "gear") {
    renderGear62(set, back);
  } else if (current === "law") {
    const [locale, key] = law62.split("/"),
      page = v.pages[law62],
      draft = w.drafts[law62],
      audit = info.approved[law62],
      row = draft || page || {};
    const options = {
      en: "English",
      zh: "中文",
      de: "Deutsch",
      fr: "Français",
      es: "Español",
    };
    const summary = Object.entries(policies62).map(([id, name]) => {
      const k = locale + "/" + id;
      return [
        id,
        name +
          " · " +
          (v.pages[k]?.on
            ? info.approved[k]
              ? "已审"
              : "已上线待复核"
            : "未上线") +
          (w.drafts[k] ? " · 草稿" : ""),
      ];
    });
    set(`<div class="box">${brief("政策审核与发布", "支持五种语言。保存草稿保留原上线版本。请根据实际供货范围和目标市场审核，未填写的英文提纲不能直接发布。")}
 <div class="form"><label>政策<select id="lawkey62">${choices62(Object.fromEntries(summary), key)}</select></label><label>语言<select id="locale62">${choices62(options, locale)}</select></label></div>
 ${note((page?.on ? "已上线" : "尚未发布此语言") + (draft ? "　·　正在编辑草稿" : "") + (audit ? "　·　上次审核 " + e(audit.by) + " " + stamp62(audit.at) : ""))}
 <details><summary>对照已发布版本</summary><p class="d62copy">${e(page?.on ? page.title + "\n" + page.body : "无独立发布版本。隐私与 Cookie 可能使用基础说明，其余页面可能回退英文。")}</p></details>
 <form id="law62" class="form">${field("title", "标题", row.title)}${field("rev", "版本", row.rev || "1.0")}${field("at", "政策日期", row.at || new Date().toISOString().slice(0, 10), "date")}
 <div class="actions">${locale === "en" && (key === "privacy" || templates61[key]) ? '<button type="button" id="draft62">载入英文提纲</button>' : ""}<label>导入 UTF-8 文本<input type="file" accept=".txt,.md" id="import62"></label></div>
 <label class="span">正文 · ## 小标题<textarea name="body" maxlength="15000" rows="14">${e(row.body)}</textarea></label>
 <details class="span"><summary>预览当前文案</summary><p id="preview62" class="d62copy"></p></details>
 <label class="check span"><input type="checkbox" name="checked">我已核对适用主体、日期和全部条款，确认公开此稿。</label>
 <div class="actions span"><button value="draft">保存草稿</button><button class="btn" value="publish">审核并发布</button>${draft ? '<button value="discard">放弃草稿</button>' : ""}${page?.on ? '<button value="unpublish">下架当前版本</button>' : ""}</div></form></div>`);
    const f = $("#law62"),
      a = f.elements;
    if (key === "warranty" && ["zh", "en"].includes(locale)) {
      f.insertAdjacentHTML(
        "afterbegin",
        `<fieldset class="span d62warranty"><legend>添加质保期限条款</legend><div class="form">${field("period", "期限（月）", "", "number", 'min="1" max="600"')}${field("models", "适用型号与地区")}${field("start", "起算条件（按当前政策语言填写）")}<button id="clause62" type="button">插入正文末尾</button></div><small>插入后请审核正文，删除重复或冲突条款，补全例外条件与保修方式。</small></fieldset>`,
      );
      $("#clause62").onclick = () => {
        const period = Number(a.period.value),
          models = a.models.value.trim(),
          start = a.start.value.trim();
        if (
          !Number.isInteger(period) ||
          period < 1 ||
          period > 600 ||
          !models ||
          !start
        )
          return toast("请填写期限、型号与起算条件");
        const clause =
          locale === "zh"
            ? `## 质保期限\n适用范围：${models}。质保期为 ${period} 个月，起算条件为${start}。`
            : `## Warranty period\nCoverage: ${models}. The warranty period is ${period} months. Start date: ${start}.`;
        a.body.value = [a.body.value, clause].filter(Boolean).join("\n\n");
        dirty = true;
        update();
        a.body.focus();
      };
    }
    const update = () => {
      $("#preview62").textContent = a.title.value + "\n" + a.body.value;
      a.checked.checked = false;
    };
    update();
    f.addEventListener("input", (ev) => {
      if (ev.target !== a.checked) update();
    });
    for (const sel of [$("#locale62"), $("#lawkey62")]) {
      sel.oninput = (ev) => ev.stopPropagation();
      sel.onchange = () => {
        if (!alertLeave()) {
          $("#locale62").value = locale;
          $("#lawkey62").value = key;
          return;
        }
        law62 = $("#locale62").value + "/" + $("#lawkey62").value;
        dirty = false;
        nav("law");
      };
    }
    if ($("#draft62"))
      $("#draft62").onclick = () => {
        if (a.body.value && !confirm("替换表单内的文字？已发布版本保持不变。"))
          return;
        const template = templates61[key];
        a.title.value = key === "privacy" ? "Privacy Policy" : template[0];
        a.body.value =
          key === "privacy"
            ? policyDraft3(v)
            : template
                .slice(1)
                .map((s) => (s.startsWith("## ") ? s : "[[ " + s + " ]]"))
                .join("\n");
        dirty = true;
        update();
      };
    $("#import62").onchange = guard(async (ev) => {
      const file = ev.target.files[0];
      if (!file) return;
      if (!/\.(md|txt)$/i.test(file.name) || file.size > 65000)
        throw Error("请选择 65 KB 以内的 TXT 或 MD 文本");
      const text = await file.text();
      if (text.length > 15000 || text.includes("\u0000"))
        throw Error("请使用不超过 15000 字符的纯文本");
      if (!a.body.value || confirm("用文件替换当前表单正文？")) {
        a.body.value = text;
        dirty = true;
        update();
      }
    });
    f.onsubmit = guard(async (ev) => {
      const op = ev.submitter?.value || "draft";
      if (op !== "draft" && !confirm("确定" + ev.submitter.textContent + "？"))
        return;
      await store({
        ...Object.fromEntries(new FormData(f)),
        op,
        task: "policy",
        key: law62,
        checked: a.checked.checked,
      });
    });
  } else {
    const m = await api("dispatch");
    if (!area.isConnected) return;
    if (current === "mail") {
      set(`<div class="box">${brief("销售通知邮箱", "测试信包含一笔虚拟 E 系列需求，不写入客户名单。验证收件后，新询盘与待重试的销售邮件都将投递到选定地址。")}
 ${note("当前收件　" + e(m.to || "未配置") + "　·　" + (m.verified ? "收件确认 " + stamp62(m.verified) : "使用默认收件箱，尚未验证"))}
 <p>Resend 密钥　${m.hasKey ? "已配置" : "未配置，请在 Pages 的 Production 设置 RESEND_API_KEY Secret 再重新部署"}</p>
 <p>客户附件　${db.features.uploadEnabled ? (db.features.scan ? "已开启扫描" : "仅检查格式，未配置病毒扫描") + " · " + (db.features.r2 ? "R2 合计 5 MB" : "D1 每件 800 KB，合计 2 MB") + (db.features.sendFiles ? " · 允许随信发送" : " · 仅后台下载") : "已关闭。请检查安全设置、SCANNER 绑定或 ATTACHMENT_MODE 变量。"} </p>
 <form class="form" id="test62">${field("from", "发件邮箱 · 已验证域名", m.pending?.from || m.from || "quotes@notify.dinbyedisplay.com", "email", "required")}${field("to", "销售收件邮箱（最多 5 个，英文逗号分隔，首个主送，其余密送）", m.pending?.to || m.to || "info@dinbyedisplay.com", "text", "required")}
 <button class="btn" ${m.hasKey ? "" : "disabled"}>发送测试询盘</button></form>
 ${
   m.pending
     ? `<form class="form d62note" id="confirm62">${m.pending.to
         .split(",")
         .map((addr) =>
           field(
             "code",
             "发送至 " + e(addr) + " 的 6 位验证码（10 分钟）",
             "",
             "text",
             'pattern="[0-9]{6}" required inputmode="numeric" autocomplete="one-time-code"',
           ),
         )
         .join("")}<button class="btn">确认收件并启用</button></form>`
     : ""
 }
 <p>最近测试　${m.last ? stamp62(m.last.at) + " · " + (m.last.ok ? "服务商已接受" : "提交失败") : "暂无"}</p><small>每个收件箱均须验证。邮件含客户需求与允许随信发送的附件，回复时请核对客户地址。系统安全通知、客户回执和旧维护任务仍使用原环境变量。真实询盘需另用前台表单验证入库、收件及回复地址。</small>
 <div class="actions"><a href="/quote" target="_blank">打开前台询盘 ↗</a>${jump61("leads", "核对客户询盘")}${m.verified || m.pending ? '<button id="reset62">恢复默认收件箱</button>' : ""}</div></div>`);
      wire61(area);
      $("#test62").onsubmit = guard((ev) =>
        action({
          ...Object.fromEntries(new FormData(ev.target)),
          task: "probe",
        }),
      );
      if ($("#confirm62"))
        $("#confirm62").onsubmit = guard((ev) =>
          action({
            task: "confirm",
            code: new FormData(ev.target).getAll("code").join(","),
          }),
        );
      if ($("#reset62"))
        $("#reset62").onclick = guard(
          () =>
            confirm(
              "撤销后台邮箱设置并将询盘恢复至 info@dinbyedisplay.com？",
            ) && action({ task: "reset" }),
        );
    } else {
      const t = m.worker,
        beat = m.beat;
      set(`<div class="box">${brief("邮件自动重试 Worker", "独立定时任务每 15 分钟通知本站处理到期邮件。每次最多 3 条，失败记录保留在客户询盘。首次部署前请关闭旧维护 Worker 的 RETRY_MAIL，其他备份任务不变。")}
 ${note("待处理 " + m.queue.waiting + "　·　失败 " + m.queue.failed + "　·　服务商已接受 " + m.queue.accepted)}
 <div class="actions"><button id="run62" ${m.mailReady ? "" : "disabled"}>立即处理到期队列</button>${jump61("leads", "检查询盘")}</div>
 <p>目标主站　${e(m.origin || "未设置 HTTPS SITE_ORIGIN")}</p><p>定时任务　${t ? e(t.name) + " · " + (t.active ? "已部署" : t.stage === "running" ? "暂停处理" : "未完成，请重试") + " · " + e(t.origin) : "未部署"}</p>
 <p>最近一次自动执行　${beat ? stamp62(beat.at) + " · " + e(beat.detail) : "尚无运行记录"}</p>
 <p>部署授权　${m.ready ? "已填写，部署时校验" : "未配齐。首次部署时，需在 Pages 设置 SITE_ORIGIN、DINBYE_CF_ACCOUNT 和 DINBYE_DEPLOY_TOKEN（Secret），保存后重新部署。"}</p>
 <small>请仅在正式站执行。使用目标账户短期 Workers Scripts Write 权限，成功后撤销令牌并移除部署 Secret。此处不接收明文密钥。已有任务移除令牌后仍可正常运行及暂停。若已使用旧版自动重试，请勿并行运行。</small>
 <div class="actions">${!t?.active || t.origin !== m.origin ? `<button class="btn" id="deploy62" ${m.verified && m.ready ? "" : "disabled"}>${t ? "重新部署" : "部署独立 Worker"}</button>` : ""}${t?.stage === "running" ? `<button id="switch62">${t.active ? "暂停处理" : "恢复处理"}</button>` : ""}<button id="fresh62">刷新状态</button></div>
 ${m.verified ? "" : "<small>请先在「邮箱验证」完成收件验证。</small>"}</div>`);
      wire61(area);
      $("#fresh62").onclick = () => nav("timer");
      $("#run62").onclick = guard(
        () =>
          confirm("将向当前销售邮箱发送已到期的通知，确认执行？") &&
          action({ task: "run" }),
      );
      if ($("#deploy62"))
        $("#deploy62").onclick = guard(
          () =>
            prompt(
              "将在 Cloudflare 创建或更新专用 Worker 和定时任务，可能产生用量。确认目标主站及账户后，输入 DEPLOY",
            ) === "DEPLOY" && action({ task: "deploy", confirm: "DEPLOY" }),
        );
      if ($("#switch62"))
        $("#switch62").onclick = guard(() =>
          action({ task: t.active ? "pause" : "resume" }),
        );
    }
  }
}
function renderGear62(set, back) {
  const gear = db.products
    .filter(
      (p) =>
        p.group === "gear" || !p.specs?.trim() || p.id.startsWith("accessory-"),
    )
    .sort((a, b) => Number(!!a.specs?.trim()) - Number(!!b.specs?.trim()));
  const hints = [
    [
      "Wireless standard|无线标准",
      "Output resolution|输出分辨率",
      "Connection|接口",
      "Compatibility|兼容系统",
    ],
    [
      "Compatible panels|适配型号",
      "Power supply|供电",
      "Tip type|笔尖类型",
      "Functions|支持功能",
    ],
    [
      "Pickup range|拾音距离",
      "Interface|接口",
      "Polar pattern|指向性",
      "Power supply|供电",
    ],
    [
      "Video resolution|视频分辨率",
      "Field of view|视场角",
      "Frame rate|帧率",
      "Interface|接口",
    ],
  ];
  const stands = [
    "Supported sizes|适配尺寸",
    "Load capacity|最大承重",
    "VESA pattern|安装孔距",
    "Dimensions|外形尺寸",
    "Installation|安装方式",
  ];
  set(`<div class="box"><h3>逐款核对配件参数</h3><p>列出配件及缺少规格的其他产品。空行自动跳过。请按工程确认的资料填写，数值带单位，前台各语言共用参数值。</p><div class="actions">${jump61("products", "添加新产品")}${jump61("audit61", "完整资料核查")}</div>
 <div class="d62gear"><div id="gearList62">${gear.map((p) => `<button data-gear="${e(p.id)}"><strong>${e(p.cn || p.name)}</strong><small>${p.specs?.trim() ? "已填参数" : "缺少参数"} · ${p.active ? "公开" : "草稿"}</small></button>`).join("") || "没有缺少参数的记录"}</div><div id="gearForm62"></div></div></div>`);
  wire61($("#area62"));
  let changed = false;
  function choose(id) {
    if (changed && !confirm("有未保存的修改，切换配件？")) return;
    changed = false;
    pick62 = id;
    const p = gear.find((x) => x.id === id);
    if (!p) return;
    $$("[data-gear]").forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.gear === id)),
    );
    const data = p.specs?.trim()
      ? p.specs.split("\n")
      : id.startsWith("accessory-")
        ? hints[+id.split("-")[1]] || stands
        : [""];
    const row = (text = "") => {
      const [en = "", cn = "", ...val] = text.split("|");
      return `<div class="spec62"><input aria-label="英文名称" value="${e(en)}" placeholder="英文名称"><input aria-label="中文名称" value="${e(cn)}" placeholder="中文名称"><input aria-label="参数值" value="${e(val.join("|"))}" placeholder="参数值及单位"><button type="button" aria-label="删除参数">×</button></div>`;
    };
    $("#gearForm62").innerHTML =
      `<form id="spec62"><h3>${e(p.name)}</h3><small>${e(p.id)} · ${p.active ? `<a href="/product/${e(p.id)}" target="_blank">查看当前产品 ↗</a>` : "未公开"}</small><div id="rows62">${data.map(row).join("")}</div>
 <button type="button" id="plus62">＋ 新增参数</button><label class="check"><input type="checkbox" name="active" ${p.active ? "checked" : ""}>向访客公开产品</label>
 <label class="check"><input type="checkbox" name="review">已对照原始资料核实本次公开参数</label>
 <button class="btn">保存此产品</button></form>`;
    const f = $("#spec62");
    const mark = () => {
      changed = true;
      f.elements.review.checked = false;
    };
    f.oninput = (ev) => {
      if (ev.target !== f.elements.review) mark();
    };
    $("#rows62").onclick = (ev) => {
      if (ev.target.tagName === "BUTTON") {
        ev.target.parentNode.remove();
        mark();
      }
    };
    $("#plus62").onclick = () => {
      $("#rows62").insertAdjacentHTML("beforeend", row());
      mark();
    };
    f.onsubmit = guard(async () => {
      const specs = $$(".spec62")
        .map((item) =>
          [...item.querySelectorAll("input")].map((v) => v.value.trim()),
        )
        .filter((parts) => parts[2]);
      if (specs.some((v) => !v[0] || v.some((k) => k.includes("|"))))
        throw Error("请填写英文参数名，内容中不要使用竖线");
      const active = f.elements.active.checked;
      if (active && (!specs.length || !f.elements.review.checked))
        throw Error("公开前请填写参数并勾选核实，或取消公开保存为草稿");
      const product = {
        ...p,
        specs: specs.map((x) => x.join("|")).join("\n"),
        active,
      };
      await api("save", {
        kind: "products",
        items: [product],
        baseProducts: { [p.id]: p },
      });
      await back("已保存 " + (p.cn || p.name));
    });
  }
  if (gear.length) choose(gear.find((p) => p.id === pick62)?.id || gear[0].id);
  $$("[data-gear]").forEach((b) => (b.onclick = () => choose(b.dataset.gear)));
}
