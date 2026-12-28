function stepDialog(otp) {
  return new Promise((resolve, reject) => {
    const d = document.createElement("dialog");
    d.className = "d6check";
    d.innerHTML = `<form><h2>确认敏感操作</h2><p>再次验证后，本设备在 3 分钟内可执行敏感操作。</p><label>当前账号密码<input name="password" type="password" required autocomplete="current-password" autofocus></label>${otp ? '<label>动态验证码 · 请等待下一组新验证码<input name="otp" required pattern="[0-9]{6}" inputmode="numeric" autocomplete="one-time-code"></label>' : ""}<p role="alert"></p><div class="actions"><button type="button">取消</button><button class="btn">确认身份</button></div></form>`;
    document.body.append(d);
    const f = d.querySelector("form");
    d.onclose = () => {
      d.remove();
      if (d.returnValue === "ok") resolve();
      else reject(Error("已取消验证"));
    };
    d.querySelector("button").onclick = () => d.close();
    f.onsubmit = async (ev) => {
      ev.preventDefault();
      ev.submitter.disabled = true;
      try {
        const res = await fetch("/api/reauth", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(Object.fromEntries(new FormData(f))),
        });
        if (!res.ok) throw Error((await res.json()).error || "请重试");
        d.close("ok");
      } catch (err) {
        d.querySelector("[role=alert]").textContent = err.message;
        ev.submitter.disabled = false;
      }
    };
    d.showModal();
  });
}
function loginCheck() {
  const opt = document.querySelector('meta[name="dinbye-check"]');
  if (!opt) return;
  const f = $("#login"),
    box = document.createElement("div");
  f.querySelector("button").before(box);
  const mount = () => {
    if (f.isConnected)
      window.turnstile.render(box, {
        sitekey: opt.content,
        action: "admin_login",
      });
  };
  if (window.turnstile) mount();
  else {
    const js = document.createElement("script");
    js.src =
      "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    js.onload = mount;
    js.onerror = () =>
      (f.querySelector("small").textContent = "人机验证加载失败，请刷新");
    document.head.append(js);
  }
}
async function securityDesk(el) {
  const x = await api("guard");
  if (!el.isConnected) return;
  const money = (x.totals.bytes / 1048576).toFixed(2),
    n = x.totals.n;
  const prior = x.jobs.find((j) => j.key === "backup"),
    stale =
      !prior ||
      prior.detail.startsWith("FAILED") ||
      Date.now() - Date.parse(prior.at) > 36 * 3600000;
  const cells = [
    ["登录成功", x.events["登录成功"]],
    ["登录失败", (x.events["登录失败"] || 0) + (x.events["动态验证失败"] || 0)],
    ["私有附件读取", x.events["完成 files"]],
    [
      "导出请求完成",
      (x.events["完成 export"] || 0) + (x.events["完成 export-log"] || 0),
    ],
  ];
  const status = (ok, name, t) =>
    `<div class="sRow"><strong class="${ok ? "sGood" : "sWarn"}">${ok ? "已配置" : "需核对"}</strong><div><b>${e(name)}</b><small>${e(t)}</small></div></div>`;
  const card = document.createElement("div");
  card.className = "sConsole";
  card.innerHTML = `<div class="box"><div class="row"><div><h3>安全概览</h3><small>过去 24 小时 · 网站应用记录，含备份读取</small></div><button data-mass>退出其他所有设备</button></div><div class="sMetrics">${cells.map(([k, v]) => "<div><b>" + Number(v || 0) + "</b><small>" + k + "</small></div>").join("")}</div>
 ${status(x.enforce === "all" || x.enforce === "admin", "动态验证策略", x.enforce === "all" ? "全部账号必须验证" : x.enforce === "admin" ? "管理员必须验证" : "按账号启用，建议配置 REQUIRE_OTP")}
 ${status(x.access, "Cloudflare Access", x.access ? "管理请求校验签名、受众及身份" : "配置 ACCESS_TEAM 和 ACCESS_AUD 后启用。" + (x.hosts ? "管理域名已限制" : "建议限制管理域名"))}
 ${status(x.turnstile, "人机验证", x.turnstile ? "询盘、首次留言、隐私申请已配置。后台登录" + (x.loginCheck ? "已开启" : "未开启") : "请配齐 Turnstile 公钥和密钥")}
 ${status(x.alerts && x.mail, "异常邮件提醒", "检测新设备特征、连续失败、敏感操作与密集下载。需实际测试收件。")}
 <div class="actions"><button data-testmail>发送测试邮件</button><small>闲置 30 分钟退出，登录最长 8 小时</small></div></div>
 <div class="box"><h3>人员与验证</h3><small>管理员管理全站，销售查看本人询盘，运营维护内容，客服处理对话。人员与独立密钥由 Cloudflare Secrets 管理。</small>${x.members.map((m) => status(m.mfa, m.name, { admin: "管理员", sales: "业务员", editor: "运营", support: "客服" }[m.role] + " · " + (m.mfa ? "已绑定验证码" : "未绑定验证码"))).join("")}</div>
 <div class="box"><h3>客户文件</h3><p>${!x.active ? "新附件已暂停，文字询盘可用" : x.mode === "scan" ? "扫描通过才开放下载" : "基础检查模式，未接入病毒扫描"}</p>
 <button data-switch ${x.mode === "off" ? "disabled" : ""}>${x.active ? "暂停新附件" : "允许新附件"}</button>
 <small>停用扫描绑定前务必处理隔离记录。默认须绑定 SCANNER 才能开放。隔离区最多展示 50 条。</small>
 ${x.queue.map((z) => `<div class="sRow"><button data-review="${e(z.id)}">重新扫描</button><small>${e(z.at)} · ${z.status === "blocked" ? "已拦截" : "待扫描"} · ${e(z.id.slice(-10))}</small></div>`).join("")}</div>
 <div class="box"><h3>备份与容量</h3><p>${n} 个上传文件 · 已知体积约 ${money} MiB${x.totals.unknown ? "，另有 " + x.totals.unknown + " 个旧 R2 文件未计入" : ""}</p>
 <p class="${stale ? "sWarn" : "sGood"}">${stale ? "请检查备份状态" : "36 小时内有成功记录"} · ${prior ? e(prior.at) + " " + e(prior.detail) : "暂无独立任务记录"}</p>
 <small>${n >= 48 || money >= 6.4 || x.totals.unknown ? "请优先检查分批归档配置。" : ""}传统单包任务限 60 个上传文件、合计 8 MiB。V6 分批模式须单独部署维护 Worker。</small></div>
 <div class="box"><h3>近期安全提醒</h3>${x.recent.map((a) => "<p>" + e(a.at) + "　" + e(a.event) + "　" + e(a.detail) + "</p>").join("") || "<small>暂无提醒</small>"}</div>`;
  el.prepend(card);
  const hook = (sel, url, body, msg) =>
    (card.querySelector(sel).onclick = guard(async () => {
      if (!confirm(msg)) return;
      await api(url, body);
      await load();
      toast(url === "mail-test" ? "服务商已接受，请检查邮箱" : "操作完成");
    }));
  hook(
    "[data-mass]",
    "revoke-others",
    {},
    "退出除当前会话外的所有人员与设备？",
  );
  hook("[data-testmail]", "mail-test", {}, "发送测试邮件到已配置的通知邮箱？");
  hook(
    "[data-switch]",
    "upload-policy",
    { value: x.active ? "off" : "on" },
    x.active ? "暂停接收新附件？" : "按当前扫描策略重新接收附件？",
  );
  card.querySelectorAll("[data-review]").forEach(
    (b) =>
      (b.onclick = guard(async () => {
        const a = await api("rescan", { id: b.dataset.review });
        await load();
        toast(a.status === "clean" ? "已通过扫描" : "仍在隔离中");
      })),
  );
}
