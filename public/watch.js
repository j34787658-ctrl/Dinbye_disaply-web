const root63 = "/" + location.pathname.split("/")[1];
// Only explicit user interaction extends a session. Chat polling never renews it.
(() => {
  let touch = Date.now(),
    last = 0,
    armed = false,
    modal,
    checking = false;
  const reset = () => {
    touch = Date.now();
    last = touch;
    armed = true;
    modal?.close();
  };
  window.armDinbye = reset;
  if (location.pathname.startsWith(root63 + "/edit")) reset();
  for (const k of ["keydown", "pointerdown", "wheel", "input"])
    document.addEventListener(
      k,
      (e) => {
        if (e.isTrusted && armed && !modal?.open) touch = Date.now();
      },
      { capture: true, passive: true },
    );
  const leave = () => {
    armed = false;
    window.dinbyeExpired = true;
    document.body.replaceChildren();
    window.onbeforeunload = null;
    location.replace(root63);
  };
  async function check() {
    if (!armed || checking || document.querySelector("#login")) return;
    checking = true;
    try {
      const idle = Date.now() - touch;
      if (idle > 1799000 || (Date.now() - last >= 60000 && touch > last)) {
        const pulse = idle < 60000 && touch > last;
        const r = await fetch(pulse ? "/api/pulse" : "/api/session-status", {
          method: pulse ? "POST" : "GET",
          cache: "no-store",
        });
        if ([401, 403].includes(r.status)) {
          leave();
          return;
        }
        if (!r.ok) throw Error();
        last = Date.now();
        if (!pulse) {
          const { left } = await r.json();
          if (left > 121000) {
            touch = Date.now() - 1800000 + left;
            modal?.close();
            return;
          }
        }
      }
      if (Date.now() - touch >= 1680000) {
        if (!modal) {
          modal = document.createElement("dialog");
          modal.innerHTML =
            '<h3>登录即将过期</h3><p>请继续登录并保存编辑内容，超时后未保存的改动会丢失。</p><button class="btn">继续工作</button>';
          document.body.append(modal);
          modal.oncancel = (e) => e.preventDefault();
          modal.querySelector("button").onclick = async () => {
            try {
              const a = await fetch("/api/pulse", { method: "POST" });
              if (a.ok) reset();
              else leave();
            } catch {
              leave();
            }
          };
        }
        if (!modal.open) modal.showModal();
      }
    } catch {
      if (Date.now() - touch >= 1800000) leave();
    } finally {
      checking = false;
    }
  }
  setInterval(check, 10000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) check();
  });
  addEventListener("pageshow", (e) => {
    if (e.persisted) location.reload();
  });
})();
