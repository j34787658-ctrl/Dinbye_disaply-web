// Security data is administrator-only. Polling this page never extends an idle session.
async function monitorPanel63(el) {
  const root = document.createElement("div");
  root.className = "m63";
  el.replaceChildren(root);
  let filter = "all",
    historyIds = [0],
    days = 7,
    data,
    seq = 0;
  const time = (x) =>
    x ? new Date(x).toLocaleString("zh-CN", { hour12: false }) : "未收到";
  const mark = (label, tone = "gray") =>
    '<span class="tag63 ' + tone + '">' + e(label) + "</span>";
  const status = (on, label, off) =>
    mark(on ? label : off, on ? "green" : "amber");
  const info = (title, val, sub) =>
    "<div><strong>" +
    e(title) +
    "</strong>" +
    val +
    "<small>" +
    e(sub) +
    "</small></div>";
  const name = {
    export: "数据导出",
    restore: "数据恢复",
    workspace: "上线资料变更",
    dispatch: "邮件配置操作",
    delete: "删除记录",
    save: "敏感设置变更",
    "revoke-others": "注销其他设备",
    "export-log": "客户数据导出请求",
    "upload-policy": "上传策略变更",
    cleanup: "数据清理",
    crm: "客户管理操作",
    rescan: "重新扫描附件",
    lead: "删除询盘",
    resend: "重试邮件",
  };
  function render(x) {
    const probe = x.probe,
      live = probe && x.time - probe.at < 180000,
      channel = x.channels;
    const total = (key) =>
      x.stats.filter((s) => s.event === key).reduce((n, s) => n + s.n, 0);
    const bins = Array.from({ length: 24 }, (_, i) => {
      const stamp = new Date(x.time - (23 - i) * 3600000);
      const rows = x.stats.filter(
        (s) => s.hour === stamp.toISOString().slice(0, 13),
      );
      const n = (event) => rows.find((row) => row.event === event)?.n || 0;
      return {
        label: stamp.getHours() + ":00",
        success: n("登录成功"),
        fail: n("登录失败") + n("动态验证失败"),
      };
    });
    const peak = Math.max(1, ...bins.map((b) => b.success + b.fail));
    const bars = bins
      .map(
        (b) =>
          '<div title="' +
          b.label +
          " · 成功 " +
          b.success +
          " · 失败 " +
          b.fail +
          '"><i style="height:' +
          (85 * b.fail) / peak +
          '%"></i><b style="height:' +
          (85 * b.success) / peak +
          '%"></b></div>',
      )
      .join("");
    const checks = probe?.checks || {};
    const health = x.paused
      ? mark("维护中", "red")
      : !live
        ? mark(probe ? "心跳已过期" : "未连接", "amber")
        : !probe.hash || !probe.dns
          ? mark("可用性异常", "red")
          : mark("可访问", "green");
    const baseline =
      !live || !probe.hash
        ? mark("暂无新样本")
        : !x.approved
          ? mark("待确认", "amber")
          : probe.hash === x.approved
            ? mark("一致", "green")
            : mark("有变更", "red");
    const backup = x.backup,
      backupOK =
        backup &&
        x.time - Date.parse(backup.at) < 129600000 &&
        !backup.detail.startsWith("FAILED");
    const conn = (c) =>
      [c.mail ? "邮件" : "", c.wecom ? "企业微信" : ""]
        .filter(Boolean)
        .join("、") || "无可用渠道";
    const stat = (title, n, sub, flag = "") =>
      '<div class="mStat ' +
      flag +
      '"><small>' +
      title +
      "</small><b>" +
      n +
      "</b><small>" +
      sub +
      "</small></div>";
    const traffic = total("登录失败") + total("动态验证失败");
    const cells = x.items
      .map(
        (v) =>
          "<article><div>" +
          mark(
            { high: "紧急", warn: "注意", info: "信息" }[v.level],
            { high: "red", warn: "amber", info: "gray" }[v.level],
          ) +
          "<b>" +
          e(name[v.kind] || v.kind) +
          "</b></div><small>" +
          e(time(v.at)) +
          " · #" +
          v.id +
          "</small><p>" +
          e(v.detail) +
          "</p>" +
          (v.ray ? "<small>Ray ID　" + e(v.ray) + "</small>" : "") +
          '<div class="mFoot"><small class="' +
          (v.delivery.includes("失败") ? "mBad" : "") +
          '">' +
          e(v.delivery) +
          "</small>" +
          (v.ack
            ? "<small>已核查 · " + e(v.ack) + "</small>"
            : v.level === "info"
              ? ""
              : '<button data-ack="' + v.id + '">标记已核查</button>') +
          "</div></article>",
      )
      .join("");
    root.innerHTML = `<div class="mToolbar"><small>${mark("Dinbye 6.3")}　更新于 ${time(x.time)} · 本地时间</small><div><button data-op="security">安全设置</button><button data-op="refresh">刷新数据</button></div></div>
 ${x.paused ? '<div class="mPause">前台维护中，访客页面和询盘已暂停。<button data-op="pause">恢复网站</button></div>' : ""}
 <section class="mStats">${stat("待核查事件", x.open, "含历史未处理项", x.open ? "alert63" : "")}${stat("登录失败", traffic, "过去 24 小时", traffic >= 5 ? "alert63" : "")}${stat("登录成功", total("登录成功"), "过去 24 小时")}${stat("私有文件读取", total("完成 files"), "过去 24 小时，含备份")}</section>
 <div class="mSplit"><div class="mCard">
 <div class="mTitle"><h3>后台登录趋势</h3><small>近 24 小时 · 按整点</small></div>
 <div class="mLegend"><span>成功</span><span>失败</span></div>
 <div class="mChart">${bars}</div><div class="mAxis">${[0, 6, 12, 18, 23].map((i) => "<small>" + bins[i].label + "</small>").join("")}</div>
 </div><div class="mCard"><div class="mTitle"><h3>通知渠道</h3><button data-op="test">发送测试</button></div>
 <div class="mNotif">${status(channel.enabled && (channel.mail || channel.wecom), "已配置", "需配置")}<b>${e(conn(channel))}</b></div>
 <small>${channel.enabled ? "异常提醒已开启" : "未开启异常提醒"} · ${channel.signin ? "每次登录也提醒" : "正常登录不单独提醒"}<br>服务商接受后仍需确认实际收件。</small>
 <details><summary>查看配置方法</summary><p>在 Pages 的 Production 配置 SECURITY_ALERT=1。邮件需 RESEND_API_KEY、MAIL_FROM、SECURITY_TO（未填则用 MAIL_TO）。企业微信群机器人地址存入 WECOM_WEBHOOK 密钥。每次成功登录也要提醒时设 LOGIN_ALERT=1。部署后在这里测试。</p></details></div></div>
 <section class="mCard"><div class="mTitle"><h3>独立站点监测</h3>${health}</div>
 <small>${probe ? e(probe.site) + " · 最近心跳 " + time(probe.at) + " · " + (live ? "监测中" : "超过 3 分钟未更新") : "尚未收到监测任务的心跳。请按 6.3 指南部署独立 Worker。"}</small>
 <div class="mChecks">
 ${info("首页响应", live ? mark(probe.status, probe.hash ? "green" : "red") : mark("未知"), live && probe.ms ? probe.ms + " ms" : "连续两次失败提醒")}
 ${info("DNS 解析", live ? status(probe.dns, "已解析", "查询异常") : mark("未知"), "检查主域名 A 记录")}
 ${info("首页 HTML", baseline, "正常发布也会改变摘要")}
 ${info("定时备份", backup ? status(backupOK, "近期成功", "需复核") : mark("暂无记录"), backup ? time(backup.at) : "需单独部署备份任务")}
 </div>
 <details><summary>监测设置与首页基准</summary><p>Worker 通知　${live ? e(conn(probe.channels)) + (probe.channels.enabled ? " · 已开启" : " · 未开启") : "未知"}　 /　Cloudflare 通知接收密钥　${live ? (probe.hook ? "已配置，需在平台测试" : "未配置") : "未知"}</p>
 <p>当前 SHA-256　${e(probe?.hash || "等待首页样本")}<br>已确认基准　${e(x.approved || "尚未设置")}</p>
 <p>请先打开正式首页核实内容。若发现未知改动，请保留证据，勿覆盖基准。</p>
 <button data-op="approve" ${live && probe.hash && !x.paused ? "" : "disabled"}>将本次样本设为基准</button> <button data-op="probe-test" ${live ? "" : "disabled"}>测试 Worker 通知</button></details></section>
 <div class="mSplit timeline63"><section class="mCard"><div class="mTitle"><h3>安全事件</h3><select aria-label="筛选事件" id="filter63">${Object.entries(
   { all: "全部事件", open: "待核查", high: "紧急事件", failed: "发送失败" },
 )
   .map(
     ([k, v]) =>
       '<option value="' +
       k +
       '" ' +
       (filter === k ? "selected" : "") +
       ">" +
       v +
       "</option>",
   )
   .join("")}</select></div>
 <small>同类异常提醒按 15 分钟合并。提醒本身不能证明入侵。</small>
 ${cells || '<p class="mEmpty">当前筛选下没有记录</p>'}
 <div class="mFoot"><button data-op="back" ${historyIds.length === 1 ? "disabled" : ""}>上一页</button><small>第 ${historyIds.length} 页</small><button data-op="next" ${x.more ? "" : "disabled"}>下一页</button></div>
 </section><div class="mSide"><section class="mCard"><div class="mTitle"><h3>应急操作</h3></div>
 <div class="mExport"><select aria-label="导出天数" id="days63">${[1, 7, 30].map((n) => "<option " + (days === n ? "selected" : "") + ' value="' + n + '">近 ' + n + " 天</option>").join("")}</select><button data-op="export">导出证据</button></div>
 <small>JSON 包含告警和审计，各取最近 2,000 条。请妥善保管，另存 Cloudflare 原始日志。</small>
 <button class="mWide" data-op="revoke">退出其他设备</button>
 <button class="mWide mDanger" data-op="pause">${x.paused ? "恢复网站" : "开启紧急维护"}</button>
 <small>维护时前台返回 503，保留登录和后台管理。静态资源仍可访问。</small></section>
 <section class="mCard"><div class="mTitle"><h3>最近登录活动</h3></div>${x.activity.map((v) => "<article><b>" + e(v.event) + "</b> · " + e(v.actor) + "<small>" + time(v.at) + "</small><small>" + e(v.detail) + "</small></article>").join("") || "<p>暂无登录记录</p>"}</section></div></div>`;
    root.querySelector("#filter63").onchange = guard(async (ev) => {
      filter = ev.target.value;
      historyIds = [0];
      await loadData();
    });
    root.querySelector("#days63").onchange = (ev) => {
      days = Number(ev.target.value);
    };
  }
  async function loadData() {
    const round = ++seq,
      ans = await api(
        "monitor?filter=" + filter + "&before=" + historyIds.at(-1),
      );
    if (!root.isConnected || round !== seq) return;
    data = ans;
    render(ans);
  }
  root.onclick = async (ev) => {
    const b = ev.target.closest("button");
    if (!b || b.disabled || root.dataset.busy) return;
    const op = b.dataset.op || "ack";
    if (op === "security") {
      document.querySelector('[data-go="security"]').click();
      return;
    }
    if (op === "back" || op === "next" || op === "refresh") {
      if (op === "back") historyIds.pop();
      else if (op === "next") historyIds.push(data.items.at(-1).id);
      else historyIds = [0];
      await loadData().catch((err) => toast(err.message));
      return;
    }
    const prompts = {
      pause: data.paused
        ? "确认重新开放网站和询盘？"
        : "前台将暂时停止访问和接收询盘，确认开启维护？",
      revoke: "确认登出除当前设备以外的所有会话？",
      approve: "已确认正式首页内容可信，并替换原有基准？",
      "probe-test": "下次定时检查时向独立监测任务的通知渠道发送测试消息？",
      test: "向已配置的安全通知渠道发送测试消息？",
    };
    if (prompts[op] && !confirm(prompts[op])) return;
    b.disabled = true;
    root.dataset.busy = "yes";
    try {
      if (op === "export") {
        const result = await api("monitor", { op: "evidence", days });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(
          new Blob([JSON.stringify(result, null, 2)], {
            type: "application/json",
          }),
        );
        link.download =
          "Dinbye-Security-" +
          new Date().toISOString().replace(/[:.]/g, "-") +
          ".json";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        toast(
          result.truncated
            ? "超出上限，已导出最近记录，请同时备份数据库。"
            : "已生成安全记录，请安全保管。",
        );
      } else if (op === "revoke") {
        await api("revoke-others", {});
        toast("已退出其他设备");
      } else {
        const res = await api("monitor", {
          op,
          id: Number(b.dataset.ack),
          value: !data.paused,
          hash: data.probe?.hash,
        });
        toast(res.message);
      }
      await loadData();
    } catch (err) {
      toast(err.message);
    } finally {
      delete root.dataset.busy;
      b.disabled = false;
    }
  };
  await loadData();
  const poll = setInterval(() => {
    if (!root.isConnected) {
      clearInterval(poll);
      return;
    }
    if (
      document.hidden ||
      root.dataset.busy ||
      historyIds.length > 1 ||
      root.querySelector("details[open]") ||
      root.contains(document.activeElement)
    )
      return;
    loadData().catch(() => {
      const label = root.querySelector(".mToolbar small");
      if (label) label.textContent = "刷新失败，请检查网络后重试。";
    });
  }, 60000);
}
