// Integration tests use a temporary local database and synthetic destinations only.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync, rmSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { runMonitor, webhook } from "../monitor/worker.js";
import { entry } from "../src/entry.js";
import { policy63, deliver63 } from "../src/monitor.js";
const dir = mkdtempSync(join(tmpdir(), "dinbye63-")),
  base = "http://127.0.0.1:8788",
  editor = crypto.randomUUID();
const proc = spawn(process.execPath, ["local.mjs"], {
  env: {
    ...process.env,
    HOME: dir,
    USERPROFILE: dir,
    DINBYE_TEST_EDITOR: editor,
  },
  stdio: ["ignore", "pipe", "inherit"],
});
const nativeFetch = globalThis.fetch;
let sql,
  cookie = "";
const q = (text, ...params) => ({
  first: async () => sql.prepare(text).get(...params),
  run: async () => sql.prepare(text).run(...params),
});
async function call(url, body, status = 200) {
  const response = await nativeFetch(base + url, {
    method: body ? "POST" : "GET",
    body: body ? JSON.stringify(body) : undefined,
    headers: {
      Origin: base,
      Cookie: cookie,
      "CF-Ray": "example-id",
      "Content-Type": "application/json",
    },
    redirect: "manual",
  });
  assert.equal(response.status, status, url);
  if (response.headers.has("set-cookie"))
    cookie = response.headers.get("set-cookie").split(";")[0];
  return response;
}
const read = async (op, n = 200) => (await call("/api/monitor", op, n)).json();
try {
  const [msg] = await Promise.race([
    once(proc.stdout, "data"),
    once(proc, "exit").then(() => {
      throw Error("Please close local preview");
    }),
  ]);
  const pw = String(msg).match(/[0-9a-f-]{36}/)[0];
  assert.equal(entry, "/dingbaiyiD5214");
  for (const path of [
    "/admin",
    "/Admin/",
    "/admin/edit",
    "/admin-preview",
    "/zh/admin-preview",
    entry.toLowerCase(),
  ])
    await call(path, null, 404);
  await call("/api/login", { password: pw }, 404);
  await call("/api/visual-access", null, 401);
  for (const p of ["/", "/robots.txt", "/sitemap.xml"])
    assert(!(await (await call(p)).text()).includes(entry));
  for (const name of readdirSync("public").filter((n) => n.endsWith(".js")))
    assert(!readFileSync("public/" + name, "utf8").includes(entry));
  const front = await call(entry);
  assert(front.headers.get("X-Robots-Tag").includes("noindex"));
  assert((await front.text()).includes("monitor.js"));
  await call(entry + "/edit");
  await call(entry + "/preview-zh");
  await read(null, 401);
  await call(entry + "/login", { password: editor });
  await read(null, 403);
  await read({ op: "pause", value: true }, 403);
  for (let i = 0; i < 5; i++)
    await call(entry + "/login", { password: "test" }, 401);
  await call(entry + "/login", { password: pw });
  assert.equal((await (await call("/api/visual-access")).json()).entry, entry);
  let x = await read();
  assert.equal(x.items.filter((v) => v.kind === "登录异常").length, 1);
  assert.equal(x.items.find((v) => v.kind === "登录异常").ray, "example-id");
  assert(!JSON.stringify(x).includes(pw));
  await read({ op: "pause", value: true }, 428);
  await call("/api/reauth", { password: pw });
  await read({ op: "ack", id: x.items[0].id });
  await read({ op: "ack", id: x.items[0].id }, 409);
  await read({ op: "pause", value: true });
  assert.equal((await call("/", null, 503)).headers.get("Retry-After"), "600");
  await call("/api/quote", {}, 503);
  await call(entry);
  await call(entry + "/login", { password: pw });
  await call("/api/reauth", { password: pw });
  assert((await read()).paused);
  await read({ op: "pause", value: false });
  const html = await (await call("/")).text();
  await read({ op: "approve", hash: "invalid" }, 409);
  await read({ op: "test" });
  sql = new DatabaseSync(join(dir, ".dinbye-preview", "preview.sqlite"));
  const env = {
    SITE_ORIGIN: "https://example.org",
    DB: { prepare: (text) => ({ bind: (...args) => q(text, ...args) }) },
    CF_ALERT_SECRET: crypto.randomUUID(),
    SECURITY_ALERT: "1",
    MAIL_FROM: "test@example.org",
    SECURITY_TO: "security@example.org",
    RESEND_API_KEY: "mock",
    WECOM_WEBHOOK:
      "https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=" +
      crypto.randomUUID(),
  };
  let ok = true,
    dns = true,
    body = html,
    accepted = true,
    mail = 0,
    wx = 0;
  globalThis.fetch = async (url, options) => {
    if (url === "https://example.org/")
      return new Response(body, {
        status: ok ? 200 : 503,
        headers: { "Content-Type": "text/html" },
      });
    if (url.startsWith("https://cloudflare-dns.com/"))
      return Response.json({
        Status: dns ? 0 : 3,
        Answer: dns ? [{ type: 1 }] : [],
      });
    if (url === env.WECOM_WEBHOOK) {
      wx++;
      assert.equal(JSON.parse(options.body).msgtype, "text");
      return Response.json({ errcode: accepted ? 0 : 40001 });
    }
    if (url === "https://api.resend.com/emails") {
      mail++;
      assert.equal(JSON.parse(options.body).to[0], env.SECURITY_TO);
      return Response.json({}, { status: accepted ? 200 : 403 });
    }
    throw Error("Unexpected outbound request");
  };
  const first = await runMonitor(env);
  assert.equal(first.hash.length, 64);
  await read({ op: "approve", hash: first.hash });
  body = html.replaceAll("DINBYDIS", "Changed");
  await runMonitor(env);
  await runMonitor(env);
  assert.equal(mail, 1);
  assert.equal(wx, 1);
  ok = false;
  dns = false;
  await runMonitor(env);
  assert.equal(mail, 1);
  await runMonitor(env);
  assert.equal(mail, 3);
  await runMonitor(env);
  assert.equal(mail, 3);
  body = html;
  ok = dns = true;
  await runMonitor(env);
  assert.equal(mail, 6);
  await runMonitor({ ...env, BACKUP_ALERT: "1" });
  assert.equal(mail, 7);
  accepted = false;
  assert.equal(
    await deliver63(env, "test", "test", "high"),
    "邮件失败 · 企微失败",
  );
  assert.equal(
    await deliver63(
      { ...env, WECOM_WEBHOOK: "https://example.org/test" },
      "test",
      "test",
      "info",
    ),
    "邮件失败 · 企微未配置",
  );
  accepted = true;
  const tasks = [];
  const receive = (secret) =>
    webhook(
      new Request("https://example.org/alerts", {
        method: "POST",
        body: JSON.stringify({ alert_type: "ddos_attack_l7_alert" }),
        headers: { "cf-webhook-auth": secret },
      }),
      env,
      { waitUntil: (p) => tasks.push(p) },
    );
  assert.equal((await receive("bogus")).status, 404);
  assert.equal((await receive(env.CF_ALERT_SECRET)).status, 200);
  await receive(env.CF_ALERT_SECRET);
  await Promise.all(tasks);
  assert.equal(tasks.length, 1);
  await policy63(q, env, [{ name: "demo", role: "admin" }]);
  await read({ op: "probe-test" });
  await runMonitor(env);
  const out = await read({ op: "evidence", days: 7 });
  assert.equal(
    out.events.filter(
      (x) => x.kind === "独立监测测试" && x.delivery.includes("企微已接受"),
    ).length,
    1,
  );
  for (const kind of [
    "后台权限配置变化",
    "Cloudflare DDoS 事件",
    "首页访问异常",
    "首页内容变化",
    "域名解析异常",
    "备份异常",
  ])
    assert(
      out.events.some((x) => x.kind === kind),
      kind,
    );
  assert(!JSON.stringify(out).includes(env.CF_ALERT_SECRET));
  assert(out.audit.length > 0);
  const all = await (await call("/api/monitor?filter=high")).json();
  assert(all.items.length && all.items.every((v) => v.level === "high"));
  console.log(
    "OK · 6.3 path isolation, authentication, permissions, evidence, maintenance recovery, DDoS webhook, policy, mock email/WeCom, DNS, uptime, baseline and backup",
  );
} finally {
  globalThis.fetch = nativeFetch;
  sql?.close();
  if (proc.exitCode === null) {
    proc.kill();
    await once(proc, "exit");
  }
  rmSync(dir, { recursive: true, force: true });
}
