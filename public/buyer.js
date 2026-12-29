(() => {
  const {
    brandName = "DINBYDIS",
    pre,
    path,
    siteKey,
    code,
    cart,
    comparison,
    add,
    remove,
    listEmpty,
    limit,
    qty,
    size,
    spec,
    choose,
    next,
    request,
    items,
    variants,
  } = JSON.parse($("#config").textContent);
  const e = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  const isCompare = path === "/compare",
    find = (id) => items.find((p) => p.id === id),
    sizes = (p) => p.sizes.split(/,\s*/),
    key = (k) => "db2-" + k;
  function read(k) {
    try {
      return JSON.parse(localStorage.getItem(key(k))) || [];
    } catch {
      return [];
    }
  }
  function write(k, x) {
    try {
      localStorage.setItem(key(k), JSON.stringify(x));
    } catch {
      note("Browser storage unavailable");
    }
  }
  function lines(k) {
    const a = read(k);
    return Array.isArray(a)
      ? a.filter(
          (x) =>
            x &&
            Number.isInteger(x.qty) &&
            x.qty > 0 &&
            find(x.id) &&
            sizes(find(x.id)).includes(x.size),
        )
      : [];
  }
  let timer;
  function note(msg) {
    const n = $("#feedback");
    n.hidden = false;
    n.textContent = msg;
    clearTimeout(timer);
    timer = setTimeout(() => (n.hidden = true), 3000);
  }
  const text = (...v) =>
    v[["en", "zh", "de", "fr", "es"].indexOf(code)] || v[0];
  function badge() {
    const a = lines("list"),
      b = lines("compare");
    $("#count").textContent = a.length;
    const floating = $("#floating");
    floating.hidden = !b.length || isCompare;
    floating.innerHTML = `<a href="${pre}/compare">⇄ ${comparison} (${b.length}) →</a>`;
  }
  function put(k, id, sz) {
    const v = lines(k),
      sel = sz || sizes(find(id))[0],
      index = v.findIndex((x) => x.id === id && x.size === sel);
    if (index >= 0) {
      if (k === "compare") v.splice(index, 1);
      else v[index].qty++;
    } else {
      if (k === "compare" && v.length >= 4) return note(limit);
      if (v.length >= 30) return note("Max. 30");
      v.push({ id, size: sel, qty: 1 });
    }
    write(k, v);
    badge();
    note(
      (k === "list" ? cart : comparison) +
        " · " +
        find(id).name +
        " " +
        (sel ? sel + "″" : "") +
        " " +
        (k === "list" ? "× " + (v[index]?.qty || 1) : index >= 0 ? "−" : "✓"),
    );
    if (k === "list" && path !== "/list") {
      const link = document.createElement("a");
      link.textContent = " → " + cart;
      link.href = pre + "/list";
      $("#feedback").append(link);
    }
  }
  function options(p, sz, i) {
    return p.sizes
      ? `<select aria-label="${size}" data-size-line="${i}">${sizes(p)
          .map(
            (s) =>
              `<option value="${e(s)}" ${s === sz ? "selected" : ""}>${e(s)}″</option>`,
          )
          .join("")}</select>`
      : "—";
  }
  function paint() {
    const box = $("#basketPage") || $("#quoteLines");
    if (!box) return;
    const k = isCompare ? "compare" : "list",
      v = lines(k),
      form = $("#quote");
    if (form) {
      const input = form.querySelector("[name=items]");
      input.value = JSON.stringify(v);
      for (const name of ["size", "quantity", "product"]) {
        const el = form.elements[name];
        el.disabled = !!v.length;
        el.parentElement.hidden = !!v.length;
      }
    }
    const more = `<a class="more" href="${pre}/products">＋ ${choose}</a>`;
    if (!v.length) {
      box.innerHTML = form ? "" : `<p>${listEmpty}</p>${more}`;
      return;
    }
    const rows = v.map((line, i) => {
      const p = find(line.id);
      return `<div class="lineItem"><img src="${e(p.image)}" alt=""><a href="${pre}/product/${line.id}?size=${e(line.size)}">${e(p.name)}</a>${options(p, line.size, i)}${isCompare ? `<button data-add="${p.id}" data-size="${e(line.size)}">＋ ${add}</button>` : `<label>${qty}<input required type="number" min="1" max="999999" data-qty="${i}" value="${line.qty}"></label>`}<button type="button" data-remove="${i}" aria-label="${remove}">×</button></div>`;
    });
    if (isCompare) {
      const specs = v.map((x) => {
        const p = find(x.id),
          o = {};
        for (const line of p.specs.split("\n").filter(Boolean)) {
          const [en, cn, val] = line.split("|");
          o[code === "zh" ? cn : en] = val || cn;
        }
        const variant =
          x.id === "e-series" && variants.find((s) => s[0] === +x.size);
        if (variant) {
          const [n, area, power, d, h, hole, kg] = variant;
          Object.assign(o, {
            "W × D × H": d + " mm",
            VESA: hole + " × " + (n === 110 ? 700 : 400) + " mm",
            Power: power + " W",
            Net: kg + " kg",
            "cd/m²": n === 110 ? "350–450" : "300–350",
          });
        }
        return o;
      });
      const keys = [...new Set(specs.flatMap((o) => Object.keys(o)))];
      box.innerHTML = `<div class="row">${more}<a href="${pre}/list">${cart} →</a></div><p>${limit}</p><div class="compareGrid"><table><thead><tr><th>${spec}</th>${rows.map((s) => "<td>" + s + "</td>").join("")}</tr></thead><tbody>${keys.map((k) => `<tr class="${new Set(specs.map((o) => o[k])).size > 1 ? "diff" : ""}"><th>${e(k)}</th>${specs.map((o) => `<td>${e(o[k] || "—")}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    } else
      box.innerHTML = `<div class="row"><h3>${cart} · ${v.length}</h3>${more}</div>${rows.join("")}${form ? "" : `<a class="btn" href="${pre}/quote?list=1">${next} →</a>`}`;
    box.querySelectorAll("[data-remove]").forEach(
      (b) =>
        (b.onclick = () => {
          v.splice(+b.dataset.remove, 1);
          write(k, v);
          badge();
          paint();
        }),
    );
    box.querySelectorAll("[data-size-line]").forEach(
      (b) =>
        (b.onchange = () => {
          const i = +b.dataset.sizeLine;
          if (
            v.some((x, j) => j !== i && x.id === v[i].id && x.size === b.value)
          )
            return paint();
          v[i].size = b.value;
          write(k, v);
          paint();
        }),
    );
    box.querySelectorAll("[data-qty]").forEach(
      (b) =>
        (b.onchange = () => {
          const value = Math.min(
            999999,
            Math.max(1, Math.floor(+b.value || 1)),
          );
          v[+b.dataset.qty].qty = value;
          b.value = value;
          write(k, v);
          if (form) form.elements["items"].value = JSON.stringify(v);
        }),
    );
  }
  document.addEventListener("click", async (ev) => {
    const b = ev.target.closest("[data-add],[data-compare],[data-pdf]");
    if (!b) return;
    if (b.dataset.pdf) {
      b.disabled = true;
      const prev = b.innerHTML;
      b.textContent = "PDF …";
      try {
        if (!window.makePDF)
          await new Promise((ok, bad) => {
            const s = document.createElement("script");
            s.src = "/pdf.js?v=801";
            s.onload = ok;
            s.onerror = bad;
            document.head.append(s);
          });
        await window.makePDF(b.dataset.pdf);
      } catch {
        note(
          "PDF · " +
            text(
              "Please retry",
              "请重试",
              "Erneut versuchen",
              "Réessayez",
              "Reintentar",
            ),
        );
      } finally {
        b.disabled = false;
        b.innerHTML = prev;
      }
      return;
    }
    put(
      b.dataset.add ? "list" : "compare",
      b.dataset.add || b.dataset.compare,
      b.dataset.size,
    );
  });
  if ($("#docFilter"))
    $("#docFilter").oninput = (ev) =>
      $$(".dl,.doc").forEach(
        (n) =>
          (n.hidden = !n.textContent
            .toLowerCase()
            .includes(ev.target.value.toLowerCase())),
      );
  const params = new URLSearchParams(location.search);
  if ($("#quote") && params.get("list") === "1") {
    $("#quote").insertAdjacentHTML(
      "afterbegin",
      '<input type="hidden" name="items"><div id="quoteLines" class="span"></div>',
    );
    document.addEventListener("quoted", () => {
      write("list", []);
      badge();
    });
  }
  badge();
  paint();
  if ($("#chat")) {
    const box = $("#chat"),
      pane = $("#transcript"),
      form = $("#chatSend");
    let token,
      loop,
      busy = false,
      widget;
    async function poll(message = "") {
      if (busy || box.hidden) return;
      busy = true;
      try {
        const r = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            token,
            text: message,
            proof: form.querySelector("[name=cf-turnstile-response]")?.value,
          }),
        });
        const v = await r.json();
        if (!r.ok) throw Error(code === "zh" ? v.error : v.en);
        if (message) form.querySelector("textarea").value = "";
        if (v.list.length && widget !== undefined) {
          window.turnstile?.remove(widget);
          widget = undefined;
        }
        if (
          !v.list.length &&
          siteKey &&
          widget === undefined &&
          window.turnstile
        )
          widget = window.turnstile.render("#verifyChat", { sitekey: siteKey });
        const html = v.list
          .map(
            (m) =>
              `<div class="msg ${m.speaker === "Dinbye" ? "agent" : ""}"><small>${e(m.speaker==="Dinbye"?brandName:m.speaker)}</small>${e(m.text)}</div>`,
          )
          .join("");
        if (pane.innerHTML !== html) {
          pane.innerHTML = html;
          pane.scrollTop = pane.scrollHeight;
        }
      } catch (err) {
        note(err.message);
        if (widget != null) window.turnstile?.reset(widget);
      } finally {
        busy = false;
      }
    }
    $("#bubble").onclick = () => {
      box.hidden = !box.hidden;
      clearInterval(loop);
      if (!box.hidden) {
        token = window.userChatKey();
        poll();
        loop = setInterval(() => {
          if (!document.hidden) poll();
        }, 12000);
      }
    };
    $("#endchat").onclick = () => {
      box.hidden = true;
      clearInterval(loop);
    };
    form.onsubmit = (ev) => {
      ev.preventDefault();
      poll(form.querySelector("textarea").value);
    };
  }
})();
