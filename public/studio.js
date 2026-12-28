// Admin-only actions are additionally checked by Pages Functions.
async function studio3(el, o) {
  const v = o.v3 || {},
    strings = {
      access: "查阅",
      delete: "删除",
      change: "更正",
      object: "反对或限制",
      complaint: "投诉",
      export: "导出",
      stop: "退订",
      pending: "待核验",
      verified: "已核验",
      done: "已办结",
      active: "已订阅",
      off: "已退订",
    };
  const box = (t, html) =>
    `<section class="box studio"><h3>${t}</h3>${html}</section>`;
  const table = (heads, rows) =>
    `<div class="scroll3"><table><thead><tr>${heads
      .split("|")
      .map((h) => "<th>" + h + "</th>")
      .join(
        "",
      )}</tr></thead><tbody>${rows.map((row) => "<tr>" + row.map((val) => "<td>" + val + "</td>").join("") + "</tr>").join("") || '<tr><td colspan="10">暂无记录</td></tr>'}</tbody></table></div>`;
  const date = (iso) => e(iso?.slice(0, 16).replace("T", " ") || "—");
  const input = (name, label, value = v[name], type = "text") =>
    `<label>${label}<input type="${type}" name="${name}" value="${e(value)}"></label>`;
  const pair = (name, label) =>
    text2(name, label, (v[name] || []).map((x) => x.join("|")).join("\n"), 4);
  const submit = '<button class="btn span">保存并发布</button>';
  const publish3 = async (fields) => publish({ ...o, v3: { ...v, ...fields } });
  function configForm(html, convert = (x) => x) {
    el.insertAdjacentHTML(
      "beforeend",
      box("配置", `<form class="form" id="vconfig">${html}${submit}</form>`),
    );
    $("#vconfig").onsubmit = guard(async (ev) =>
      publish3(convert(Object.fromEntries(new FormData(ev.target)))),
    );
  }
  const split = (x) =>
    x
      .split("\n")
      .map((s) => s.trim())
      .filter(Boolean);
  const entries = (str) =>
    split(str).map((s) => s.split("|").map((x) => x.trim()));
  if (tab === "policies" || tab === "brand") {
    const policy = tab === "policies";
    const names = policy
      ? {
          privacy: "隐私政策",
          cookies: "Cookie 政策",
          terms: "使用条款",
          legal: "法律声明",
          disclaimer: "免责声明",
          copyright: "知识产权",
          warranty: "保修政策",
          returns: "退换货政策",
          shipping: "运输政策",
          support: "售后服务",
          accessibility: "无障碍声明",
        }
      : {
          story: "品牌故事",
          factory: "工厂参观",
          capacity: "生产能力",
          research: "研发能力",
          markets: "全球市场",
          "after-sales": "售后服务",
          quality: "质量控制",
          certificates: "资质认证",
          oem: "OEM / ODM",
          projects: "项目案例",
          reviews: "客户评价",
          team: "团队",
          exhibitions: "展会",
          faq: "常见问题",
          technical: "技术支持",
          distributors: "经销合作",
          market: "国家落地页",
        };
    const saved = Object.entries(v.pages || {}).filter(
      ([key]) =>
        !!names[key.split("/")[1]] || (!policy && key.includes("/market-")),
    );
    const toPath = (k) =>
      ["privacy", "cookies"].includes(k)
        ? "/" + k
        : policy
          ? "/policy/" + k
          : k.startsWith("market-")
            ? "/markets/" + k.slice(7)
            : "/company/" + k;
    el.innerHTML =
      box(
        policy ? "五语政策管理" : "企业形象与市场页面",
        `<p>${policy ? "首页隐私设置和 Cookie 说明有基础文案。请在这里发布经审核的正式政策。" : "请仅发布真实资料。没有内容的栏目自动隐藏。"} 已发布页面在没有对应译文时优先使用英语。保存时自动生成内容快照。</p>
 <form class="form" id="pages3"><label>栏目${selector("slug", names)}</label><label>语言${selector("code", languages)}</label>${policy ? "" : input("market", "市场代码 · 如 us", "")}
 ${input("title", "页面标题", "")}${input("rev", "版本号", "1.0")}${input("at", "发布日期", new Date().toISOString().slice(0, 10), "date")}
 ${text2("body", "正文 · 支持 ## 标题、- 列表、**加粗**、[文字](https://...)", "", 10)}
 <label>封面图${selector("image", { "": "不使用封面", ...Object.fromEntries([...(v.media || []), ...db.products.map((p) => ({ url: p.image, alt: p.name }))].map((m) => [m.url, m.alt || m.url])) })}</label><label class="check"><input type="checkbox" name="on"> 发布此语言</label>
 <small class="span" id="path3"></small><button class="btn span">保存此页面</button></form>`,
      ) +
      box(
        "已保存的页面",
        table(
          "语言与路径|标题|版本|发布日|状态",
          saved.map(([k, val]) => [
            `<button data-page="${e(k)}">${e(k)}</button>`,
            e(val.title),
            e(val.rev),
            e(val.at),
            val.on ? "已发布" : "草稿",
          ]),
        ),
      );
    const f = $("#pages3").elements;
    if (policy) {
      $("#pages3").insertAdjacentHTML(
        "beforebegin",
        '<small>隐私与 Cookie 页面在未填写时使用基础说明。请结合经营主体、联系方式、法律依据、保存期限、接收方、跨境安排和投诉渠道审核后再发布。模板中的 [[ 占位符 ]] 必须替换。</small><button id="draft3">填入英文隐私政策草稿</button>',
      );
      $("#draft3").onclick = () => {
        if (!confirm("将载入英文隐私政策草稿，丢弃本表单未保存的修改。继续？"))
          return;
        f.slug.value = "privacy";
        f.code.value = "en";
        update();
        f.title.value = "Privacy Policy";
        f.on.checked = false;
        f.body.value = policyDraft3(v);
      };
    }

    const slug = () =>
      f.slug.value === "market"
        ? "market-" + f.market.value.trim()
        : f.slug.value;
    const update = () => {
      if (f.market)
        f.market.closest("label").hidden = f.slug.value !== "market";
      const k = slug(),
        x = v.pages?.[f.code.value + "/" + k] || {};
      for (const name of ["title", "body", "image"])
        f[name].value = x[name] || "";
      f.rev.value = x.rev || "1.0";
      f.at.value = x.at || new Date().toISOString().slice(0, 10);
      f.on.checked = !!x.on;
      $("#path3").textContent =
        "地址 " + (f.code.value === "en" ? "" : "/" + f.code.value) + toPath(k);
    };
    f.slug.onchange = update;
    f.code.onchange = update;
    if (policy) templatesUI61();
    if (f.market) f.market.onchange = update;
    update();
    $$("[data-page]").forEach(
      (b) =>
        (b.onclick = () => {
          const [code, k] = b.dataset.page.split("/");
          f.code.value = code;
          f.slug.value = k.startsWith("market-") ? "market" : k;
          if (f.market) f.market.value = k.slice(7);
          update();
          f.title.focus();
        }),
    );
    $("#pages3").onsubmit = guard(async () => {
      if (slug() === "market-") throw Error("请填写市场代码");
      const k = f.code.value + "/" + slug();
      const page = Object.fromEntries(
        ["title", "body", "image", "rev", "at"].map((n) => [n, f[n].value]),
      );
      page.on = f.on.checked;
      await publish3({
        pages: { ...v.pages, [k]: page },
        ...(policy && page.on
          ? { version: new Date().toISOString().slice(0, 19) }
          : {}),
      });
    });
    return;
  }
  if (tab === "privacy") {
    const { requests, subs, receipts } = await api("privacy-admin");
    const actions = (x) =>
      x.state === "done"
        ? "—"
        : (x.state === "pending"
            ? '<button data-action="verify">人工核验</button>'
            : (["access", "export"].includes(x.kind)
                ? '<button data-action="export">导出供审核</button>'
                : x.kind === "delete"
                  ? '<button data-action="delete">执行删除</button>'
                  : x.kind === "change"
                    ? '<button data-action="correct">更正</button>'
                    : "") + ' <button data-action="resolve">办结</button>') +
          ' <button data-action="reject">驳回</button>';
    const checks = [
      !v.controller && "经营主体",
      !v.privacyEmail && "隐私联系邮箱",
      !v.address && "通信地址",
      !v.pages?.["en/privacy"]?.on && "正式英文隐私政策",
      !v.leadDays && "询盘留存安排",
      !db.features.otp && "管理员动态验证码",
    ].filter(Boolean);
    el.innerHTML =
      (checks.length
        ? box("上线核对", "<p>待核实 · " + checks.join("、") + "</p>")
        : "") +
      box(
        "隐私申请 · UTC",
        `<p>核对身份与范围后处理。导出结果仅供管理员复核。请人工核查附件、其他会话、历史备份及外部 CRM 和邮箱副本。办结前先回复申请人。</p>` +
          table(
            "申请|申请人 / 说明|状态|操作",
            requests.map((x) => [
              date(x.at) +
                "<br>" +
                e(strings[x.kind]) +
                "<br><small>" +
                e(x.id) +
                "</small>",
              e(x.email) + "<br>" + e(x.note),
              e(strings[x.state]),
              `<div class="actions" data-id="${e(x.id)}">${actions(x)}</div>`,
            ]),
          ),
      ) +
      box(
        "产品邮件 · 未确认的邮箱请勿营销",
        table(
          "邮箱|状态|时间|操作",
          subs.map((x) => [
            e(x.email),
            e(strings[x.state]),
            date(x.at),
            x.state !== "off"
              ? `<button data-stop="${e(x.email)}">退订</button>`
              : "—",
          ]),
        ),
      ) +
      box(
        "最近 50 次偏好选择",
        table(
          "时间|版本|允许项目|凭证",
          receipts.map((x) => [
            date(x.at),
            e(x.version),
            e(
              (JSON.parse(x.choices).revoked
                ? "已撤回"
                : Object.keys(JSON.parse(x.choices))
                    .filter((k) => JSON.parse(x.choices)[k])
                    .join(" / ")) || "仅必要",
            ),
            e(x.receipt.slice(0, 8)),
          ]),
        ),
      );
    $$("[data-action]").forEach(
      (b) =>
        (b.onclick = guard(async () => {
          const id = b.parentNode.dataset.id,
            act = b.dataset.action,
            x = { id, act };
          if (act === "verify") {
            x.reference = prompt(
              "完成线下身份核验后，输入凭证编号（不含证件信息）",
            );
            if (!x.reference) return;
          } else if (act === "delete") {
            if (
              prompt(
                "将删除该邮箱全部询盘、附件、跟进、订阅及关联会话。核实无留存义务后输入 DELETE",
              ) !== "DELETE"
            )
              return;
            x.confirm = "DELETE";
          } else if (act === "correct") {
            x.name = prompt("输入核实后的姓名");
            if (!x.name) return;
            x.company = prompt("输入核实后的公司名，留空将清除公司信息");
            if (x.company === null || !confirm("更新同邮箱下的全部询盘？"))
              return;
          } else if (
            act !== "export" &&
            !confirm("确认处理并清除该申请的联系方式与说明？")
          )
            return;
          const result = await api("manage-request", x);
          if (act === "export") return downloadJSON(result, "Privacy-review");
          await load();
          toast(result.more ? "还有剩余记录，请继续执行删除" : "已处理");
        })),
    );
    $$("[data-stop]").forEach(
      (b) =>
        (b.onclick = guard(async () => {
          if (confirm("确认停止该邮箱订阅？")) {
            await api("opt-out", { email: b.dataset.stop });
            await load();
          }
        })),
    );
    configForm(
      input("controller", "真实经营主体") +
        input("address", "联系地址") +
        input("privacyEmail", "隐私邮箱", v.privacyEmail, "email") +
        input("version", "隐私授权版本 · 修改后重新询问", v.version || "3.0"),
    );
    return;
  }
  if (tab === "security") {
    const { events, sessions, self, jobs } = await api("security");
    el.innerHTML =
      box(
        "会话管理 · UTC",
        table(
          "账号|时间|地区 / 设备|操作",
          sessions.map((x) => [
            e(x.actor),
            date(x.at),
            e(x.region) + " · " + e(x.device),
            x.id === self
              ? "当前登录"
              : `<button data-revoke="${e(x.id)}">退出</button>`,
          ]),
        ),
      ) +
      box(
        "安全配置",
        Object.entries({
          otp: "本账号动态验证码",
          scan: "上传扫描服务",
          alerts: "登录邮件提醒",
          ack: "询盘确认邮件",
        })
          .map(
            ([k, label]) =>
              `<p>${label}　${db.features[k] ? "已配置" : "未配置"}</p>`,
          )
          .join("") +
          "<small>密钥由 Cloudflare Secrets 管理。详见 README。</small>",
      ) +
      box(
        "维护记录",
        table(
          "任务|时间|结果",
          jobs.map((x) => [e(x.key), date(x.at), e(x.detail)]),
        ) +
          '<p>天数为 0 表示不清理。已关闭询盘按创建日计算，客服按最后消息计算。保存天数后可由定时任务执行。</p><button id="cleanup">按已保存规则执行清理</button>',
      );
    configForm(
      [
        ["leadDays", "已关闭询盘及附件"],
        ["chatDays", "不活跃会话"],
        ["requestDays", "已办结隐私申请"],
        ["logDays", "操作及授权日志"],
      ]
        .map(([k, n]) => input(k, n + " · 天", v[k] || 0, "number"))
        .join(""),
    );
    el.insertAdjacentHTML(
      "beforeend",
      box(
        "最近 100 条操作记录 · 请求记录不代表操作成功",
        table(
          "时间|用户|事件|目标",
          events.map((x) => [date(x.at), e(x.actor), e(x.event), e(x.detail)]),
        ),
      ),
    );
    $$("[data-revoke]").forEach(
      (b) =>
        (b.onclick = guard(async () => {
          if (confirm("强制此账号会话退出？")) {
            await api("revoke", { id: b.dataset.revoke });
            await load();
          }
        })),
    );
    $("#cleanup").onclick = guard(async () => {
      if (confirm("立即按已保存的规则永久删除到期资料？")) {
        await api("cleanup", {});
        await load();
      }
    });
    await securityDesk(el);
    return;
  }
  if (tab === "marketing") {
    const { missing } = await api("seo-report");
    const { list } = await api("crm");
    const count = Object.create(null);
    for (const row of list) {
      const x = JSON.parse(row.body),
        k = x.source || "未授权或无来源";
      count[k] = (Number(count[k]) || 0) + 1;
    }
    const repeats = { name: new Map(), text: new Map() };
    const norm = (v) =>
      String(v || "")
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();
    for (const item of [...db.products, ...db.posts, ...db.news].filter(
      (x) => x.active,
    ))
      for (const k of Object.keys(repeats)) {
        const v = norm(item[k]);
        if (v) repeats[k].set(v, (repeats[k].get(v) || 0) + 1);
      }
    const searchRows = searchStats(Object.entries(count));
    el.innerHTML =
      box(
        "搜索与 AI 渠道询盘",
        (searchRows.length
          ? table(
              "识别渠道|询盘数",
              searchRows.map(([s, n]) => [e(s), e(n)]),
            )
          : "<p>暂无可识别的搜索或 AI 渠道询盘</p>") +
          "<small>当前客户列表中带来源标记的询盘，包含 UTM 活动。来源无法证明 AI 引用。</small>",
      ) +
      box(
        "询盘来源",
        table(
          "渠道|询盘数",
          Object.entries(count).map(([s, n]) => [e(s), e(n)]),
        ),
      ) +
      box(
        "SEO 检查 · 多语言与采购问答",
        table(
          "已发布内容|改进建议",
          [...db.products, ...db.posts, ...db.news]
            .filter((x) => x.active)
            .map((x) => [
              e(x.name),
              [
                x.name.length > 65 ? "标题偏长" : "",
                x.text.length < 60 ? "补充英文介绍" : "",
                ...["de", "es", "fr"]
                  .filter(
                    (k) =>
                      !x[k + "Name"] || !x[k] || norm(x[k]) === norm(x.text),
                  )
                  .map((k) => "请核实 " + k.toUpperCase() + " 翻译"),
                repeats.name.get(norm(x.name)) > 1 ? "英文名称重复" : "",
                repeats.text.get(norm(x.text)) > 1 ? "英文正文重复" : "",
                x.group && !x.faq ? "补充采购常见问题" : "",
                !x.cn || !x.zh ? "补充中文内容" : "",
                x.group && !x.specs ? "补充选型参数" : "",
                x.group && !x.sizes ? "核实尺寸范围" : "",
                !x.image ? "缺少图片" : "",
              ]
                .filter(Boolean)
                .join(" · ") || "通过基础检查",
            ]),
        ),
      ) +
      box(
        "最近 404 · 仅保留规范路径",
        table(
          "路径|次数|最近时间",
          missing.map((x) => [e(x.path), x.hits, date(x.last)]),
        ),
      );
    if (db.features.ai) {
      el.insertAdjacentHTML(
        "beforeend",
        box(
          "AI 关键词建议",
          '<div class="actions">' +
            selector(
              "target3",
              Object.fromEntries(db.products.map((x) => [x.id, x.name])),
            ) +
            '<button id="keySuggest">生成建议</button></div><p id="keyResult"></p>',
        ),
      );
      $("#keySuggest").onclick = guard(async () => {
        const product = db.products.find(
          (x) => x.id === $("[name=target3]").value,
        );
        $("#keyResult").textContent = (
          await api("ai", {
            mode: "keywords",
            text: product.name + " " + product.specs,
          })
        ).text;
      });
    }
    configForm(
      input("searchCode", "Google Search Console 验证码") +
        input("ga", "GA4 · G-…") +
        input("gtm", "Tag Manager · GTM-…") +
        input("ads", "Google Ads · AW-…") +
        input("pixel", "Meta Pixel · 数字 ID") +
        pair("redirects", "301 站内跳转 · 每行 /旧路径|/新路径") +
        `<label class="check span"><input type="checkbox" name="catalogCTA" ${v.catalogCTA ? "checked" : ""}>下载中心增加目录索取入口，保留直接下载</label><small class="span">GA4 在允许分析后加载，广告需营销许可，GTM 需两项许可。只填写已审核的 ID。渠道来源限已授权的访问。</small>`,
      (x) => ({
        ...x,
        redirects: entries(x.redirects),
        catalogCTA: !!x.catalogCTA,
      }),
    );
    return;
  }
  if (tab === "assets") {
    el.innerHTML = box(
      "素材库 · 公开图片",
      `<form class="actions" id="newMedia"><input name="file" type="file" accept="image/jpeg,image/png,image/webp" required><input name="alt" placeholder="图片说明" required><button class="btn">上传图片</button></form><div class="mediaGrid">${(v.media || []).map((m, i) => `<figure><img src="${e(m.url)}" alt="${e(m.alt)}"><figcaption>${e(m.alt)}</figcaption><button data-copy="${e(m.url)}">复制地址</button> <button data-dropmedia="${i}">移出库</button></figure>`).join("")}</div>`,
    );
    $("#newMedia").onsubmit = guard(async (ev) => {
      if (v.media?.length >= 120) throw Error("素材库已满");
      const fd = new FormData(ev.target),
        res = await api("upload", fd);
      await publish3({
        media: [...(v.media || []), { url: res.image, alt: fd.get("alt") }],
      });
    });
    $$("[data-copy]").forEach(
      (b) =>
        (b.onclick = guard(async () => {
          await navigator.clipboard.writeText(location.origin + b.dataset.copy);
          toast("已复制");
        })),
    );
    $$("[data-dropmedia]").forEach(
      (b) =>
        (b.onclick = guard(async () => {
          if (confirm("移出素材库？已引用图片仍可访问。"))
            await publish3({
              media: v.media.filter((_, i) => i !== +b.dataset.dropmedia),
            });
        })),
    );
    configForm(
      input("announcement", "页顶公告") +
        pair("nav", "页脚快捷菜单 · 每行 标题|/站内路径") +
        text2(
          "replies",
          "客服快捷回复 · 每行一条",
          (v.replies || []).join("\n"),
        ),
      (x) => ({ ...x, nav: entries(x.nav), replies: split(x.replies) }),
    );
  }
}

async function protect3(value, secret, mode = "lock") {
  const enc = new TextEncoder();
  const from64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const b64 = (b) => {
    let out = "";
    const a = new Uint8Array(b);
    for (let i = 0; i < a.length; i += 16384)
      out += String.fromCharCode(...a.subarray(i, i + 16384));
    return btoa(out);
  };
  const lock = mode === "lock",
    iv = lock ? crypto.getRandomValues(new Uint8Array(12)) : from64(value.iv);
  let key, salt;
  if (!lock && value.format === "Dinbye-job-1") {
    if (!/^[0-9a-fA-F]{64}$/.test(secret))
      throw Error("请输入备份任务使用的 64 位十六进制密钥");
    key = await crypto.subtle.importKey(
      "raw",
      Uint8Array.from(secret.match(/../g), (k) => parseInt(k, 16)),
      "AES-GCM",
      false,
      ["decrypt"],
    );
  } else {
    if (secret.length < 16) throw Error("备份密码至少 16 位");
    salt = lock
      ? crypto.getRandomValues(new Uint8Array(16))
      : from64(value.salt);
    const master = await crypto.subtle.importKey(
      "raw",
      enc.encode(secret),
      "PBKDF2",
      false,
      ["deriveKey"],
    );
    key = await crypto.subtle.deriveKey(
      { name: "PBKDF2", hash: "SHA-256", iterations: 600000, salt },
      master,
      { name: "AES-GCM", length: 256 },
      false,
      ["encrypt", "decrypt"],
    );
  }
  if (lock)
    return {
      format: "Dinbye-lock-1",
      iv: b64(iv),
      salt: b64(salt),
      data: b64(
        await crypto.subtle.encrypt(
          { name: "AES-GCM", iv },
          key,
          enc.encode(JSON.stringify(value)),
        ),
      ),
    };
  try {
    return JSON.parse(
      new TextDecoder().decode(
        await crypto.subtle.decrypt(
          { name: "AES-GCM", iv },
          key,
          from64(value.data),
        ),
      ),
    );
  } catch {
    throw Error("密码错误或文件已损坏");
  }
}

function policyDraft3(v) {
  return `## Who is responsible
This site is operated by ${v.controller || "[[ full legal entity ]]"}, ${v.address || "[[ business address ]]"}. Contact us at ${v.privacyEmail || "[[ privacy contact ]]"}. [[ Add any required local representative or data protection officer contact. ]]
## Information and purposes
We use your name, work email, optional company and location, messages, product choices, quantities, meeting preferences and files to respond to requests and prepare quotations. We record the time, type and status of requests. We may assign them to sales staff for follow-up. A meeting request or sample inquiry does not guarantee availability.
Hosting and security services process network and technical information to deliver the site and prevent abuse. We record consent choices, account activity and requests to exercise data rights. Please avoid sending confidential material.
## Legal grounds
[[ For each purpose specify the applicable legal basis, any legitimate interests, any legal obligation and whether information is required. Explain what happens if it is omitted. ]]
## Choices and communications
Use Privacy settings to change optional storage, analytics, advertising and external video choices. With analytics enabled we may associate the source and landing page with your inquiry. You may request a quotation without subscribing. If you choose product updates, confirm the email we send. You can unsubscribe in Privacy settings. Withdrawing consent does not affect earlier lawful use.
## Service providers and international transfers
We use Cloudflare for hosting. [[ Identify actual email, CRM, analytics, storage, scanning and advertising providers, the countries where data is accessed, applicable safeguards and how to request a copy. ]]
## Retention
[[ Give the actual periods or criteria for open and closed inquiries, attachments, chats, orders, analytics, security records, preferences and backup rotation, including any legal exceptions. ]]
## Your rights
Depending on your location, you may request access, a copy, correction, restriction, objection or deletion. Use Privacy settings or contact us directly. We may verify your identity before taking action. You may also complain to the relevant data protection authority. [[ Add relevant regulator, appeal information and any local disclosures. ]]
## Changes
The version and publication date appear above. We will communicate material changes where required.`;
}
