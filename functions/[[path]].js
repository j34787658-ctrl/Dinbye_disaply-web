import {
  pagePath,
  sitePages,
  defaultMenu,
  prunePages,
} from "../src/navigation.js";
import { designShell } from "../src/visual.js";
import { designAPI } from "../src/designer.js";
import { publicOrigin, robotRules, sitemap } from "../src/search.js";
import {
  schema3,
  cleanSource,
  admin3,
  public3,
  report,
  removeLead,
  verifyOtp,
  sendMail,
  subscribe,
  intentKeys,
} from "../src/operations.js";
import { publishedPaths } from "../src/pages.js";
import {
  extraSchema,
  staff,
  ownerNames,
  flowSQL,
  track,
  verify,
  validateItems,
  extraFields,
  config,
  initial,
  snapshot,
  extras,
} from "../src/services.js";
import { langs, resolvePath } from "../src/languages.js";
import { products, posts, settings, groups } from "../src/catalog.js";
import { render, links, esc, brand } from "../src/render.js";

const schema = [
  ...extraSchema,
  ...schema3,
  "CREATE TABLE IF NOT EXISTS content(kind TEXT, id TEXT, body TEXT NOT NULL, PRIMARY KEY(kind,id))",
  "CREATE TABLE IF NOT EXISTS leads(id TEXT PRIMARY KEY, created TEXT, body TEXT, stage TEXT, notes TEXT, attachment TEXT, notify TEXT)",
  "CREATE TABLE IF NOT EXISTS assets(id TEXT PRIMARY KEY, mime TEXT, data BLOB, remote INTEGER)",
  "CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, expires INTEGER)",
  "CREATE TABLE IF NOT EXISTS limits(id TEXT PRIMARY KEY, n INTEGER, expires INTEGER)",
  "CREATE TABLE IF NOT EXISTS views(day TEXT PRIMARY KEY, n INTEGER)",
];
const base = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy":
    "default-src 'self'; base-uri 'none'; form-action 'self'; object-src 'none'; frame-ancestors 'none'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self' https://challenges.cloudflare.com https://www.googletagmanager.com https://connect.facebook.net; frame-src 'self' https://challenges.cloudflare.com https://www.youtube-nocookie.com https://player.vimeo.com; media-src 'self' https:; connect-src 'self' https://challenges.cloudflare.com https://*.google-analytics.com https://*.analytics.google.com https://*.googletagmanager.com https://www.facebook.com https://*.googleadservices.com https://*.doubleclick.net https://www.google.com",
};
const json = (x = {}, status = 200, h = {}) =>
  Response.json(x, { status, headers: { ...base, ...h } });
const out = (html, status = 200, type = "text/html") =>
  new Response(html, {
    status,
    headers: { ...base, "Content-Type": type + "; charset=UTF-8" },
  });
const fail = (
  status = 400,
  error = "输入信息有误",
  en = "Check the information and try again.",
) => {
  throw json({ error, en }, status);
};
const uid = () => crypto.randomUUID();
const now = () => Date.now();
const digest = async (s) =>
  [
    ...new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)),
    ),
  ]
    .map((x) => x.toString(16).padStart(2, "0"))
    .join("");
const secretMatch = async (a, b) => {
  let x = await digest(a),
    y = await digest(b),
    diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
};
const str = (x, n = 150) => {
  if (x == null) return "";
  if (typeof x !== "string" || x.length > n) fail(400, "请检查字段长度");
  return x.trim();
};
const emailOK = (x) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x);
const picture = (x) => {
  if (!/^\/(img\/[\w.-]+\.(webp|jpg|png)|media\/[a-f0-9-]{36})$/.test(x))
    fail(400, "图片路径无效，请上传图片");
  return x;
};
function clean(kind, x) {
  if (kind === "options") return config(x, str, picture, fail);
  if (kind === "settings") {
    const v = Object.fromEntries(
      Object.keys(settings).map((k) => [
        k,
        str(x[k], k.toLowerCase().includes("about") ? 4000 : 350),
      ]),
    );
    if (
      !v.title ||
      !v.cnTitle ||
      !v.seo ||
      !v.hero ||
      (v.email && !emailOK(v.email)) ||
      (v.whatsapp && !/^\d{7,15}$/.test(v.whatsapp)) ||
      (v.phone && !/^[\d+ ()-]{5,32}$/.test(v.phone))
    )
      fail(400, "请检查标题、封面和联系方式");
    picture(v.hero);
    if (v.logo) picture(v.logo);
    return v;
  }
  const v = {
    ...extraFields(x, str, picture, fail),
    id: str(x.id, 80),
    name: str(x.name),
    cn: str(x.cn),
    text: str(x.text, 16000),
    zh: str(x.zh, 16000),
    image: picture(x.image),
    rank: Number(x.rank || 0),
    active: x.active === true,
  };
  if (!/^[a-z0-9][a-z0-9-]*$/.test(v.id) || !v.name || !Number.isFinite(v.rank))
    fail(400, "请输入英文名和有效的英文短网址");
  if (kind === "products") {
    if (!Object.hasOwn(groups, x.group)) fail(400, "分类代码无效");
    v.group = x.group;
    v.specs = str(x.specs, 5500);
    v.sizes = str(x.sizes, 300).replaceAll("，", ",");
    if (v.sizes && !/^\d+(\.\d+)?(,\s*\d+(\.\d+)?)*$/.test(v.sizes))
      fail(400, "尺寸请用逗号分隔的数字");
    if (
      v.id === "e-series" &&
      v.sizes.replaceAll(" ", "") !== "65,75,85,86,98,110"
    )
      fail(400, "E 系列尺寸与安装表绑定，请在源码中同步修改");
  } else if (kind === "posts") {
    v.channel = x.channel === "news" ? "news" : "article";
    v.pinned = x.pinned === true;
    v.date = str(x.date, 10);
    if (
      v.date &&
      (!/^\d{4}-\d\d-\d\d$/.test(v.date) ||
        !Number.isFinite(Date.parse(v.date)) ||
        new Date(v.date).toISOString().slice(0, 10) !== v.date)
    )
      fail(400, "请检查发布日期");
    v.source = str(x.source, 500);
    if (v.source) {
      let url;
      try {
        url = new URL(v.source);
      } catch {
        fail(400, "请填写完整的 HTTPS 来源链接");
      }
      if (url.protocol !== "https:" || url.username || url.password)
        fail(400, "请使用 HTTPS 来源链接");
      v.source = url.href;
    }
  } else fail();
  return v;
}
function merge(rows) {
  const data = {
    products: [...products],
    posts: [...posts],
    settings: { ...settings },
    options: { ...initial },
  };
  for (const row of rows) {
    const v = JSON.parse(row.body);
    if (["settings", "options"].includes(row.kind))
      Object.assign(data[row.kind], v);
    else {
      const list = data[row.kind],
        idx = list.findIndex((x) => x.id === row.id);
      if (idx !== -1) list.splice(idx, 1);
      if (v) list.push(v);
    }
  }
  for (const k of ["products", "posts"])
    data[k].sort((a, b) => a.rank - b.rank);
  return data;
}
async function setup(db) {
  try {
    await db.prepare("SELECT version FROM v3installed LIMIT 1").first();
  } catch (err) {
    if (!String(err).includes("no such table")) throw err;
    await db.batch([
      ...schema.map((sql) => db.prepare(sql)),
      db.prepare(
        "INSERT OR IGNORE INTO follow SELECT id,'管理员',substr(created,1,10),stage IN ('won','closed') FROM leads",
      ),
      db.prepare("INSERT OR IGNORE INTO v2installed VALUES(2)"),
      db.prepare("INSERT OR IGNORE INTO v3installed VALUES(3)"),
    ]);
  }
}
const day = () => new Date().toISOString().slice(0, 10);
const adminPage = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>百壹独立站 · Dinbye</title><link rel="icon" href="/mark.svg"><link rel="stylesheet" href="/site.css"><link rel="stylesheet" href="/manage.css"><link rel="stylesheet" href="/v2.css"><script defer src="/crm.js"></script><script defer src="/pro.js"></script><link rel="stylesheet" href="/v3.css"><script defer src="/studio.js"></script><link rel="stylesheet" href="/modules.css"><script defer src="/structure.js"></script><script defer src="/optimize.js"></script><script defer src="/manage.js"></script></head><body><main id="panel">${brand} 正在载入…</main><dialog id="editor"></dialog><div id="notice" role="status" hidden></div></body></html>`;
function encodeAsset(buf) {
  const bytes = new Uint8Array(buf);
  if (bytes.toBase64) return bytes.toBase64();
  let s = "";
  for (let i = 0; i < bytes.length; i += 8192)
    s += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(s);
}
function fileKind(buf) {
  const bytes = new Uint8Array(buf, 0, Math.min(16, buf.byteLength));
  const starts = (...arr) => arr.every((n, i) => bytes[i] === n);
  if (starts(137, 80, 78, 71, 13, 10, 26, 10)) return "image/png";
  if (starts(255, 216, 255)) return "image/jpeg";
  if (starts(37, 80, 68, 70, 45)) return "application/pdf";
  if (
    starts(82, 73, 70, 70) &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return "image/webp";
  return "";
}
async function notify(env, db, record) {
  const state = [];
  async function send(label, url, headers, payload) {
    try {
      let r = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify(payload),
        redirect: "error",
        signal: AbortSignal.timeout(7500),
      });
      state.push(label + (r.ok ? " 已接受" : " 失败 " + r.status));
    } catch {
      state.push(label + " 失败");
    }
  }
  if (env.CRM_WEBHOOK?.startsWith("https://"))
    await send(
      "CRM",
      env.CRM_WEBHOOK,
      env.CRM_TOKEN ? { Authorization: "Bearer " + env.CRM_TOKEN } : {},
      record,
    );
  if (env.RESEND_API_KEY && env.MAIL_FROM && env.MAIL_TO)
    await send(
      "邮件",
      "https://api.resend.com/emails",
      { Authorization: "Bearer " + env.RESEND_API_KEY },
      {
        from: env.MAIL_FROM,
        to: [env.MAIL_TO],
        subject: "Dinbye RFQ " + record.id,
        reply_to: record.email,
        text: Object.entries(record)
          .map(
            ([k, v]) =>
              k +
              " · " +
              (k === "items"
                ? v
                    .map((o) => o.product + " " + o.size + " × " + o.qty)
                    .join(", ")
                : v),
          )
          .join("\n"),
      },
    );
  await db
    .prepare("UPDATE leads SET notify=? WHERE id=?")
    .bind(state.join(" / ") || "未配置通知", record.id)
    .run();
}
export async function onRequest(ctx) {
  try {
    return await handle(ctx);
  } catch (err) {
    if (err instanceof Response) return err;
    console.error(
      "Dinbye request failed",
      err.name,
      err.message?.slice(0, 120),
    );
    return json(
      {
        error: "服务暂不可用，请检查数据库绑定或运行日志",
        en: "Service unavailable. Please retry later.",
      },
      503,
    );
  }
}
async function handle({ request: r, env, waitUntil }) {
  const u = new URL(r.url),
    p = u.pathname.replace(/\/$/, "") || "/",
    db = env.DB,
    post = r.method === "POST";
  if (!post && !["GET", "HEAD"].includes(r.method)) fail(405);
  if (post && r.headers.get("Origin") !== u.origin)
    fail(403, "来源不匹配", "Please submit from this site.");
  if (p === "/admin/edit") return out(designShell);
  if (p === "/admin") return out(adminPage);
  const origin = publicOrigin(env, u);
  if (p === "/robots.txt")
    return out(robotRules(origin, env.GPTBOT), 200, "text/plain");
  if (db) await setup(db);
  const query = (sql, ...args) => db.prepare(sql).bind(...args);
  const data = async () =>
    merge(db ? (await db.prepare("SELECT * FROM content").all()).results : []);
  const fileId = p.split("/").at(-1);
  async function getFile() {
    const x = await query("SELECT * FROM assets WHERE id=?", fileId).first();
    if (!x) fail(404);
    let body = x.data;
    if (!x.remote) {
      if (typeof body === "string") {
        if (Uint8Array.fromBase64) body = Uint8Array.fromBase64(body);
        else {
          const binary = atob(body),
            buf = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) buf[i] = binary.charCodeAt(i);
          body = buf;
        }
      } else if (Array.isArray(body)) body = Uint8Array.from(body);
    }
    if (x.remote) {
      body = (await env.FILES?.get(fileId))?.body;
      if (!body) fail(404);
    }
    const priv = fileId.startsWith("private-");
    return new Response(body, {
      headers: {
        ...base,
        "Content-Type": x.mime,
        ...(priv
          ? {
              "Content-Disposition":
                'attachment; filename="Dinbye-' +
                fileId.slice(8) +
                "." +
                x.mime.split("/")[1] +
                '"',
            }
          : { "Cache-Control": "public,max-age=604800,immutable" }),
      },
    });
  }
  if (/^\/media\/[a-f0-9-]{36}$/.test(p) && db) return getFile();
  if (!p.startsWith("/api/")) {
    if (post) fail(405);
    const preview = p === "/admin-preview" || p === "/zh/admin-preview";
    if (preview) u.pathname = p.startsWith("/zh/") ? "/zh/" : "/";
    const d = await data(),
      prod = d.products.filter((x) => x.active),
      blog = d.posts.filter((x) => x.active);
    const options = {
      ...d.options,
      origin,
      preview,
      mail: !!(env.RESEND_API_KEY && env.MAIL_FROM),
    };
    const v = options.v3 || {};
    const redirect = v.redirects?.find(([from]) => from === u.pathname);
    if (
      redirect &&
      !preview &&
      resolvePath(new URL(u.origin + redirect[1]), options).redirect !== u.href
    )
      return Response.redirect(u.origin + redirect[1] + u.search, 301);
    const resolution = resolvePath(u, options);
    if (resolution.redirect && !preview)
      return Response.redirect(resolution.redirect, 301);

    if (p === "/sitemap.xml")
      return out(
        sitemap(
          origin,
          [
            ...links(prod, blog),
            ...publishedPaths(v),
            ...sitePages(options).map(pagePath),
          ],
          options,
          prod,
          blog,
          esc,
        ),
        200,
        "application/xml",
      );
    const page = render(
      u,
      prod,
      blog,
      d.settings,
      !!db,
      !!env.FILES,
      options,
      env.TURNSTILE_SITE_KEY || "",
    );
    if (preview)
      return new Response(page.html, {
        headers: {
          ...base,
          "X-Frame-Options": "SAMEORIGIN",
          "Content-Security-Policy": base["Content-Security-Policy"].replace(
            "frame-ancestors 'none'",
            "frame-ancestors 'self'",
          ),
          "Content-Type": "text/html; charset=UTF-8",
          "X-Robots-Tag": "noindex",
        },
      });
    if (
      db &&
      page.status === 404 &&
      r.method === "GET" &&
      /^\/[a-z0-9/-]{1,100}$/.test(p)
    )
      waitUntil(
        query(
          "INSERT INTO missing VALUES(?,1,?) ON CONFLICT(path) DO UPDATE SET hits=hits+1,last=excluded.last",
          p,
          new Date().toISOString(),
        ).run(),
      );
    return out(page.html, page.status);
  }
  if (p === "/api/catalog" && !post) {
    const d = await data();
    return json({
      products: d.products.filter((x) => x.active),
      email: d.settings.email,
      phone: d.settings.phone,
    });
  }
  if (!db)
    fail(
      503,
      "请先绑定 D1 数据库 DB 并重新部署",
      "Inquiry storage is not connected.",
    );
  const max = env.FILES ? 5000000 : 800000;
  if (
    +(r.headers.get("content-length") || 0) >
    (p === "/api/restore" ? 8000000 : max + 100000)
  )
    fail(413, "文件过大", "File too large.");
  async function limit(scope, n, ms) {
    const key = await digest(
      scope +
        "|" +
        (r.headers.get("CF-Connecting-IP") || "local") +
        "|" +
        Math.floor(now() / ms),
    );
    const result = await query(
      "INSERT INTO limits VALUES(?,1,?) ON CONFLICT(id) DO UPDATE SET n=n+1 RETURNING n",
      key,
      now() + ms,
    ).first();
    waitUntil(
      db.batch([
        query("DELETE FROM limits WHERE expires<?", now()),
        query("DELETE FROM sessions WHERE expires<?", now()),
        query("DELETE FROM team_sessions WHERE expires<?", now()),
      ]),
    );
    if (result.n > n)
      fail(
        429,
        "操作过于频繁，请稍后再试",
        "Too many requests. Please try later.",
      );
  }
  async function asset(file, priv, pdf = false, fixed = "") {
    if (!file?.size || file.size > max)
      fail(413, "文件为空或过大", "Empty file or file too large.");
    const buf = await file.arrayBuffer(),
      mime = fileKind(buf);
    if (
      !mime ||
      (!priv && !pdf && !fixed && mime === "application/pdf") ||
      (pdf && mime !== "application/pdf") ||
      (priv && mime === "image/webp")
    )
      fail(400, "文件格式无效", "Use a valid PDF, JPG or PNG.");
    if (env.SCANNER) {
      const scan = await env.SCANNER.fetch("https://scanner.internal/scan", {
        method: "POST",
        headers: { "Content-Type": mime },
        body: buf,
      });
      if (!scan.ok || (await scan.json()).clean !== true)
        fail(400, "附件未通过扫描", "File could not be cleared.");
    }
    const id = fixed || (priv ? "private-" : "") + uid(),
      remote = !!env.FILES;
    if (remote) await env.FILES.put(id, buf);
    await query(
      "INSERT INTO assets VALUES(?,?,?,?)",
      id,
      mime,
      remote ? null : encodeAsset(buf),
      Number(remote),
    ).run();
    return id;
  }
  if (post && ["/api/choice", "/api/confirm", "/api/rights"].includes(p))
    return public3({
      p,
      r,
      u,
      q: query,
      env,
      json,
      fail,
      limit,
      str,
      waitUntil,
      verify,
    });
  const approved = async (id, v) => {
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id)) return false;
    const a = await query("SELECT * FROM consent WHERE receipt=?", id).first();
    return !!(
      a &&
      a.version === (v?.version || "3.0") &&
      Date.parse(a.at) > Date.now() - 180 * 86400000 &&
      !JSON.parse(a.choices).revoked &&
      JSON.parse(a.choices).analytics
    );
  };
  if (post && p === "/api/visit") {
    const x = await r.json(),
      d = await data();
    if (!(await approved(x.receipt, d.options.v3))) return json();
    if (!/^\/[a-z0-9/-]{0,150}$/.test(x.path) || x.path.includes("//"))
      return json();
    const dest = new URL(u.origin + x.path);
    dest.searchParams.set("utm_source", cleanSource(x.source) || "Direct");
    await Promise.all([
      query(
        "INSERT INTO views VALUES(?,1) ON CONFLICT(day) DO UPDATE SET n=n+1",
        day(),
      ).run(),
      track(r, dest, query, db),
    ]);
    return json();
  }
  if (p === "/api/chat" && post) {
    const x = await r.json();
    if (!/^[a-f0-9-]{36}$/.test(x.token)) fail();
    const room = await digest(x.token),
      message = str(x.text, 1500);
    if (message) {
      await limit("chat", 25, 600000);
      if (
        !(await query(
          "SELECT id FROM messages WHERE room=? LIMIT 1",
          room,
        ).first())
      )
        await verify(env, r, x.proof, fail);
      await query(
        "INSERT INTO messages(room,sent,speaker,text) VALUES(?,?,?,?)",
        room,
        new Date().toISOString(),
        "Visitor",
        message,
      ).run();
    }
    const list = (
      await query(
        "SELECT sent,speaker,text FROM messages WHERE room=? ORDER BY id DESC LIMIT 100",
        room,
      ).all()
    ).results.reverse();
    return json({ list });
  }
  if (p === "/api/quote" && post) {
    await limit("quote", 8, 600000);
    const form = await r.formData();
    if (form.get("website") || form.get("consent") !== "on") fail();
    await verify(env, r, form.get("cf-turnstile-response"), fail);
    const values = {};
    const lines = form.get("items");
    if (lines) {
      let items;
      try {
        items = JSON.parse(lines);
      } catch {
        fail();
      }
      values.items = validateItems(items, (await data()).products, fail);
    }
    const v = (await data()).options.v3 || {};
    values.version = v.version || "3.0";
    values.intent = intentKeys.includes(form.get("intent"))
      ? form.get("intent")
      : "quote";
    values.schedule = str(form.get("schedule"), 120);
    values.marketing = form.get("marketing") === "on";
    if (await approved(form.get("receipt"), v)) {
      values.source = cleanSource(form.get("source"));
      values.page = str(form.get("page"), 190);
      values.region = r.cf?.country || "";
    }
    for (const k of [
      "name",
      "company",
      "email",
      "country",
      "quantity",
      "size",
      "product",
      "message",
    ])
      values[k] = str(form.get(k), k === "message" ? 4000 : 150);
    if (
      !values.name ||
      !values.message ||
      !emailOK(values.email) ||
      (values.quantity && !/^[1-9]\d{0,8}$/.test(values.quantity))
    )
      fail(
        400,
        "请核对姓名、邮箱、数量及需求",
        "Check your name, email, quantity and project details.",
      );
    if (values.items?.length) {
      values.product = values.items.map((x) => x.product).join(" + ");
      values.quantity = String(values.items.reduce((n, x) => n + x.qty, 0));
      values.size = values.items
        .map((x) => x.size)
        .filter(Boolean)
        .join(", ");
    }
    values.priority =
      values.intent === "distributor" || Number(values.quantity) >= 20
        ? "A"
        : values.company || values.quantity
          ? "B"
          : "C";
    const id = uid(),
      created = new Date().toISOString(),
      file = form.get("file"),
      attachment = file?.size ? await asset(file, true) : "";
    await db.batch([
      query(
        "INSERT INTO leads VALUES(?,?,?,?,?,?,?)",
        id,
        created,
        JSON.stringify(values),
        "new",
        "",
        attachment,
        "处理中",
      ),
      flowSQL(query, id, env),
    ]);
    const assignment = await query(
      "SELECT owner,due FROM follow WHERE id=?",
      id,
    ).first();
    waitUntil(
      notify(env, db, {
        id,
        created,
        ...values,
        ...assignment,
        attachment: !!attachment,
      }),
    );
    if (values.marketing)
      waitUntil(
        subscribe(
          query,
          env,
          values.email.toLowerCase(),
          values.version,
          u.origin,
        ),
      );
    if (env.ACK_MAIL === "1")
      waitUntil(
        sendMail(
          env,
          values.email,
          "Dinbye | Request received",
          "Thank you for contacting Dinbye. Your reference is " +
            id +
            ". Please include it when contacting our team.",
        ),
      );
    return json({ id }, 201);
  }
  const password = env.ADMIN_PASSWORD;
  if (!password || password.length < 16)
    fail(
      503,
      "请在 Cloudflare 设置至少 16 位的 ADMIN_PASSWORD Secret 后重新部署",
    );
  const token = r.headers
    .get("Cookie")
    ?.match(/(?:^|;\s*)dinbye=([a-f0-9-]+)/)?.[1];
  const members = staff(env);
  const region = r.cf?.country || "-",
    device = (r.headers.get("User-Agent") || "").slice(0, 140);
  const session = async (value) =>
    digest(value + ":" + JSON.stringify(members));
  const cookie = (value, seconds) => ({
    "Set-Cookie": `dinbye=${value}; Path=/api/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${u.protocol === "https:" ? "; Secure" : ""}`,
  });
  if (p === "/api/login" && post) {
    await limit("login", 10, 600000);
    const b = await r.json();
    let member;
    for (const entry of members)
      if (await secretMatch(str(b.password, 512), entry.password))
        member = entry;
    if (!member) {
      await report(query, "访客", "登录失败", region);
      fail(401, "管理密码错误");
    }
    try {
      await verifyOtp(member.otp, b.otp, member.name, query, fail);
    } catch (err) {
      await report(query, member.name, "动态验证失败", region);
      throw err;
    }
    const v = uid() + uid();
    await query(
      "INSERT INTO team_sessions VALUES(?,?,?,?)",
      await session(v),
      member.role,
      member.name,
      now() + 28800000,
    ).run();
    const sid = await session(v);
    await query(
      "INSERT INTO devices VALUES(?,?,?,?)",
      sid,
      new Date().toISOString(),
      device,
      region,
    ).run();
    await report(query, member.name, "登录成功", region + " · " + device);
    if (env.LOGIN_ALERT === "1")
      waitUntil(
        sendMail(
          env,
          env.MAIL_TO,
          "Dinbye | Sign-in",
          member.name + " · " + region + " · " + device,
        ),
      );
    return json({ ok: true }, 200, cookie(v, 28800));
  }
  const who =
    token &&
    (await query(
      "SELECT role,actor FROM team_sessions WHERE id=? AND expires>?",
      await session(token),
      now(),
    ).first());
  if (!who) fail(401, "请登录后台");
  const { role, actor } = who;
  if (["/api/visual", "/api/visual-access"].includes(p)) {
    if (role !== "admin" && role !== "editor") fail(403, "权限不足");
    const response = await designAPI({
      r,
      u,
      p,
      db,
      query,
      actor,
      role,
      json,
      fail,
      clean,
      str,
      picture,
      digest,
      merge,
      env,
    });
    if (post && response.ok && response.headers.get("X-Visual-Published"))
      await report(query, actor, "发布前台修改", region);
    return response;
  }
  if (post || p === "/api/export" || p.startsWith("/api/files/")) {
    const b =
      post && r.headers.get("content-type")?.includes("json")
        ? await r
            .clone()
            .json()
            .catch(() => ({}))
        : {};
    if (p !== "/api/thread" || b.text)
      await report(
        query,
        actor,
        "请求 " + p.split("/").slice(2, 3).join(""),
        [b.kind, b.act, b.id, b.items?.[0]?.id].filter(Boolean).join(" · "),
      );
  }
  if (
    [
      "/api/security",
      "/api/privacy-admin",
      "/api/manage-request",
      "/api/cleanup",
      "/api/opt-out",
      "/api/revoke",
      "/api/seo-report",
    ].includes(p)
  )
    return admin3({
      q: query,
      p,
      db,
      env,
      actor,
      role,
      post,
      r,
      json,
      fail,
      data,
      str,
      sessionId: await session(token),
    });
  if (
    role === "sales" &&
    p.startsWith("/api/files/") &&
    !(await query(
      "SELECT 1 FROM leads l JOIN follow f ON l.id=f.id WHERE f.owner=? AND l.attachment=?",
      actor,
      fileId,
    ).first())
  )
    fail(403, "非本人负责");
  if (role === "sales" && p === "/api/lead" && post) {
    const req = await r.clone().json();
    if (
      req.remove ||
      (req.owner && req.owner !== actor) ||
      !(await query(
        "SELECT 1 FROM follow WHERE id=? AND owner=?",
        req.id,
        actor,
      ).first())
    )
      fail(403, "仅可修改自己的询盘");
  }

  const sales = ["/api/lead", "/api/crm"];
  const content = [
    "/api/upload",
    "/api/ai",
    "/api/save",
    "/api/delete",
    "/api/pdf",
  ];
  if (
    !["/api/state", "/api/logout", "/api/insights"].includes(p) &&
    role !== "admin" &&
    !(role === "support" && ["/api/rooms", "/api/thread"].includes(p)) &&
    !(role === "sales" && (sales.includes(p) || p.startsWith("/api/files/"))) &&
    !(role === "editor" && content.includes(p))
  )
    fail(403, "权限不足");
  if (p === "/api/logout" && post) {
    await query(
      "DELETE FROM team_sessions WHERE id=?",
      await session(token),
    ).run();
    return json({}, 200, cookie("", 0));
  }
  if (p === "/api/state" && !post) {
    const d = await data();
    const [leads, views, total] = await db.batch([
      db
        .prepare(
          "SELECT l.*,f.owner,f.due,f.done FROM leads l LEFT JOIN follow f ON l.id=f.id WHERE (?='admin' OR (?='sales' AND f.owner=?)) ORDER BY created DESC LIMIT 100 OFFSET ?",
        )
        .bind(
          role,
          role,
          actor,
          Math.max(0, parseInt(u.searchParams.get("offset")) || 0),
        ),
      db.prepare("SELECT * FROM views ORDER BY day DESC LIMIT 30"),
      query(
        "SELECT COUNT(*) AS n, SUM(stage='new') AS fresh FROM leads l JOIN follow f ON l.id=f.id WHERE (?='admin' OR (?='sales' AND f.owner=?))",
        role,
        role,
        actor,
      ),
    ]);
    return json({
      ...d,
      settingsVersion: await digest(JSON.stringify(d.options)),
      groups,
      role,
      actor,
      owners: ["管理员", ...ownerNames(env)],
      turnstile: !!env.TURNSTILE_SECRET,
      links: [
        ...links(d.products, d.posts),
        ...publishedPaths(d.options.v3),
        ...sitePages(d.options, true).map(pagePath),
      ],
      menuDefaults: defaultMenu(d.options),
      menuPaths: [
        ...links(
          d.products.filter((x) => x.active),
          d.posts.filter((x) => x.active),
        ),
        ...publishedPaths(d.options.v3),
        ...sitePages(d.options).map(pagePath),
      ],
      leads:
        role === "editor"
          ? []
          : leads.results.map(({ body, ...rest }) => ({
              ...rest,
              ...JSON.parse(body),
            })),
      total: total.results[0],
      views: views.results,
      features: {
        r2: !!env.FILES,
        otp: !!members.find((m) => m.name === actor)?.otp,
        scan: !!env.SCANNER,
        alerts: env.LOGIN_ALERT === "1",
        ack: env.ACK_MAIL === "1",
        ai: !!env.AI,
        crm: !!env.CRM_WEBHOOK,
        mail: !!(env.RESEND_API_KEY && env.MAIL_FROM && env.MAIL_TO),
      },
    });
  }
  if (/^\/api\/files\/private-[a-f0-9-]{36}$/.test(p)) return getFile();
  if (
    [
      "/api/snapshots",
      "/api/export",
      "/api/restore",
      "/api/import-asset",
      "/api/insights",
      "/api/rooms",
      "/api/thread",
      "/api/resend",
      "/api/crm",
      "/api/pdf",
    ].includes(p)
  )
    return extras({
      q: query,
      db,
      env,
      actor,
      role,
      post,
      p,
      r,
      json,
      fail,
      str,
      clean,
      notify,
      waitUntil,
      asset,
      data,
    });
  if (!post) fail(405);
  if (p === "/api/upload")
    return json({
      image: "/media/" + (await asset((await r.formData()).get("file"), false)),
    });
  const x = await r.json();
  if (p === "/api/ai" && env.AI) {
    const res = await env.AI.run(
      env.AI_MODEL || "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
      {
        messages: [
          {
            role: "system",
            content:
              x.mode === "keywords"
                ? "Suggest five concise English B2B search phrases and a page title from the supplied product facts only. Do not invent facts."
                : x.mode === "lead"
                  ? "Based only on the product category, intent and quantity, suggest three short qualification questions in English. Do not infer personal characteristics or promise prices."
                  : x.mode === "translate"
                    ? "Translate faithfully into " +
                      ({
                        de: "German",
                        fr: "French",
                        es: "Spanish",
                        zh: "Simplified Chinese",
                        en: "English",
                      }[x.lang] || "English") +
                      ". Preserve line breaks and markdown. First line is the title. Return only translation."
                    : x.mode === "article"
                      ? "Write an English procurement guide with short Markdown sections for Dinbye based on supplied topic and facts. No invented data or certifications."
                      : "Write only a concise English product description for Dinbye, 40–65 words, grounded strictly in supplied specs. Do not invent claims, numbers or certifications.",
          },
          { role: "user", content: str(x.text, 16500) },
        ],
      },
    );
    if (!res.response) fail(502, "未收到文案，请检查模型");
    return json({ text: res.response });
  }
  if (p === "/api/save") {
    const { kind, items } = x;
    if (
      !["products", "posts", "settings", "options"].includes(kind) ||
      !Array.isArray(items) ||
      !items.length ||
      items.length > 80
    )
      fail();
    const values = items.map((v) => clean(kind, v));
    if (kind === "options") {
      const existing = (await data()).options;
      for (const val of values) {
        if (
          x.settingsVersion &&
          x.settingsVersion !== (await digest(JSON.stringify(existing)))
        )
          fail(409, "其他窗口已更新网站设置，请复制文案后刷新再编辑");
        if (existing.visual) val.visual = structuredClone(existing.visual);
        else delete val.visual;
        if (!x.settingsVersion) {
          val.standalone = existing.standalone || [];
          val.topMenu = existing.topMenu ?? null;
        }
        prunePages(existing, val);
      }
    }
    if (kind === "options" && role === "admin") {
      const old = (await data()).options.v3 || {};
      for (const val of values) {
        if (
          ["ga", "gtm", "ads", "pixel"].some(
            (k) => (val.v3[k] || "") !== (old[k] || ""),
          ) ||
          ["privacy", "cookies"].some((key) =>
            ["en", "de", "fr", "es", "zh"].some(
              (lang) =>
                JSON.stringify(val.v3.pages?.[lang + "/" + key]) !==
                JSON.stringify(old.pages?.[lang + "/" + key]),
            ),
          )
        )
          val.v3.version = new Date().toISOString();
      }
    }
    if (kind === "options" && role !== "admin") {
      const existing = (await data()).options;
      for (const val of values) {
        val.v3 = existing.v3 || {};
        val.privacy = existing.privacy || "";
        val.privacyCn = existing.privacyCn || "";
        for (const lang of ["de", "es", "fr"])
          val[lang + "Privacy"] = existing[lang + "Privacy"] || "";
      }
    }
    if (kind === "options")
      for (const v of values) {
        const blocks = v.visual?.layouts?.["/"] || [];
        if (
          v.modules.some(
            (id) => id.startsWith("b-") && !blocks.some((b) => b.id === id),
          )
        )
          fail(409, "布局已更改，请刷新后保存");
      }
    if (kind === "options" && JSON.stringify(values).length > 450000)
      fail(400, "网站设置过大");
    if (x.insert) {
      const existing = (await data())[kind];
      if (
        !Array.isArray(existing) ||
        values.some((v) => existing.some((o) => o.id === v.id)) ||
        new Set(values.map((v) => v.id)).size !== values.length
      )
        fail(409, "短网址重复，请检查后再提交");
    }
    const entries = values.map((v) => ({
      kind,
      id: v.id || "main",
      body: JSON.stringify(v),
    }));
    await db.batch([
      ...snapshot(query, actor, "保存 " + kind),
      query(
        "INSERT OR REPLACE INTO content SELECT json_extract(value,'$.kind'),json_extract(value,'$.id'),json_extract(value,'$.body') FROM json_each(?)",
        JSON.stringify(entries),
      ),
    ]);
    return json({ ok: true });
  }
  if (p === "/api/delete" && ["products", "posts"].includes(x.kind)) {
    await db.batch([
      ...snapshot(query, actor, "删除 " + x.kind),
      query(
        "INSERT OR REPLACE INTO content VALUES(?,?,?)",
        x.kind,
        str(x.id),
        "null",
      ),
    ]);
    return json();
  }
  if (p === "/api/lead") {
    if (x.remove) {
      if (role !== "admin") fail(403, "仅管理员可删除");
      await removeLead(query, db, env, x.id);
    } else if (["new", "open", "won", "closed"].includes(x.stage)) {
      const prev = await query("SELECT * FROM follow WHERE id=?", x.id).first();
      if (!prev) fail(404);
      const owner = str(x.owner || prev.owner),
        due = str(x.due || prev.due);
      if (
        role === "admin" &&
        !["管理员", ...ownerNames(env), prev.owner].includes(owner)
      )
        fail();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(due)) fail();
      await db.batch([
        query(
          "UPDATE leads SET stage=?,notes=? WHERE id=?",
          x.stage,
          str(x.notes, 4000),
          x.id,
        ),
        query(
          "UPDATE follow SET owner=?,due=?,done=? WHERE id=?",
          owner,
          due,
          Number(["won", "closed"].includes(x.stage) || x.done === true),
          x.id,
        ),
      ]);
    } else fail();
    return json();
  }
  fail(404);
}
