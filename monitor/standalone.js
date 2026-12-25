// src/operations.js
var policyKeys = "privacy cookies terms legal disclaimer copyright warranty returns shipping support accessibility".split(
  " "
);
var brandKeys = "story factory capacity research markets after-sales quality certificates oem projects reviews team exhibitions faq technical distributors".split(
  " "
);
var emailOk = (x) => typeof x === "string" && x.length <= 150 && /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(x);
async function sendMail(env, to, subject, text) {
  if (!env.RESEND_API_KEY || !env.MAIL_FROM || !emailOk(to)) return false;
  try {
    return (await fetch("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(7500),
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ from: env.MAIL_FROM, to: [to], subject, text })
    })).ok;
  } catch {
    return false;
  }
}

// src/monitor.js
var get63 = async (q, k) => (await q("SELECT value FROM monitor63 WHERE key=?", k).first())?.value;
var set63 = (q, k, v) => q(
  "INSERT INTO monitor63(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value",
  k,
  v
).run();
var iso63 = () => (/* @__PURE__ */ new Date()).toISOString();
function weKey(env) {
  const x = String(env.WECOM_WEBHOOK || "");
  return /^https:\/\/qyapi\.weixin\.qq\.com\/cgi-bin\/webhook\/send\?key=[a-z0-9_-]{12,120}$/i.test(
    x
  ) ? x : "";
}
function channels63(env) {
  return {
    mail: !!(env.RESEND_API_KEY && env.MAIL_FROM && (env.SECURITY_TO || env.MAIL_TO)),
    wecom: !!weKey(env),
    enabled: env.SECURITY_ALERT === "1" || env.LOGIN_ALERT === "1",
    signin: env.LOGIN_ALERT === "1"
  };
}
async function wecom(env, text) {
  try {
    const reply = await fetch(weKey(env), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        msgtype: "text",
        text: { content: text.slice(0, 560) }
      }),
      redirect: "error",
      signal: AbortSignal.timeout(7e3)
    });
    return reply.ok && (await reply.json()).errcode === 0;
  } catch {
    return false;
  }
}
async function deliver63(env, kind, detail, level, test = false) {
  const opts = channels63(env);
  if (!test && !opts.enabled) return "\u672A\u5F00\u542F";
  const subject = "Dinbye | " + ({ high: "\u7D27\u6025", warn: "\u6CE8\u610F", info: "\u901A\u77E5" }[level] || "\u5B89\u5168") + " \xB7 " + kind;
  const msg = [
    subject,
    env.SITE_ORIGIN || "Dinbye",
    detail,
    iso63(),
    "\u8BF7\u767B\u5F55\u5B89\u5168\u76D1\u63A7\u4E2D\u5FC3\u6838\u5B9E\u3002"
  ].join("\n");
  const [mail, wx] = await Promise.all([
    opts.mail ? sendMail(env, env.SECURITY_TO || env.MAIL_TO, subject, msg) : null,
    opts.wecom ? wecom(env, msg) : null
  ]);
  const flag = (v) => v === null ? "\u672A\u914D\u7F6E" : v ? "\u5DF2\u63A5\u53D7" : "\u5931\u8D25";
  return "\u90AE\u4EF6" + flag(mail) + " \xB7 \u4F01\u5FAE" + flag(wx);
}
async function signal63(q, env, kind, detail, level = "warn", request, test = false) {
  const ray = (request?.headers.get("CF-Ray") || "").slice(0, 60);
  const row = await q(
    "INSERT INTO incident63(at,level,kind,detail,ray,delivery) VALUES(?,?,?,?,?,'\u5904\u7406\u4E2D') RETURNING id",
    iso63(),
    level,
    kind,
    String(detail).slice(0, 250),
    ray
  ).first();
  const delivery = await deliver63(env, kind, detail, level, test);
  await q(
    "UPDATE incident63 SET delivery=? WHERE id=?",
    delivery,
    row.id
  ).run();
  return delivery;
}

// monitor/worker.js
var query = (env) => (sql, ...args) => env.DB.prepare(sql).bind(...args);
var bytes = new TextEncoder();
var sha = async (data) => new Uint8Array(await crypto.subtle.digest("SHA-256", bytes.encode(data)));
var hex = (arr) => Array.from(arr, (x) => x.toString(16).padStart(2, "0")).join("");
async function sameSecret(got, expected) {
  if (!expected || expected.length < 32 || !got || got.length > 256)
    return false;
  const [a, b] = await Promise.all([sha(got), sha(expected)]);
  if (crypto.subtle.timingSafeEqual) return crypto.subtle.timingSafeEqual(a, b);
  return a.reduce((n, v, i) => n | v ^ b[i], 0) === 0;
}
async function readSmall(response, max) {
  if (!response.body || Number(response.headers.get("content-length")) > max)
    throw Error("size");
  const reader = response.body.getReader(), decoder = new TextDecoder();
  let s = "", n = 0;
  for (; ; ) {
    const { done, value } = await reader.read();
    if (done) return s + decoder.decode();
    if ((n += value.byteLength) > max) {
      await reader.cancel();
      throw Error("size");
    }
    s += decoder.decode(value, { stream: true });
  }
}
async function webhook(r, env, ctx) {
  if (r.method !== "POST" || new URL(r.url).pathname !== "/alerts" || !await sameSecret(r.headers.get("cf-webhook-auth"), env.CF_ALERT_SECRET))
    return new Response("Not found", { status: 404 });
  let body;
  try {
    body = JSON.parse(await readSmall(r, 65536));
  } catch {
    return new Response("Invalid payload", { status: 400 });
  }
  const type = String(body?.alert_type || "").slice(0, 85).replace(/[^a-z0-9_-]/gi, "");
  const demo = !type || !!body?.test || /test/i.test(type) || /\btest (?:alert|notification)\b/i.test(String(body?.text || ""));
  const q = query(env), kind = demo ? "Cloudflare \u6D4B\u8BD5\u6216\u672A\u77E5\u901A\u77E5" : /ddos/i.test(type) ? "Cloudflare DDoS \u4E8B\u4EF6" : "Cloudflare \u5E73\u53F0\u4E8B\u4EF6";
  const detail = (type || "\u672A\u6307\u5B9A\u7C7B\u578B") + " \xB7 \u8BF7\u5230 Cloudflare \u544A\u8B66\u5386\u53F2\u6838\u5BF9\u76EE\u6807\u57DF\u540D\u53CA\u8BE6\u60C5";
  const key = "hook:" + kind, stamp = Date.now();
  const claim = await q(
    "INSERT INTO monitor63(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE CAST(value AS INTEGER)<? RETURNING key",
    key,
    String(stamp),
    stamp - 6e4
  ).first();
  if (claim)
    ctx.waitUntil(signal63(q, env, kind, detail, demo ? "info" : "high", r));
  return new Response("OK");
}
async function probeHome(url) {
  const start = Date.now();
  try {
    const result = await fetch(url.href, {
      redirect: "manual",
      headers: { Accept: "text/html", "Cache-Control": "no-cache" },
      signal: AbortSignal.timeout(12e3)
    });
    if (result.status !== 200 || !result.headers.get("content-type")?.includes("text/html"))
      return { status: "HTTP " + result.status + " \xB7 \u672A\u8FD4\u56DE\u6B63\u5E38\u9996\u9875" };
    const html = await readSmall(result, 2e6);
    if (!/<\/html>/i.test(html) || !/<body\b/i.test(html))
      return { status: "\u9996\u9875\u5185\u5BB9\u4E0D\u5B8C\u6574" };
    const stable = html.replace(
      /(data-cfemail="|\/cdn-cgi\/l\/email-protection#)[0-9a-f]+/gi,
      "$1*"
    ).replace(/nonce="[^"]+"/gi, 'nonce="*"');
    return {
      status: "HTTP 200",
      ms: Date.now() - start,
      hash: hex(await sha(stable))
    };
  } catch {
    return { status: "\u8D85\u65F6\u3001\u8FDE\u63A5\u5931\u8D25\u6216\u9875\u9762\u8FC7\u5927" };
  }
}
async function resolve(name) {
  try {
    const res = await fetch(
      "https://cloudflare-dns.com/dns-query?name=" + encodeURIComponent(name) + "&type=A",
      {
        headers: { accept: "application/dns-json" },
        redirect: "error",
        signal: AbortSignal.timeout(7e3)
      }
    );
    if (!res.ok) return false;
    const data = await res.json();
    return data.Status === 0 && !!data.Answer?.some((record) => record.type === 1);
  } catch {
    return false;
  }
}
async function runMonitor(env) {
  const url = new URL(env.SITE_ORIGIN);
  if (url.protocol !== "https:" || url.username || url.password || url.href !== url.origin + "/" || url.port)
    throw Error("Use the HTTPS homepage origin");
  const q = query(env);
  const [page, dns] = await Promise.all([
    probeHome(url),
    resolve(url.hostname)
  ]);
  const [last, approved, maintenance, backup] = await Promise.all([
    get63(q, "probe"),
    get63(q, "approved"),
    get63(q, "maintenance"),
    env.BACKUP_ALERT === "1" ? q("SELECT at,detail FROM jobs WHERE key='backup'").first() : null
  ]);
  const prev = last ? JSON.parse(last) : {};
  const paused = maintenance === "on";
  const next = {
    ...page,
    at: Date.now(),
    site: url.origin,
    dns,
    paused,
    channels: channels63(env),
    hook: !!(env.CF_ALERT_SECRET?.length >= 32),
    checks: {}
  };
  const alerts = [];
  function check(key, bad, label, detail, threshold = 1) {
    const old = prev.checks?.[key] || 0;
    const count = next.checks[key] = bad ? old + 1 : 0;
    if (count === threshold) alerts.push([label, detail, "high"]);
    if (!bad && old >= threshold)
      alerts.push([label + " \xB7 \u5DF2\u89E3\u9664", "\u5F02\u5E38\u6761\u4EF6\u5DF2\u6D88\u5931\uFF0C\u8BF7\u590D\u6838\u3002", "info"]);
  }
  if (!paused) check("down", !page.hash, "\u9996\u9875\u8BBF\u95EE\u5F02\u5E38", page.status, 2);
  else next.checks.down = prev.checks?.down || 0;
  check(
    "dns",
    !dns,
    "\u57DF\u540D\u89E3\u6790\u5F02\u5E38",
    url.hostname + " \u8FDE\u7EED\u4E24\u6B21\u672A\u83B7\u5F97 A \u8BB0\u5F55\uFF0C\u4EA6\u53EF\u80FD\u4E3A\u89E3\u6790\u670D\u52A1\u6545\u969C\u3002",
    2
  );
  if (!paused && page.hash)
    check(
      "changed",
      !!approved && approved !== page.hash,
      "\u9996\u9875\u5185\u5BB9\u53D8\u5316",
      "\u4E0E\u5DF2\u786E\u8BA4 HTML \u4E0D\u540C\uFF0C\u6B63\u5E38\u53D1\u5E03\u4E5F\u53EF\u80FD\u89E6\u53D1\u3002\u8BF7\u6838\u5B9E\u540E\u66F4\u65B0\u57FA\u51C6\u3002"
    );
  else next.checks.changed = prev.checks?.changed || 0;
  if (env.BACKUP_ALERT === "1")
    check(
      "backup",
      !backup || backup.detail.startsWith("FAILED") || Date.now() - Date.parse(backup.at) > 36 * 36e5,
      "\u5907\u4EFD\u5F02\u5E38",
      "\u6700\u8FD1 36 \u5C0F\u65F6\u5185\u672A\u53D1\u73B0\u6709\u6548\u5907\u4EFD\u6216\u4EFB\u52A1\u5931\u8D25\u3002"
    );
  await set63(q, "probe", JSON.stringify(next));
  if (await get63(q, "test-until")) {
    const test = await q(
      "DELETE FROM monitor63 WHERE key='test-until' RETURNING value"
    ).first();
    if (test && +test.value > Date.now())
      await signal63(
        q,
        env,
        "\u72EC\u7ACB\u76D1\u6D4B\u6D4B\u8BD5",
        "\u72EC\u7ACB Worker \u5DF2\u6267\u884C\uFF0C\u8BF7\u6838\u5BF9\u8BE5\u6E20\u9053\u6536\u4EF6\u3002",
        "info",
        null,
        true
      );
  }
  await Promise.all(alerts.map((args) => signal63(q, env, ...args)));
  return next;
}
var worker_default = {
  fetch: webhook,
  async scheduled(event, env) {
    try {
      await runMonitor(env);
    } catch (error) {
      if (Math.floor(event.scheduledTime / 6e4) % 15 === 0)
        await deliver63(
          env,
          "\u76D1\u63A7\u4EFB\u52A1\u5F02\u5E38",
          "\u8BF7\u68C0\u67E5 Worker \u8FD0\u884C\u65E5\u5FD7\u3001DB \u7ED1\u5B9A\u4E0E SITE_ORIGIN\u3002",
          "high"
        );
      throw error;
    }
  }
};
export {
  worker_default as default
};
