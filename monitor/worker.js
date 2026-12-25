// Separate deployment. No HTTP probe target is read from visitors or webhook data.
import {
  channels63,
  deliver63,
  get63,
  set63,
  signal63,
} from "../src/monitor.js";
const query =
  (env) =>
  (sql, ...args) =>
    env.DB.prepare(sql).bind(...args);
const bytes = new TextEncoder();
const sha = async (data) =>
  new Uint8Array(await crypto.subtle.digest("SHA-256", bytes.encode(data)));
const hex = (arr) =>
  Array.from(arr, (x) => x.toString(16).padStart(2, "0")).join("");
async function sameSecret(got, expected) {
  if (!expected || expected.length < 32 || !got || got.length > 256)
    return false;
  const [a, b] = await Promise.all([sha(got), sha(expected)]);
  if (crypto.subtle.timingSafeEqual) return crypto.subtle.timingSafeEqual(a, b);
  return a.reduce((n, v, i) => n | (v ^ b[i]), 0) === 0;
}
async function readSmall(response, max) {
  if (!response.body || Number(response.headers.get("content-length")) > max)
    throw Error("size");
  const reader = response.body.getReader(),
    decoder = new TextDecoder();
  let s = "",
    n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return s + decoder.decode();
    if ((n += value.byteLength) > max) {
      await reader.cancel();
      throw Error("size");
    }
    s += decoder.decode(value, { stream: true });
  }
}
export async function webhook(r, env, ctx) {
  if (
    r.method !== "POST" ||
    new URL(r.url).pathname !== "/alerts" ||
    !(await sameSecret(r.headers.get("cf-webhook-auth"), env.CF_ALERT_SECRET))
  )
    return new Response("Not found", { status: 404 });
  let body;
  try {
    body = JSON.parse(await readSmall(r, 65536));
  } catch {
    return new Response("Invalid payload", { status: 400 });
  }
  const type = String(body?.alert_type || "")
    .slice(0, 85)
    .replace(/[^a-z0-9_-]/gi, "");
  const demo =
    !type ||
    !!body?.test ||
    /test/i.test(type) ||
    /\btest (?:alert|notification)\b/i.test(String(body?.text || ""));
  const q = query(env),
    kind = demo
      ? "Cloudflare 测试或未知通知"
      : /ddos/i.test(type)
        ? "Cloudflare DDoS 事件"
        : "Cloudflare 平台事件";
  const detail =
    (type || "未指定类型") + " · 请到 Cloudflare 告警历史核对目标域名及详情";
  const key = "hook:" + kind,
    stamp = Date.now();
  const claim = await q(
    "INSERT INTO monitor63(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value WHERE CAST(value AS INTEGER)<? RETURNING key",
    key,
    String(stamp),
    stamp - 60000,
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
      signal: AbortSignal.timeout(12000),
    });
    if (
      result.status !== 200 ||
      !result.headers.get("content-type")?.includes("text/html")
    )
      return { status: "HTTP " + result.status + " · 未返回正常首页" };
    const html = await readSmall(result, 2000000);
    if (!/<\/html>/i.test(html) || !/<body\b/i.test(html))
      return { status: "首页内容不完整" };
    // Ignore per-request Cloudflare mail obfuscation tokens and challenge platform injection IDs.
    const stable = html
      .replace(
        /(data-cfemail="|\/cdn-cgi\/l\/email-protection#)[0-9a-f]+/gi,
        "$1*",
      )
      .replace(/nonce="[^"]+"/gi, 'nonce="*"');
    return {
      status: "HTTP 200",
      ms: Date.now() - start,
      hash: hex(await sha(stable)),
    };
  } catch {
    return { status: "超时、连接失败或页面过大" };
  }
}
async function resolve(name) {
  try {
    const res = await fetch(
      "https://cloudflare-dns.com/dns-query?name=" +
        encodeURIComponent(name) +
        "&type=A",
      {
        headers: { accept: "application/dns-json" },
        redirect: "error",
        signal: AbortSignal.timeout(7000),
      },
    );
    if (!res.ok) return false;
    const data = await res.json();
    return (
      data.Status === 0 && !!data.Answer?.some((record) => record.type === 1)
    );
  } catch {
    return false;
  }
}
export async function runMonitor(env) {
  const url = new URL(env.SITE_ORIGIN);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.href !== url.origin + "/" ||
    url.port
  )
    throw Error("Use the HTTPS homepage origin");
  const q = query(env);
  const [page, dns] = await Promise.all([
    probeHome(url),
    resolve(url.hostname),
  ]);
  const [last, approved, maintenance, backup] = await Promise.all([
    get63(q, "probe"),
    get63(q, "approved"),
    get63(q, "maintenance"),
    env.BACKUP_ALERT === "1"
      ? q("SELECT at,detail FROM jobs WHERE key='backup'").first()
      : null,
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
    checks: {},
  };
  const alerts = [];
  function check(key, bad, label, detail, threshold = 1) {
    const old = prev.checks?.[key] || 0;
    const count = (next.checks[key] = bad ? old + 1 : 0);
    if (count === threshold) alerts.push([label, detail, "high"]);
    if (!bad && old >= threshold)
      alerts.push([label + " · 已解除", "异常条件已消失，请复核。", "info"]);
  }
  if (!paused) check("down", !page.hash, "首页访问异常", page.status, 2);
  else next.checks.down = prev.checks?.down || 0;
  check(
    "dns",
    !dns,
    "域名解析异常",
    url.hostname + " 连续两次未获得 A 记录，亦可能为解析服务故障。",
    2,
  );
  if (!paused && page.hash)
    check(
      "changed",
      !!approved && approved !== page.hash,
      "首页内容变化",
      "与已确认 HTML 不同，正常发布也可能触发。请核实后更新基准。",
    );
  else next.checks.changed = prev.checks?.changed || 0;
  if (env.BACKUP_ALERT === "1")
    check(
      "backup",
      !backup ||
        backup.detail.startsWith("FAILED") ||
        Date.now() - Date.parse(backup.at) > 36 * 3600000,
      "备份异常",
      "最近 36 小时内未发现有效备份或任务失败。",
    );
  await set63(q, "probe", JSON.stringify(next));
  if (await get63(q, "test-until")) {
    const test = await q(
      "DELETE FROM monitor63 WHERE key='test-until' RETURNING value",
    ).first();
    if (test && +test.value > Date.now())
      await signal63(
        q,
        env,
        "独立监测测试",
        "独立 Worker 已执行，请核对该渠道收件。",
        "info",
        null,
        true,
      );
  }
  await Promise.all(alerts.map((args) => signal63(q, env, ...args)));
  return next;
}
export default {
  fetch: webhook,
  async scheduled(event, env) {
    try {
      await runMonitor(env);
    } catch (error) {
      // Avoid a mail storm if D1 is unavailable. Recheck at the quarter hour.
      if (Math.floor(event.scheduledTime / 60000) % 15 === 0)
        await deliver63(
          env,
          "监控任务异常",
          "请检查 Worker 运行日志、DB 绑定与 SITE_ORIGIN。",
          "high",
        );
      throw error;
    }
  },
};
