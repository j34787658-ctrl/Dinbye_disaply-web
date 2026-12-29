import { identity, cleanIdentity, logoURL, brandStyle, rename } from "../src/identity.js";
import {
  quoteKind,
  filename,
  extension,
  recipients,
  sendRFQ,
} from "../src/rfq.js";
import {
  access,
  alert6,
  enabled,
  scan,
  police,
  trackLogin,
  securitySchema,
  outcome,
} from "../src/guard.js";
import { groupMap, checkRemoval } from "../src/categories.js";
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

import {
  schema61,
  configured,
  sendRetry,
  launchData,
} from "../src/delivery.js";
import { workspace, mediaId, visible62 } from "../src/workbench.js";
import { schema62, salesEnv, tick62, desk62 } from "../src/dispatch.js";
import { entry, previewPaths } from "../src/entry.js";
import { schema63, monitorApi, signal63, policy63 } from "../src/monitor.js";
const schema = [
  ...schema63,
  ...schema62,
  ...extraSchema,
  ...schema3,
  ...securitySchema,
  "CREATE TABLE IF NOT EXISTS content(kind TEXT, id TEXT, body TEXT NOT NULL, PRIMARY KEY(kind,id))",
  "CREATE TABLE IF NOT EXISTS leads(id TEXT PRIMARY KEY, created TEXT, body TEXT, stage TEXT, notes TEXT, attachment TEXT, notify TEXT)",
  "CREATE TABLE IF NOT EXISTS assets(id TEXT PRIMARY KEY, mime TEXT, data BLOB, remote INTEGER)",
  "CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, expires INTEGER)",
  "CREATE TABLE IF NOT EXISTS limits(id TEXT PRIMARY KEY, n INTEGER, expires INTEGER)",
  "CREATE TABLE IF NOT EXISTS views(day TEXT PRIMARY KEY, n INTEGER)",
];
const base = {
  "Cache-Control": "private, no-store",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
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
const emailOK = (x) =>
  /^[^\s@,;<>\x00-\x1f]+@[^\s@,;<>\x00-\x1f]+\.[^\s@,;<>\x00-\x1f]+$/.test(x);
const picture = (x) => {
  if (!/^\/(img\/[\w.-]+\.(webp|jpg|png)|media\/[a-f0-9-]{36})$/.test(x))
    fail(400, "图片路径无效，请上传图片");
  return x;
};
function clean(kind, x, allowed = groups) {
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
      (v.extraEmails && !recipients(v.extraEmails).length) ||
      (v.whatsapp && !/^\d{7,15}$/.test(v.whatsapp)) ||
      (v.phone && !/^[\d+ ()-]{5,32}$/.test(v.phone))
    )
      fail(400, "请检查标题、封面和联系方式");

    picture(v.hero);
    if (v.logo) picture(v.logo);
    if (x.identity) v.identity=cleanIdentity(x.identity,fail);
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
    for (const key of [
      "benefits",
      "installation",
      "packaging",
      "service",
      "cnBenefits",
      "cnInstallation",
      "cnPackaging",
      "cnService",
    ])
      v[key] = str(x[key], 2000);
  }
  if (kind === "products") {
    if (typeof x.group !== "string" || !Object.hasOwn(allowed, x.group))
      fail(400, "分类代码无效");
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
    v.author = str(x.author, 90);
    v.topic = str(x.topic, 90);
    v.relatedIds = str(x.relatedIds, 480);
    if (v.relatedIds && !/^[a-z0-9, -]+$/.test(v.relatedIds))
      fail(400, "关联产品请填写英文短网址代码，逗号分隔");
    if (
      x.publishAt &&
      !/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d{3})?)?Z$/.test(x.publishAt)
    )
      fail(400, "定时发布时间格式错误");
    if (x.publishAt && !Number.isFinite(Date.parse(x.publishAt))) fail();
    v.publishAt = x.publishAt ? new Date(x.publishAt).toISOString() : "";
    v.updated = str(x.updated, 10);
    if (
      v.updated &&
      (!/^\d{4}-\d\d-\d\d$/.test(v.updated) ||
        !Number.isFinite(Date.parse(v.updated)))
    )
      fail(400, "请核对更新日期");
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
    if (row.kind === "settings" && v && !Object.hasOwn(v, "extraEmails")) {
      v.email = settings.email;
      v.phone = settings.phone;
      v.extraEmails = settings.extraEmails;
    }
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
    return (
      (
        await db
          .prepare("SELECT value FROM monitor63 WHERE key='maintenance'")
          .first()
      )?.value === "on"
    );
  } catch (err) {
    if (!String(err).includes("no such table")) throw err;
    await db.batch([
      ...[...schema, ...schema61].map((sql) => db.prepare(sql)),
      db.prepare(
        "INSERT OR IGNORE INTO follow SELECT id,'管理员',substr(created,1,10),stage IN ('won','closed') FROM leads",
      ),
      db.prepare("INSERT OR IGNORE INTO v2installed VALUES(2)"),
      db.prepare("INSERT OR IGNORE INTO v3installed VALUES(3)"),
      db.prepare("INSERT OR IGNORE INTO v6installed VALUES(6)"),
      db.prepare("INSERT OR IGNORE INTO installed61 VALUES(61)"),
    ]);
  }
}
const day = () => new Date().toISOString().slice(0, 10);
const privateHTML = (html) =>
  new Response(
    html.replace(/(src|href)="(\/[^"]+\.(?:js|css))"/g, '$1="$2?v=630"'),
    {
      headers: {
        ...base,
        "X-Robots-Tag": "noindex, nofollow",
        "Referrer-Policy": "no-referrer",
        "Content-Type": "text/html; charset=UTF-8",
      },
    },
  );
const adminPage = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>百壹独立站 · Dinbye</title><link rel="icon" href="/mark.svg"><link rel="stylesheet" href="/site.css?v=642-footer2"><link rel="stylesheet" href="/manage.css"><link rel="stylesheet" href="/v2.css"><script defer src="/crm.js"></script><script defer src="/pro.js"></script><link rel="stylesheet" href="/v3.css"><script defer src="/studio.js"></script><link rel="stylesheet" href="/modules.css"><script defer src="/categories.js"></script><script defer src="/structure.js"></script><script defer src="/optimize.js"></script><script defer src="/watch.js"></script><link rel="stylesheet" href="/shield.css"><script defer src="/shield.js"></script><script defer src="/launch.js"></script><script defer src="/desk.js"></script><link rel="stylesheet" href="/desk.css"><link rel="stylesheet" href="/monitor.css"><script defer src="/monitor.js"></script><script defer src="/manage.js?v=642-footer2"></script></head><body><main id="panel">${brand} 正在载入…</main><dialog id="editor"></dialog><div id="notice" role="status" hidden></div></body></html>`;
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
async function notify(env, db, record, initial = false) {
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
      { ...record, files: undefined, blockedCount: undefined },
    );
  const q = (sql, ...args) => db.prepare(sql).bind(...args);
  if (initial && configured(env)) {
    if (state.length)
      await q(
        "UPDATE leads SET notify=? WHERE id=?",
        state.join(" / ") + " / 邮件 待发送",
        record.id,
      ).run();
    return sendRetry(env, q, record.id);
  }
  if (!initial && configured(env)) {
    const busy = await q(
      "SELECT state FROM mail61 WHERE id=?",
      record.id,
    ).first();
    if (busy && ["pending", "sending"].includes(busy.state)) return;
  }
  if (configured(env)) {
    const item = await q(
      "SELECT created,body,attachment FROM leads WHERE id=?",
      record.id,
    ).first();
    if (!item) return;
    try {
      const { status, detail } = await sendRFQ(
        env,
        q,
        record.id,
        item,
        record,
        fetch,
        "dinbye-manual/" + uid(),
      );
      state.push(
        status >= 200 && status < 300
          ? "邮件 已接受" + (detail || "")
          : "邮件 失败 " + status,
      );
    } catch {
      state.push("邮件 失败");
    }
  }
  await db
    .prepare("UPDATE leads SET notify=? WHERE id=?")
    .bind(state.join(" / ") || "未配置通知", record.id)
    .run();
  if (!initial && state.some((x) => x.startsWith("邮件 已接受")))
    await q("UPDATE mail61 SET state='accepted' WHERE id=?", record.id).run();
}
export async function onRequest(ctx) {
  const state = {
    env: ctx.env,
    request: ctx.request,
    waitUntil: (x) => ctx.waitUntil(x),
  };
  const result = await respond(state);
  await outcome(state, result);
  return result;
}
async function respond(ctx) {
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
async function handle(ctx) {
  const { request: r, waitUntil } = ctx;
  let env=ctx.env;
  const u = new URL(r.url),
    p = u.pathname.replace(/\/$/, "") || "/",
    db = env.DB,
    post = r.method === "POST";
  if (!post && !["GET", "HEAD"].includes(r.method)) fail(405);
  if (post && r.headers.get("Origin") !== u.origin)
    fail(403, "来源不匹配", "Please submit from this site.");
  if (/^\/(?:zh\/)?admin(?:-preview)?(?:\/|$)/i.test(p) || p === "/api/login")
    return out("Not found", 404, "text/plain");
  const subject = await access(env, r, p, u, fail);
  const paused = db && (await setup(db));
  const query = (sql, ...args) => db.prepare(sql).bind(...args);
  let cache;
  const data = async () => cache ||= merge(db ? (await db.prepare("SELECT * FROM content").all()).results : []);
  // Read only public settings for login, transactional mail, maintenance and robots.
  const shell = p === entry || p === entry+"/edit";
  const needSite = shell || paused || p==="/robots.txt" || p==="/favicon.ico" || (post && ["/api/quote","/api/choice","/api/rights","/api/dispatch","/api/ai","/api/guard"].includes(p));
  const publicSettings = db && needSite ? JSON.parse((await query("SELECT body FROM content WHERE kind='settings' AND id='main'").first())?.body || "{}") : {};
  const b8=identity(publicSettings);
  if(needSite) env={...env,siteBrand:b8};
  function decorate(html) {
    const meta=`<meta name="brand-name" content="${esc(b8.name)}"><meta name="brand-logo" content="${esc(logoURL(publicSettings,b8))}">${brandStyle(b8)}`;
    return html.replace(brand,()=>`<img class="dbLogo" src="${esc(logoURL(publicSettings,b8))}" alt="${esc(b8.name)}">`)
      .replaceAll("Dinbye",b8.name).replace('href="/mark.svg"',()=>`href="${esc(b8.icon||"/mark.svg?v=801")}"`)
      .replace("</head>",()=>meta+"</head>").replace("/canvas.js?v=studio7a","/canvas.js?v=801").replace("/manage.js?v=642-footer2","/manage.js?v=801");
  }
  if (p === entry + "/edit") return privateHTML(decorate(designShell));
  if (p === entry)
    return privateHTML(
      env.LOGIN_TURNSTILE === "1"
        ? decorate(adminPage).replace(
            "</head>",
            '<meta name="dinbye-check" content="' +
              esc(env.TURNSTILE_SITE_KEY || "") +
              '"></head>',
          )
        : decorate(adminPage),
    );
  let origin = b8.domain ? "https://"+b8.domain : publicOrigin(env, u);
  if (p === "/favicon.ico" && !post)
    return Response.redirect(new URL(b8.icon || "/mark.svg?v=801",u.origin),302);
  if (p === "/robots.txt")
    return out(robotRules(origin, env.GPTBOT), 200, "text/plain");
  if (paused && p !== entry + "/login") {
    if (
      [
        "/api/visit",
        "/api/chat",
        "/api/quote",
        "/api/catalog",
        "/api/choice",
      ].includes(p)
    )
      return json(
        { error: "网站维护中", en: "Maintenance in progress." },
        503,
        { "Retry-After": "600" },
      );
    if (!p.startsWith("/api/"))
      return new Response(
        rename('<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Dinbye · Maintenance</title><main style="max-width:640px;margin:18vh auto;padding:32px;font:18px/1.55 system-ui"><b style="color:#db4512">Dinbye</b><h1>We’ll be back soon.</h1><p>Our website is undergoing maintenance. Please try again later.</p><p lang="zh">网站维护中，请稍后再试。</p></main></html>',b8),
        {
          status: 503,
          headers: {
            ...base,
            "Retry-After": "600",
            "Content-Type": "text/html; charset=UTF-8",
          },
        },
      );
  }
  const fileId = p.split("/").at(-1);
  async function review(x) {
    if (!env.SCANNER) fail(409, "请先配置扫描服务");
    const bytes = x.remote
      ? await (await env.FILES?.get(x.id))?.arrayBuffer()
      : typeof x.data === "string"
        ? Uint8Array.from(atob(x.data), (c) => c.charCodeAt(0))
        : new Uint8Array(x.data);
    if (!bytes) fail(404);
    const status = await scan(env, x.mime, bytes);
    await query(
      "INSERT OR REPLACE INTO file6 VALUES(?,?,?,?)",
      x.id,
      bytes.byteLength,
      status,
      new Date().toISOString(),
    ).run();
    return status;
  }
  async function getFile() {
    const x = await query("SELECT * FROM assets WHERE id=?", fileId).first();
    if (!x) fail(404);
    if (fileId.startsWith("private-")) {
      const row = await query(
        "SELECT status FROM file6 WHERE id=?",
        fileId,
      ).first();
      if (["pending", "blocked"].includes(row?.status))
        fail(423, "附件已隔离，请在安全设置查看扫描结果");
      if (row?.status !== "clean" && env.SCANNER) {
        const check = await review(x);
        if (check !== "clean") fail(423, "附件未通过扫描，已隔离");
      }
    }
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
    let downloadName = "";
    if (priv) {
      const row = await query(
        "SELECT json_extract(j.value,'$.name') name FROM leads AS l, json_each(l.body,'$.files') AS j WHERE json_extract(j.value,'$.id')=? LIMIT 1",
        fileId,
      ).first();
      if (row?.name) downloadName = filename(row.name);
    }
    return new Response(body, {
      headers: {
        ...base,
        "Content-Type": x.mime,
        ...(priv
          ? {
              "Content-Disposition":
                'attachment; filename="DINBYDIS-' +
                fileId.slice(8) +
                "." +
                extension(x.mime) +
                '"' +
                (downloadName
                  ? "; filename*=UTF-8''" +
                    encodeURIComponent(downloadName).replace(
                      /['()*]/g,
                      (c) => "%" + c.charCodeAt(0).toString(16),
                    )
                  : ""),
            }
          : mediaId.test(fileId)
            ? {
                "Cache-Control": "private, no-store",
                ...(x.mime === "application/pdf"
                  ? {
                      "Content-Disposition":
                        "attachment; filename=DINBYDIS-certificate.pdf",
                    }
                  : {}),
              }
            : { "Cache-Control": "public,max-age=604800,immutable" }),
      },
    });
  }
  if (/^\/media\/[a-f0-9-]{36}$/.test(p) && db) {
    if (
      mediaId.test(fileId) &&
      !(await data()).options.work62?.gallery?.some(
        (x) => x.id === fileId && visible62(x),
      )
    )
      fail(404);
    return getFile();
  }
  if (p === "/api/retry-tick" && post && db)
    return tick62({ q: query, env, r, u, digest, secretMatch, fail, json });
  if (!p.startsWith("/api/") && p !== entry + "/login") {
    if (post) fail(405);
    const preview = previewPaths.includes(p);
    if (preview) u.pathname = p === previewPaths[1] ? "/zh/" : "/";
    const d = await data(),
      prod = d.products.filter((x) => x.active),
      blog = d.posts.filter(
        (x) =>
          x.active && (!x.publishAt || Date.parse(x.publishAt) <= Date.now()),
      );
    if(d.settings.identity?.domain) origin="https://"+identity(d.settings).domain;
    const options = {
      ...d.options,
      hideAttachment: !db || !(await enabled(env, query)),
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
            ...links(prod, blog, groupMap(options, prod)),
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
    const d = await data(), catalogBrand=identity(d.settings);
    return json({
      groups: groupMap(d.options, d.products),
      identity: {
        name:catalogBrand.name, short:catalogBrand.short, pdf:catalogBrand.pdf,
        pdfLine:catalogBrand.pdfLine, tagline:catalogBrand.tagline,
        accent:catalogBrand.accent, domain:catalogBrand.domain||new URL(origin).hostname,
        logo:logoURL(d.settings,catalogBrand)
      },
      products: d.products.filter((x) => x.active).map(item=>({...item,
        name:rename(item.name,catalogBrand),text:rename(item.text,catalogBrand)})),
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
  const max = env.FILES ? 5000000 : 800000,
    rfqMax = env.FILES ? 5000000 : 2000000;
  if (
    +(r.headers.get("content-length") || 0) >
    (p === "/api/restore"
      ? 8000000
      : (p === "/api/quote" ? rfqMax : max) + 100000)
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
        query(
          "DELETE FROM team_sessions WHERE expires<? OR id IN (SELECT id FROM guard6 WHERE seen<=?)",
          now(),
          now() - 1800000,
        ),
        query(
          "DELETE FROM guard6 WHERE id NOT IN (SELECT id FROM team_sessions)",
        ),
        query(
          "DELETE FROM devices WHERE id NOT IN (SELECT id FROM team_sessions)",
        ),
      ]),
    );
    if (result.n > n)
      fail(
        429,
        "操作过于频繁，请稍后再试",
        "Too many requests. Please try later.",
      );
  }
  let disposition = "";
  async function asset(file, priv, pdf = false, fixed = "") {
    if (priv && !fixed && !(await enabled(env, query)))
      fail(
        409,
        "已暂停附件，请移除文件再提交",
        "Attachments are paused. Please remove the file and try again.",
      );
    if (!file?.size || file.size > max)
      fail(413, "文件为空或过大", "Empty file or file too large.");
    const buf = await file.arrayBuffer(),
      mime = priv
        ? quoteKind(file.name, buf, fixed ? file.type : "")
        : fileKind(buf);
    if (
      !mime ||
      (!priv && !pdf && !fixed && mime === "application/pdf") ||
      (pdf && mime !== "application/pdf")
    )
      fail(
        400,
        "文件格式无效或内容与扩展名不匹配",
        "Unsupported file or file extension does not match content.",
      );
    const result = env.SCANNER ? await scan(env, mime, buf) : "basic";
    if (priv) {
      const flags = ["", "clean", "basic", "pending", "blocked"];
      if (flags.indexOf(result) > flags.indexOf(disposition))
        disposition = result;
    }
    if (result !== "clean" && result !== "basic") {
      waitUntil(alert6(query, env, "附件扫描异常", result));
      if (!priv || fixed)
        fail(400, "文件未通过扫描", "File could not be cleared.");
      if (result === "blocked") {
        await report(query, "系统", "拦截文件", "已丢弃");
        return "";
      }
    }
    const id = fixed || (priv ? "private-" : "") + uid(),
      remote = !!env.FILES;
    if (remote) await env.FILES.put(id, buf);
    try {
      await db.batch([
        query(
          "INSERT INTO assets VALUES(?,?,?,?)",
          id,
          mime,
          remote ? null : encodeAsset(buf),
          Number(remote),
        ),
        query(
          "INSERT OR REPLACE INTO file6 VALUES(?,?,?,?)",
          id,
          file.size,
          result,
          new Date().toISOString(),
        ),
      ]);
    } catch (err) {
      if (remote) await env.FILES.delete(id);
      throw err;
    }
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
      files = form
        .getAll("file")
        .filter((f) => !(typeof f !== "string" && !f.name && !f.size));
    if (
      files.length > 5 ||
      files.some((f) => !f.size || f.size > max) ||
      files.reduce((t, f) => t + f.size, 0) > rfqMax
    )
      fail(
        413,
        "最多 5 个文件，请检查单件和总大小",
        "Check file count (up to five), individual size and total size.",
      );
    if (files.some((f) => !filename(f.name)))
      fail(400, "不支持该附件格式", "Unsupported attachment format.");
    const nonce = String(form.get("requestId") || "");
    if (nonce && !/^[0-9a-f-]{36}$/i.test(nonce)) fail();
    const ticket = nonce
      ? await digest(
          JSON.stringify([
            nonce,
            values.email,
            values.message,
            values.product,
            values.quantity,
            values.size,
            values.intent,
            await Promise.all(
              files.map(async (f) => [
                filename(f.name),
                f.size,
                Array.from(
                  new Uint8Array(
                    await crypto.subtle.digest(
                      "SHA-256",
                      await f.arrayBuffer(),
                    ),
                  ),
                ),
              ]),
            ),
          ]),
        )
      : "";
    if (ticket) {
      await query("DELETE FROM submitted61 WHERE until<?", now()).run();
      const yes = await query(
        "INSERT OR IGNORE INTO submitted61 VALUES(?,?,?,'working') RETURNING id",
        ticket,
        id,
        now() + 120000,
      ).first();
      if (!yes) {
        const prior = await query(
          "SELECT id,outcome FROM submitted61 WHERE ticket=?",
          ticket,
        ).first();
        if (prior && prior.outcome !== "working")
          return json({ id: prior.id, disposition: prior.outcome }, 201);
        fail(
          409,
          "上一笔仍在处理，请稍后核对",
          "Your request is still processing. Please retry shortly.",
        );
      }
    }
    const sale = await salesEnv(query, env);
    let attachment;
    const saved = [];
    try {
      for (const f of files) {
        const fid = await asset(f, true);
        if (fid) saved.push({ id: fid, name: filename(f.name), size: f.size });
      }
      if (saved.length) values.files = saved;
      if (files.length > saved.length)
        values.blockedCount = files.length - saved.length;
      attachment = saved[0]?.id || "";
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
        ...(configured(sale)
          ? [
              query(
                "INSERT INTO mail61 SELECT id,0,?,'pending',owner,due FROM follow WHERE id=?",
                now(),
                id,
              ),
            ]
          : []),
        ...(ticket
          ? [
              query(
                "UPDATE submitted61 SET outcome=?,until=? WHERE ticket=? AND id=?",
                disposition,
                now() + 86400000,
                ticket,
                id,
              ),
            ]
          : []),
      ]);
    } catch (err) {
      for (const { id: key } of saved) {
        if (env.FILES) await env.FILES.delete(key);
        await db.batch([
          query("DELETE FROM file6 WHERE id=?", key),
          query("DELETE FROM assets WHERE id=?", key),
        ]);
      }
      if (ticket)
        await query(
          "DELETE FROM submitted61 WHERE ticket=? AND id=? AND outcome='working'",
          ticket,
          id,
        ).run();
      throw err;
    }
    const assignment = await query(
      "SELECT owner,due FROM follow WHERE id=?",
      id,
    ).first();
    waitUntil(
      notify(
        sale,
        db,
        {
          id,
          created,
          ...values,
          ...assignment,
          attachment: !!attachment,
        },
        true,
      ),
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
    return json({ id, disposition }, 201);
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
    digest(
      JSON.stringify([
        entry,
        value,
        members,
        subject || "",
        env.REQUIRE_OTP || "",
      ]),
    );
  const cookie = (value, seconds) => ({
    "Set-Cookie": `dinbye=${value}; Path=/api/; HttpOnly; SameSite=Strict; Max-Age=${seconds}${u.protocol === "https:" ? "; Secure" : ""}`,
  });
  if (p === entry + "/login" && post) {
    await limit("login", 10, 600000);
    const b = await r.json();
    if (
      env.REQUIRE_OTP &&
      !["admin", "all", "optional"].includes(env.REQUIRE_OTP)
    )
      fail(503, "请检查 REQUIRE_OTP 设置");
    if (env.LOGIN_TURNSTILE === "1") {
      if (!env.TURNSTILE_SITE_KEY || !env.TURNSTILE_SECRET)
        fail(503, "请配齐后台人机验证");
      await verify(env, r, b.proof, fail, "admin_login");
    }
    async function warn() {
      const n = await query(
        "SELECT count(*) n FROM audit WHERE event IN ('登录失败','动态验证失败') AND at>=?",
        new Date(now() - 600000).toISOString(),
      ).first();
      if (n.n >= 5)
        await alert6(query, env, "登录异常", "10 分钟内累计至少 5 次失败", r);
    }
    let member;
    for (const entry of members)
      if (await secretMatch(str(b.password, 512), entry.password))
        member = entry;
    if (!member) {
      await report(query, "访客", "登录失败", region);
      waitUntil(warn());
      fail(401, "登录凭据无效");
    }
    try {
      if (
        !member.otp &&
        (env.REQUIRE_OTP === "all" ||
          (env.REQUIRE_OTP === "admin" && member.role === "admin"))
      )
        fail(403, "需配置本账号动态验证码密钥");
      await verifyOtp(member.otp, b.otp, member.name, query, fail);
    } catch (err) {
      await report(query, member.name, "动态验证失败", region);
      waitUntil(warn());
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
    await query("INSERT INTO guard6 VALUES(?,?,0)", sid, now()).run();
    waitUntil(policy63(query, env, members, r));
    await trackLogin(
      query,
      env,
      device,
      region,
      member.name,
      digest,
      waitUntil,
      r,
    );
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
        signal63(
          query,
          env,
          "登录成功",
          member.name + " · " + region,
          "info",
          r,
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
  const sid = await session(token);
  ctx.request63 = r;
  const gate = await police({
    q: query,
    env,
    r,
    p,
    actor,
    role,
    sid,
    fail,
    json,
    post,
    member: members.find((m) => m.name === actor),
    limit,
    secretMatch,
    db,
    waitUntil,
    ctx,
  });
  if (gate) return gate;
  if (p === "/api/monitor") {
    if (role !== "admin") fail(403);
    return monitorApi({ q: query, env, r, actor, post, fail, json, limit, db });
  }
  if (
    p === "/api/workspace" ||
    p === "/api/dispatch" ||
    p.startsWith("/api/showfile/")
  ) {
    if (role !== "admin") fail(403);
    if (p === "/api/workspace")
      return workspace({
        r,
        db,
        q: query,
        actor,
        fail,
        json,
        digest,
        data,
        clean,
        str,
        asset,
        post,
        uid,
      });
    if (p === "/api/dispatch")
      return desk62({
        q: query,
        env,
        u,
        r,
        post,
        actor,
        limit,
        json,
        fail,
        digest,
        secretMatch,
      });
    if (post || !mediaId.test(fileId)) fail(404);
    return getFile();
  }
  if (p === "/api/launch" && !post) {
    if (role !== "admin") fail(403);
    return json(await launchData(query, await salesEnv(query, env), u));
  }
  if (p === "/api/resend" && post && role === "admin") {
    const input = await r.clone().json();
    const pending = await query(
      "SELECT state FROM mail61 WHERE id=?",
      input.id,
    ).first();
    if (pending && ["sending", "pending"].includes(pending.state)) {
      const sale = await salesEnv(query, env);
      if (!configured(sale)) fail(409, "请先恢复邮件配置");
      const result = await sendRetry(sale, query, input.id);
      if (!result) fail(409, "邮件已排队，稍后再试");
      return json({ result });
    }
  }
  if (p === "/api/rescan" && post) {
    const { id } = await r.json();
    const a = await query("SELECT * FROM assets WHERE id=?", id).first();
    if (!a || !a.id.startsWith("private-")) fail(404);
    return json({ status: await review(a) });
  }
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
      "SELECT 1 FROM leads l JOIN follow f ON l.id=f.id WHERE f.owner=? AND (l.attachment=? OR EXISTS (SELECT 1 FROM json_each(l.body,'$.files') f64 WHERE json_extract(f64.value,'$.id')=?))",
      actor,
      fileId,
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
    await db.batch(
      ["guard6", "devices", "team_sessions"].map((t) =>
        query("DELETE FROM " + t + " WHERE id=?", sid),
      ),
    );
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
      options:
        role === "admin" ? d.options : { ...d.options, work62: undefined },
      settingsVersion: await digest(JSON.stringify(d.options)),
      ...(role==="admin" ? {brandVersion:await digest(JSON.stringify([d.settings,d.options])),brandValues:identity(d.settings),siteHost:new URL(publicOrigin(env,u)).hostname} : {}),
      groups: groupMap(d.options),
      role,
      actor,
      owners: ["管理员", ...ownerNames(env)],
      turnstile: !!(env.TURNSTILE_SECRET && env.TURNSTILE_SITE_KEY),
      links: [
        ...links(d.products, d.posts, groupMap(d.options)),
        ...publishedPaths(d.options.v3),
        ...sitePages(d.options, true).map(pagePath),
      ],
      menuDefaults: defaultMenu(d.options),
      menuPaths: [
        ...links(
          d.products.filter((x) => x.active),
          d.posts.filter((x) => x.active),
          groupMap(d.options),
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
        stepUp: true,
        uploadEnabled: await enabled(env, query),
        sendFiles: env.RFQ_FILES !== "links",
        scan: !!env.SCANNER,
        alerts: env.LOGIN_ALERT === "1",
        ack: env.ACK_MAIL === "1",
        ai: !!env.AI,
        crm: !!env.CRM_WEBHOOK,
        mail: configured(await salesEnv(query, env)),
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
      notify: async (e, ...args) => notify(await salesEnv(query, e), ...args),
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
                      ? "Write an English procurement guide with short Markdown sections for " + b8.name + " based on supplied topic and facts. No invented data or certifications."
                      : "Write only a concise English product description for " + b8.name + ", 40–65 words, grounded strictly in supplied specs. Do not invent claims, numbers or certifications.",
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
    if (kind==="settings" && x.brandPublish===true) {
      if(role!=="admin") fail(403,"仅管理员可以发布品牌资料");
      const d=await data();
      if(items.length!==1 || x.version!==await digest(JSON.stringify([d.settings,d.options])))
        fail(409,"设置已在其他窗口更新。请刷新后再保存。");
      const raw=items[0], cfg=cleanIdentity(raw, fail);
      const site=clean("settings",{...d.settings,identity:cfg,logo:raw.logo,
        email:raw.email,extraEmails:raw.extraEmails,phone:raw.phone,whatsapp:raw.whatsapp});
      if(site.logo?.startsWith("/media/")||cfg.icon.startsWith("/media/")){
        for(const src of [site.logo,cfg.icon]) if(src?.startsWith("/media/")){
          const image=await query("SELECT mime FROM assets WHERE id=?",src.slice(7)).first();
          if(!image || !/^image\/(png|jpeg|webp)$/.test(image.mime)) fail(400,"找不到已上传的品牌图片");
        }
      }
      const o=d.options;
      if(cfg.domain!==d.settings.identity?.domain && cfg.domain && (cfg.domain.endsWith(".invalid") || cfg.domain.endsWith(".local")))fail(400,"请填写公网域名");
      o.accent=cfg.accent;
      o.showcase={...o.showcase,operator:str(raw.operator,650),office:str(raw.office,650),city:str(raw.city,650)};
      const put=(kind,v)=>query("INSERT OR REPLACE INTO content VALUES(?,?,?)",kind,"main",JSON.stringify(v));
      await db.batch([...snapshot(query,actor,"发布品牌资料"),put("settings",site),put("options",o)]);
      return json({ok:true});
    }
    const context = ["products", "options","settings"].includes(kind)
      ? await data()
      : null;
    if (kind === "products" && x.baseProducts) {
      for (const item of items) {
        const prev = context.products.find((p) => p.id === item.id);
        if (
          !prev ||
          JSON.stringify(prev) !== JSON.stringify(x.baseProducts[item.id])
        )
          fail(409, "产品已由其他窗口修改，请先保留资料再刷新");
      }
    }
    const allowed = context ? groupMap(context.options) : groups;
    const values = items.map((v) => clean(kind, v, allowed));
    if(kind==="settings") for(const v of values){
      if(context.settings.identity) v.identity=context.settings.identity;
      else delete v.identity;
    }
    if (kind === "options") {
      const existing = context.options;
      for (const val of values) {
        if (existing.work62) val.work62 = existing.work62;
        else delete val.work62;
      }
      for (const val of values)
        if (!val.showcase || role !== "admin")
          val.showcase = existing.showcase || {};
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
        if (!x.settingsVersion || !val.categories)
          val.categories = existing.categories || [];
        checkRemoval(existing, val, context.products, fail);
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
