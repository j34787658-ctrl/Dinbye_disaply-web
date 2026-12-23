(() => {
  const { w, version, pre, ready, items, preview, path, tags, code } =
    JSON.parse($("#config").textContent);
  const key = "dinbye.choices",
    gpc = navigator.globalPrivacyControl === true;
  const get = (k, tab = false) => {
    try {
      return JSON.parse((tab ? sessionStorage : localStorage).getItem(k));
    } catch {
      return null;
    }
  };
  const put = (k, v, tab = false) => {
    try {
      const s = tab ? sessionStorage : localStorage;
      v == null ? s.removeItem(k) : s.setItem(k, JSON.stringify(v));
    } catch {}
  };
  const escape = (x) =>
    String(x ?? "").replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const rpc = async (name, x) => {
    const res = await fetch("/api/" + name, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(x),
    });
    const data = await res.json();
    if (!res.ok) throw Error(code === "zh" ? data.error : data.en);
    return data;
  };
  let prefs = get(key);
  if (prefs?.version !== version || !(prefs.until > Date.now())) prefs = null;
  if (prefs && gpc) prefs.marketing = false;
  const types = ["analytics", "marketing", "media", "remember"];
  const banner = document.createElement("section");
  banner.id = "privacyBar";
  banner.setAttribute("aria-label", w.preferences);
  banner.innerHTML = `<div class="pcopy"><strong>${w.preferences}</strong><p>${w.about} <a href="${pre}/cookies">${w.cookies}</a></p></div><div class="pactions"><button id="choose">${w.custom}</button><button id="reject">${w.reject}</button><button id="accept">${w.accept}</button></div>`;
  banner.hidden = !!prefs || preview || path === "/privacy-settings";
  document.body.append(banner);
  const dialog = document.createElement("dialog");
  dialog.id = "privacyDialog";
  dialog.innerHTML = `<form method="dialog"><button class="x" aria-label="Close">×</button><h2>${w.preferences}</h2><p>${w.about}</p>${types.map((k) => `<label>${w[k]}${k === "marketing" && gpc ? " · GPC" : ""}<input type="checkbox" name="${k}" ${k === "marketing" && gpc ? "disabled" : ""}></label>`).join("")}<div class="choiceRow"><a href="${pre}/privacy-settings">${w.request}</a><button id="psave" type="button" class="btn">${w.save}</button></div></form>`;
  document.body.append(dialog);
  function show() {
    for (const k of types)
      dialog.querySelector("[name=" + k + "]").checked = !!prefs?.[k];
    dialog.showModal();
  }
  $("#choose").onclick = show;
  $$("[data-options]").forEach((b) => (b.onclick = show));
  function cleanup() {
    if (!prefs?.analytics) {
      for (const k of ["dbLanding", "dbRef"]) put(k, null, true);
      $$("#quote input[data-campaign]").forEach((i) => i.remove());
    }
    if (!prefs?.remember) {
      put("db2-chat", null);
      put("db3-recent", null);
    }
    try {
      for (const pair of document.cookie.split(";")) {
        const name = pair.trim().split("=")[0];
        if (
          (!prefs?.analytics && /^_(ga|gid|gat)/.test(name)) ||
          (!prefs?.marketing && /^_(fbp|fbc|gcl)/.test(name))
        ) {
          const levels = location.hostname.split(".");
          for (let i = 0; i < levels.length; i++)
            document.cookie =
              name +
              "=; Max-Age=0; Path=/; Domain=" +
              levels.slice(i).join(".");
          document.cookie = name + "=; Max-Age=0; Path=/";
        }
      }
    } catch {}
  }
  let saving = false;
  async function commit(value) {
    if (saving) return;
    saving = true;
    const prev = prefs;
    const next = { version, until: Date.now() + 180 * 86400000 };
    for (const k of types)
      next[k] =
        k === "marketing" && gpc
          ? false
          : value == null
            ? dialog.querySelector("[name=" + k + "]").checked
            : value;
    banner.hidden = true;
    dialog.close();
    prefs = next;
    put(key, next);
    cleanup();
    const refresh = !!prev && types.some((k) => prev[k] && !next[k]);
    if (ready && !preview) {
      try {
        const { receipt, choices } = await rpc("choice", {
          ...next,
          previous: prev?.receipt,
        });
        Object.assign(next, choices, { receipt });
        put(key, next);
      } catch {
        for (const k of types) next[k] = false;
        put(key, next);
        cleanup();
        $("#feedback").hidden = false;
        $("#feedback").textContent =
          code === "zh"
            ? "未能记录授权，已停用可选功能"
            : "Optional features are off. Please retry.";
      }
    }
    if (refresh) location.reload();
    else activate();
    saving = false;
  }
  $("#psave").onclick = () => commit(null);
  $("#reject").onclick = () => commit(false);
  $("#accept").onclick = () => commit(true);
  window.addEventListener("storage", (ev) => {
    if (ev.key === key) location.reload();
  });
  window.userChatKey = () => {
    let token = get("db2-chat", true) || (prefs?.remember && get("db2-chat"));
    if (typeof token !== "string") token = crypto.randomUUID();
    put("db2-chat", token, true);
    if (prefs?.remember) put("db2-chat", token);
    return token;
  };
  if ($("#forget"))
    $("#forget").onclick = () => {
      for (const k of [
        "db2-list",
        "db2-compare",
        "db2-chat",
        "db3-recent",
        "db3-saved",
        "dbLanding",
        "dbRef",
      ]) {
        put(k, null);
        put(k, null, true);
      }
      location.reload();
    };
  const ids = (k) => {
    const v = get(k);
    return Array.isArray(v)
      ? v.filter((id) => items.some((x) => x.id === id))
      : [];
  };
  function favorites() {
    const saved = ids("db3-saved");
    $$("[data-fav]").forEach((b) => {
      const id = b.dataset.fav,
        on = saved.includes(id);
      b.textContent = on ? "♥" : "♡";
      b.setAttribute("aria-pressed", String(on));
      b.onclick = () => {
        put("db3-saved", on ? saved.filter((k) => k !== id) : [id, ...saved]);
        favorites();
      };
    });
    for (const [box, list] of [
      ["#savedProducts", saved],
      ["#recentProducts", ids("db3-recent")],
    ]) {
      if (!$(box)) continue;
      $(box).innerHTML =
        list
          .map((id) => {
            const p = items.find((x) => x.id === id);
            return `<div class="lineItem"><img src="${escape(p.image)}" alt=""><a href="${pre}/product/${p.id}">${escape(p.name)}</a><button data-add="${p.id}">＋ ${w.quote}</button>${box === "#savedProducts" ? ' <button data-unsave="' + p.id + '">×</button>' : ""}</div>`;
          })
          .join("") || "—";
    }
    $$("[data-unsave]").forEach(
      (b) =>
        (b.onclick = () => {
          put(
            "db3-saved",
            saved.filter((k) => k !== b.dataset.unsave),
          );
          favorites();
        }),
    );
  }
  const loadScript = (src) => {
    const s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.append(s);
  };
  let analytics = false,
    ads = false,
    gtm = false;
  function activate() {
    if (preview) return;
    if (prefs?.remember && path.startsWith("/product/")) {
      const id = path.split("/")[2];
      put(
        "db3-recent",
        [id, ...ids("db3-recent").filter((x) => x !== id)].slice(0, 12),
      );
    }
    favorites();
    if (prefs?.media)
      $$("[data-video]").forEach((node) => {
        const url = node.dataset.video,
          mp4 = url.endsWith(".mp4"),
          p = document.createElement(mp4 ? "video" : "iframe");
        if (mp4) p.controls = true;
        else {
          p.allowFullscreen = true;
          p.title = w.media;
        }
        p.className = "film";
        p.src = url;
        node.replaceChildren(p);
      });
    if (path === "/privacy-settings" || !ready || !prefs?.receipt) return;

    function config(id) {
      if (!window.gtag) {
        window.dataLayer = window.dataLayer || [];
        window.gtag = function () {
          window.dataLayer.push(arguments);
        };
        loadScript("https://www.googletagmanager.com/gtag/js?id=" + id);
        window.gtag("js", new Date());
      }
      window.gtag("config", id, {
        page_location: location.origin + location.pathname,
      });
    }
    if (prefs.analytics && !analytics) {
      analytics = true;
      const utm = new URLSearchParams(location.search).get("utm_source");
      let ref = "Direct";
      try {
        if (document.referrer) ref = new URL(document.referrer).hostname;
      } catch {}
      const source = /^[a-z0-9._-]{1,60}$/i.test(utm || "") ? utm : ref;
      if (!get("dbLanding", true) || utm) {
        put("dbLanding", path, true);
        put("dbRef", source, true);
      }
      if ($("#quote"))
        for (const [k, v] of Object.entries({
          receipt: prefs.receipt,
          source: get("dbRef", true),
          page: get("dbLanding", true),
        })) {
          const input = document.createElement("input");
          input.type = "hidden";
          input.dataset.campaign = "1";
          input.name = k;
          input.value = v || "";
          $("#quote").append(input);
        }
      rpc("visit", { receipt: prefs.receipt, source, path }).catch(() => {});
      if (tags.ga) config(tags.ga);
    }
    if (prefs.marketing && !ads && !gpc) {
      ads = true;
      if (tags.ads) config(tags.ads);
      if (tags.pixel) {
        const fb = (window.fbq = function () {
          fb.callMethod
            ? fb.callMethod.apply(fb, arguments)
            : fb.queue.push(arguments);
        });
        fb.queue = [];
        fb.loaded = true;
        fb.version = "2.0";
        loadScript("https://connect.facebook.net/en_US/fbevents.js");
        fb("init", tags.pixel);
        fb("track", "PageView");
      }
    }
    if (tags.gtm && analytics && ads && !gtm) {
      gtm = true;
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      loadScript("https://www.googletagmanager.com/gtm.js?id=" + tags.gtm);
    }
  }
  if ($("#quote")) {
    const el = $("[name=intent]");
    el.onchange = () => {
      $("#timeField").hidden = el.value !== "meeting";
      $("[name=schedule]").disabled = el.value !== "meeting";
    };
    el.onchange();
    document.addEventListener("quoted", () => {
      if (prefs?.analytics && tags.ga)
        window.gtag?.("event", "generate_lead", { send_to: tags.ga });
      if (prefs?.marketing) window.fbq?.("track", "Lead");
    });
  }
  if ($("#rights")) {
    const form = $("#rights");
    form.onsubmit = async (ev) => {
      ev.preventDefault();
      const value = Object.fromEntries(new FormData(form)),
        btn = form.querySelector("button");
      btn.disabled = true;
      try {
        const r = await rpc("rights", {
          ...value,
          proof: value["cf-turnstile-response"],
          chat: get("db2-chat", true) || get("db2-chat"),
        });
        form.reset();
        form.querySelector("output").textContent = w.done + " · " + r.id;
      } catch (err) {
        form.querySelector("output").textContent = err.message;
      } finally {
        btn.disabled = false;
        window.turnstile?.reset();
      }
    };
    const proof = location.hash.match(
      /^#(verify|confirm|stop)=([a-f0-9-]{36})$/,
    );
    if (proof) {
      history.replaceState({}, "", location.pathname);
      const box = $("#proofPanel");
      box.hidden = false;
      box.innerHTML = `<h3>${w[proof[1] === "confirm" ? "signup" : proof[1]]}</h3><button class="btn">${w.confirm}</button>`;
      box.querySelector("button").onclick = async () => {
        try {
          await rpc("confirm", { action: proof[1], token: proof[2] });
          box.textContent = "✓ " + w.done;
        } catch (err) {
          box.textContent = err.message;
        }
      };
    }
  }
  if (path === "/privacy-settings") banner.hidden = true;
  cleanup();
  activate();
})();
