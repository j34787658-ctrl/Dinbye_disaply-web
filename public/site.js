const $ = (s) => document.querySelector(s),
  $$ = (s) => [...document.querySelectorAll(s)];
const zh = document.documentElement.lang === "zh-CN";
$("#menu").onclick = () =>
  $("#menu").setAttribute("aria-expanded", $("nav").classList.toggle("open"));
document.onclick = (ev) => {
  $$("details").forEach((x) => {
    if (!x.contains(ev.target) || ev.target.closest("a")) x.open = false;
  });
  if (!ev.target.closest("header") || ev.target.closest("nav a")) {
    $("nav").classList.remove("open");
    $("#menu").setAttribute("aria-expanded", "false");
  }
};
$("#find").onclick = () => $("#lookup").showModal();
$("#close").onclick = () => $("#lookup").close();
if ($(".hero .slide")) {
  const hero = $(".hero"),
    slides = [...hero.querySelectorAll(".slide")],
    pause = hero.querySelector(".pauseHero"),
    reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let i = 0,
    x = null,
    timer,
    paused = reduced.matches;
  function schedule() {
    clearInterval(timer);
    if (pause) {
      pause.textContent = paused ? "▶" : "Ⅱ";
      pause.setAttribute("aria-pressed", String(paused));
      pause.setAttribute("aria-label", paused ? "Play" : "Pause");
    }
    if (
      pause &&
      !paused &&
      !document.hidden &&
      !hero.matches(":hover") &&
      !hero.contains(document.activeElement) &&
      window === window.top
    )
      timer = setInterval(() => show(1), Number(hero.dataset.seconds) * 1000);
  }
  function show(step) {
    i = (i + slides.length + step) % slides.length;
    slides.forEach((el, n) => (el.hidden = n !== i));
    $("#number").textContent = String(i + 1).padStart(2, "0");
    $(".line i").style.transform = "translateX(" + 100 * i + "%)";
  }
  $(".prev").onclick = () => show(-1);
  $(".next").onclick = () => show(1);
  if (pause)
    pause.onclick = () => {
      paused = !paused;
      schedule();
      pause.blur();
    };
  for (const key of ["mouseenter", "mouseleave", "focusin", "focusout"])
    hero.addEventListener(key, () => setTimeout(schedule, 0));
  document.addEventListener("visibilitychange", schedule);
  hero.onkeydown = (ev) => {
    if (["ArrowLeft", "ArrowRight"].includes(ev.key)) {
      show(ev.key === "ArrowLeft" ? -1 : 1);
      ev.preventDefault();
    }
  };
  hero.ontouchstart = (ev) => {
    x = ev.touches[0].clientX;
  };
  hero.ontouchend = (ev) => {
    if (x === null) return;
    const dx = ev.changedTouches[0].clientX - x;
    if (Math.abs(dx) > 60) show(dx < 0 ? 1 : -1);
    x = null;
  };
  schedule();
}
try {
  if (
    window === window.top &&
    localStorage.getItem("dinbye-editor-hint") === "1"
  ) {
    fetch("/api/visual-access", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) {
          if (r.status === 401 || r.status === 403)
            localStorage.removeItem("dinbye-editor-hint");
          return;
        }
        const { edit, entry } = await r.json();
        if (!edit || !entry) return;
        const link = document.createElement("a");
        link.className = "visualEntry";
        link.textContent = "✎ 编辑此页";
        link.href =
          entry + "/edit?page=" + encodeURIComponent(location.pathname);
        document.body.append(link);
      })
      .catch(() => {});
  }
} catch {}
$$("[data-src]").forEach(
  (x) => (x.onclick = () => ($("#mainpic").src = x.dataset.src)),
);
if ($(".print")) $(".print").onclick = () => window.print();
if ($("#quote")) {
  const q = $("#quote"),
    product = q.elements.product,
    sz = q.elements.size,
    box = $("#d61selection");
  const token = document.createElement("input");
  token.type = "hidden";
  token.name = "requestId";
  token.value = crypto.randomUUID();
  q.append(token);
  sz.setAttribute("list", "d61sizes");
  function sync(reset) {
    const opt = product.selectedOptions[0];
    if (reset) sz.value = "";
    const choices = (opt?.dataset.sizes || "").split(/,\s*/).filter(Boolean);
    $("#d61sizes").replaceChildren(...choices.map((n) => new Option(n, n)));
    box.replaceChildren();
    box.hidden =
      !opt?.dataset.image ||
      new URLSearchParams(location.search).get("list") === "1";
    if (!box.hidden) {
      const img = new Image();
      img.alt = opt.textContent;
      img.src = opt.dataset.image;
      box.append(img, document.createTextNode(opt.textContent));
    }
  }
  product.addEventListener("change", () => sync(true));
  sync(false);
  document.querySelector("[name=quantity]").min = "1";
  document.querySelector("[name=quantity]").max = "999999999";
}
if ($("#quote"))
  $("#quote").onsubmit = async (ev) => {
    ev.preventDefault();
    const form = ev.target,
      btn = form.querySelector("button.btn"),
      status = form.querySelector("[role=status]");
    if (btn.disabled) return;
    btn.disabled = true;
    const messages = {
      de: [
        "Wird gesendet…",
        "Vielen Dank. Ihre Anfrage ist eingegangen. Referenz ",
      ],
      fr: [
        "Envoi en cours…",
        "Merci, votre demande a bien été reçue. Référence ",
      ],
      es: ["Enviando…", "Gracias, hemos recibido su solicitud. Referencia "],
    }[document.documentElement.lang];
    status.textContent = messages?.[0] || (zh ? "提交中…" : "Sending…");
    try {
      const r = await fetch("/api/quote", {
        method: "POST",
        body: new FormData(form),
      });
      const data = await r.json();
      if (!r.ok) throw Error(zh ? data.error : data.en);
      document.dispatchEvent(new Event("quoted"));
      form.replaceChildren(status);
      status.classList.add("success");
      status.textContent =
        (messages?.[1] ||
          (zh
            ? "已收到您的需求。请保存询盘编号 "
            : "Thank you. Your request has been received. Reference ")) +
        data.id;
      if (["pending", "blocked"].includes(data.disposition))
        status.textContent +=
          " " +
          (zh
            ? data.disposition === "blocked"
              ? "附件已拦截，文字询盘已保存。"
              : "附件等待扫描，文字询盘已保存。"
            : data.disposition === "blocked"
              ? "File rejected. Your message was saved."
              : "File awaiting review. Your message was saved.");
      status.tabIndex = -1;
      status.focus();
      const card = document.createElement("div");
      card.className = "span d61success";
      const back = document.createElement("a");
      const [label, detail] = {
        zh: ["返回产品中心", "请保留编号，后续联系时提供。"],
        de: ["Produkte", "Bitte bewahren Sie die Nummer auf."],
        fr: ["Produits", "Conservez votre référence."],
        es: ["Productos", "Guarde la referencia."],
      }[document.documentElement.lang.slice(0, 2)] || [
        "View products",
        "Keep your reference for any follow-up.",
      ];
      back.textContent = label + " ↗";
      back.href = location.pathname.replace(/\/quote\/?$/, "/products");
      card.append(document.createTextNode(detail + " "), back);
      form.append(card);
      status.scrollIntoView({ block: "center" });
    } catch (err) {
      window.turnstile?.reset();
      btn.disabled = false;
      status.textContent = err.message || (zh ? "请重试" : "Please try again.");
    }
  };
