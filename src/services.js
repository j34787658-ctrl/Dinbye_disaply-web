import { privateId, filename } from "./rfq.js";
import { groupMap, cleanCategories } from "./categories.js";
import { cleanStructure } from "./navigation.js";
import { cleanVisual } from "./visual.js";
import { cleanV, sha } from "./operations.js";
// Additional tables are independent of V1 data. No ALTER or DROP on upgrade.
export const extraSchema = [
  "CREATE TABLE IF NOT EXISTS team_sessions(id TEXT PRIMARY KEY, role TEXT, actor TEXT, expires INTEGER)",
  "CREATE TABLE IF NOT EXISTS messages(id INTEGER PRIMARY KEY AUTOINCREMENT, room TEXT, sent TEXT, speaker TEXT, text TEXT)",
  "CREATE INDEX IF NOT EXISTS by_room ON messages(room,id)",
  "CREATE TABLE IF NOT EXISTS follow(id TEXT PRIMARY KEY, owner TEXT, due TEXT, done INTEGER)",
  "CREATE TABLE IF NOT EXISTS traffic(day TEXT, dimension TEXT, label TEXT, n INTEGER, PRIMARY KEY(day,dimension,label))",
  "CREATE TABLE IF NOT EXISTS snapshots(id TEXT PRIMARY KEY, created TEXT, actor TEXT, label TEXT, body TEXT)",
  "CREATE TABLE IF NOT EXISTS v2installed(version INTEGER PRIMARY KEY)",
];
const day = (n) =>
  new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
export function staff(env) {
  const users = [
    {
      name: "管理员",
      role: "admin",
      password: env.ADMIN_PASSWORD,
      otp: env.ADMIN_TOTP_SECRET,
    },
  ];
  for (const [k, r, n] of [
    ["SALES_PASSWORD", "sales", "业务员"],
    ["EDITOR_PASSWORD", "editor", "运营"],
    ["SUPPORT_PASSWORD", "support", "客服"],
  ])
    if (env[k])
      users.push({
        name: n,
        role: r,
        password: env[k],
        otp: env[k.replace("PASSWORD", "TOTP_SECRET")],
      });
  if (env.STAFF_JSON) {
    const a = JSON.parse(env.STAFF_JSON);
    for (const v of a)
      if (
        v &&
        ["sales", "editor", "support"].includes(v.role) &&
        typeof v.name === "string" &&
        v.name.trim() &&
        v.name.length <= 40
      )
        users.push(v);
  }
  return users.filter(
    (x, i) =>
      typeof x.password === "string" &&
      x.password.length >= 16 &&
      !users
        .slice(0, i)
        .some((o) => o.password === x.password || o.name === x.name),
  );
}
export const ownerNames = (env) =>
  staff(env)
    .filter((x) => x.role === "sales")
    .map((x) => x.name);
export function flowSQL(q, id, env) {
  const names = ownerNames(env),
    defaultNames = names.length ? names : ["管理员"];
  return q(
    "INSERT OR IGNORE INTO follow VALUES(?,json_extract(?, '$[' || CAST((SELECT count(*) FROM follow) % ? AS INTEGER) || ']'),?,0)",
    id,
    JSON.stringify(defaultNames),
    defaultNames.length,
    day(1),
  );
}
export function track(r, u, q, db) {
  let source = u.searchParams.get("utm_source")?.slice(0, 60);
  if (!source) {
    try {
      let ref = new URL(r.headers.get("Referer"));
      source = ref.host === u.host ? "内部导航" : ref.hostname;
    } catch {
      source = "直接访问";
    }
  }
  const rows = [
    ["country", r.cf?.country || r.headers.get("CF-IPCountry") || "未知"],
    ["source", source],
    ["path", u.pathname.slice(0, 140)],
  ];
  const m = u.pathname.match(/\/product\/([a-z0-9-]+)$/);
  if (m) rows.push(["product", m[1]]);
  return db.batch(
    rows.map(([k, v]) =>
      q(
        "INSERT INTO traffic VALUES(?,?,?,1) ON CONFLICT(day,dimension,label) DO UPDATE SET n=n+1",
        day(0),
        k,
        v,
      ),
    ),
  );
}
export async function verify(env, r, token, fail, action) {
  if (!env.TURNSTILE_SECRET && !env.TURNSTILE_SITE_KEY) return;
  if (!env.TURNSTILE_SECRET || !env.TURNSTILE_SITE_KEY)
    fail(503, "请检查验证配置", "Verification unavailable.");
  if (!token || typeof token !== "string" || token.length > 2048)
    fail(400, "请完成人机验证", "Please complete verification.");
  const v = await (
    await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET,
        response: token,
      }),
      signal: AbortSignal.timeout(8000),
    })
  ).json();
  if (
    !v.success ||
    (action && v.action !== action) ||
    (!action && v.action === "admin_login") ||
    v.hostname !== new URL(r.url).hostname
  )
    fail(400, "人机验证失败，请重试", "Verification failed. Please retry.");
}
export function validateItems(items, prod, fail) {
  if (!Array.isArray(items) || items.length > 30) fail();
  return items.map((line) => {
    const p = prod.find((x) => x.active && x.id === line.id);
    if (
      !p ||
      !Number.isInteger(line.qty) ||
      line.qty < 1 ||
      line.qty > 999999 ||
      typeof line.size !== "string" ||
      !p.sizes.split(/,\s*/).includes(line.size)
    )
      fail(
        400,
        "请核对产品、尺寸及数量",
        "Please review the models, sizes and quantities in your list.",
      );
    return { id: p.id, product: p.name, size: line.size, qty: line.qty };
  });
}
export function extraFields(x, str, picture, fail) {
  const v = {};
  for (const k of ["de", "fr", "es"]) {
    v[k] = str(x[k], 16000);
    v[k + "Name"] = str(x[k + "Name"]);
  }
  v.gallery = (x.gallery || []).slice(0, 12).map(picture);
  v.video = str(x.video, 500);
  if (
    v.video &&
    !/^https:\/\/(www\.youtube-nocookie\.com\/embed\/[a-zA-Z0-9_-]+|player\.vimeo\.com\/video\/\d+|[a-zA-Z0-9.-]+\/[^\s?#]+\.mp4)$/.test(
      v.video,
    )
  )
    fail(400, "视频请使用 HTTPS MP4、YouTube 隐私嵌入或 Vimeo 嵌入链接");
  v.faq = str(x.faq, 4500);
  return v;
}
import { validateWork } from "./workbench.js";
export function config(x, str, picture, fail) {
  const v = {};
  if (x.work62) v.work62 = validateWork(x.work62, str, fail);
  v.accent = /^#[a-fA-F0-9]{6}$/.test(x.accent) ? x.accent : "#ff5319";
  v.columns = [2, 3, 4].includes(+x.columns) ? +x.columns : 3;
  if (x.categories != null)
    v.categories = cleanCategories(x.categories, str, fail);
  if (x.showcase) {
    const c = x.showcase;
    v.showcase = {};
    for (const k of [
      "operator",
      "city",
      "office",
      "hours",
      "region",
      "languages",
      "reply",
      "intro",
      "introZh",
      "lineup",
    ])
      v.showcase[k] = str(c[k], 650);
    if (c.support && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.support))
      fail(400, "售后邮箱格式错误");
    v.showcase.support = str(c.support, 150);
    v.showcase.hideCompany = c.hideCompany === true;
  }
  v.newsConfigured = x.newsConfigured === true;
  v.modules = [
    ...new Set(
      (x.modules || []).filter(
        (m) =>
          /^b-[a-z0-9-]{1,50}$/.test(m) ||
          [
            "hero",
            "categories",
            "featured",
            "articles",
            "news",
            "cta",
            "industries",
            "banner",
          ].includes(m),
      ),
    ),
  ];
  if (!v.modules.length) fail(400, "至少显示一个模块");
  v.radius = Math.max(0, Math.min(36, Number(x.radius) || 0));
  for (const k of [
    "banner",
    "bannerCn",
    "company",
    "address",
    "warranty",
    "oem",
    "certs",
    "privacy",
    "privacyCn",
  ])
    v[k] = str(x[k], 4000);
  for (const lang of ["de", "fr", "es"])
    for (const key of ["Title", "Subtitle", "About", "Banner", "Privacy"])
      v[lang + key] = str(x[lang + key], 4000);
  if ((x.docs || []).length > 100) fail(400, "最多 100 个附加文件");
  v.docs = (x.docs || []).slice(0, 100).map((o) => {
    if (!/^\/media\/[a-f0-9-]{36}$/.test(o.url) || !o.title)
      fail(400, "请填写文件名和文件地址");
    return { title: str(o.title), url: o.url, product: str(o.product) };
  });
  v.seoPages = {};
  const used = new Set();
  for (const [key, val] of Object.entries(x.seoPages || {})) {
    if (!/^\/[a-z0-9/-]*$/.test(key) || key.includes("//")) fail();
    let slug = str(val.slug, 80);
    if (slug && !/^[a-z0-9][a-z0-9-]*$/.test(slug))
      fail(400, "自定义网址只支持小写英文、数字、连字符");
    const aliases = Array.isArray(val.aliases)
      ? val.aliases.slice(0, 12).map((x) => str(x, 80))
      : [];
    for (const entry of [slug, ...aliases].filter(Boolean)) {
      if (!/^[a-z0-9][a-z0-9-]*$/.test(entry) || used.has(entry))
        fail(400, "自定义网址无效，或与现有及历史地址重复");
      used.add(entry);
    }
    v.seoPages[key] = {
      focus: str(val.focus, 100),
      related: [
        ...new Set(
          (Array.isArray(val.related) ? val.related : [])
            .map((k) => str(k, 100))
            .filter(Boolean),
        ),
      ].slice(0, 12),
      title: str(val.title),
      desc: str(val.desc, 350),
      slug,
      aliases,
      question: str(val.question, 160),
      answer: str(val.answer, 800),
      noindex: val.noindex === true,
    };
  }
  if (x.visual) v.visual = cleanVisual(x.visual, str, picture, fail);
  Object.assign(v, cleanStructure(x, str, fail));
  v.v3 = cleanV(x.v3, str, picture, fail);
  return v;
}
export const initial = {
  modules: ["hero", "categories", "featured", "industries", "articles", "cta"],
  columns: 3,
  radius: 12,
  accent: "#ff5319",
  docs: [],
  seoPages: {},
};
export function snapshot(q, actor, label) {
  return [
    q(
      "INSERT INTO snapshots SELECT ?,?,?,?,COALESCE(json_group_array(json_object('kind',kind,'id',id,'body',body)),'[]') FROM content",
      crypto.randomUUID(),
      new Date().toISOString(),
      actor,
      label,
    ),
    q(
      "DELETE FROM snapshots WHERE id NOT IN (SELECT id FROM snapshots ORDER BY created DESC LIMIT 12)",
    ),
  ];
}
export function checkedContent(rows, clean, fail) {
  if (!Array.isArray(rows) || rows.length > 3000) fail();
  const saved = rows.find((row) => row.kind === "options" && row.id === "main");
  const groups = groupMap(
    saved ? clean("options", JSON.parse(saved.body)) : {},
  );
  return rows.map(({ kind, id, body }) => {
    if (
      !["products", "posts", "settings", "options"].includes(kind) ||
      !/^[a-z0-9-]{1,80}$/.test(id)
    )
      fail();
    const value = JSON.parse(body);
    if (value === null && !["products", "posts"].includes(kind)) fail();
    const v = value === null ? null : clean(kind, value, groups);
    if (v && (v.id || "main") !== id) fail();
    return { kind, id, body: JSON.stringify(v) };
  });
}
export async function extras({
  q,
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
}) {
  const rows = async (sql, ...a) => (await q(sql, ...a).all()).results;
  if (p === "/api/insights") {
    const results = await rows(
      "SELECT dimension,label,SUM(n) n FROM traffic WHERE day>=? GROUP BY dimension,label ORDER BY n DESC",
      day(-29),
    );
    return json({ results });
  }
  if (p === "/api/rooms") {
    const list = await rows(
      "SELECT * FROM messages WHERE id IN (SELECT max(id) FROM messages GROUP BY room) ORDER BY id DESC LIMIT 100",
    );
    return json({ list });
  }
  if (p === "/api/thread" && post) {
    const x = await r.json();
    if (!/^[0-9a-f]{64}$/.test(x.room)) fail();
    if (x.text) {
      if (
        !(await q(
          "SELECT id FROM messages WHERE room=? LIMIT 1",
          x.room,
        ).first())
      )
        fail(404);
      await q(
        "INSERT INTO messages(room,sent,speaker,text) VALUES(?,?,?,?)",
        x.room,
        new Date().toISOString(),
        "Dinbye",
        str(x.text, 1500),
      ).run();
    }
    return json({
      list: await rows(
        "SELECT * FROM messages WHERE room=? ORDER BY id DESC LIMIT 100",
        x.room,
      ),
    });
  }
  if (p === "/api/resend" && post) {
    const x = await r.json(),
      lead = await q("SELECT * FROM leads WHERE id=?", x.id).first();
    if (!lead) fail(404);
    await notify(env, db, {
      ...JSON.parse(lead.body),
      id: lead.id,
      created: lead.created,
      attachment: !!lead.attachment,
    });
    return json();
  }
  if (p === "/api/crm") {
    return json({
      list: await rows(
        "SELECT l.id, l.created, l.body, l.stage, l.notes, f.owner, f.due, f.done FROM leads l LEFT JOIN follow f ON l.id=f.id WHERE (?='admin' OR f.owner=?) ORDER BY created DESC",
        role,
        actor,
      ),
    });
  }
  if (p === "/api/pdf" && post)
    return json({
      url:
        "/media/" +
        (await asset((await r.formData()).get("file"), false, true)),
    });
  if (role !== "admin") fail(403);
  if (p === "/api/snapshots")
    return json({
      list: await rows(
        "SELECT id,actor,created,label FROM snapshots ORDER BY created DESC",
      ),
    });
  if (p === "/api/export") {
    const backup = {
      version: 3,
      time: new Date().toISOString(),
      content: await rows("SELECT * FROM content"),
      assets: await rows("SELECT id,mime,remote FROM assets"),
    };
    for (const key of [
      "leads",
      "follow",
      "views",
      "traffic",
      "messages",
      "rights",
      "subscriptions",
      "consent",
      "erased",
      "missing",
    ])
      backup[key] = await rows("SELECT * FROM " + key);
    return json(backup);
  }
  if (p === "/api/import-asset" && post) {
    const f = await r.formData(),
      id = f.get("id");
    if (!/^(private-)?[a-f0-9-]{36}$/.test(id)) fail();
    if (
      !(await q(
        "SELECT id FROM assets WHERE id=? UNION SELECT id FROM erased WHERE id=?",
        id,
        id,
      ).first())
    )
      await asset(f.get("file"), id.startsWith("private-"), false, id);
    return json();
  }
  if (!post) fail(405);
  const x = await r.json();
  if (p === "/api/restore") {
    let entries = x.content;
    if (x.snapshot) {
      const rec = await q(
        "SELECT body FROM snapshots WHERE id=?",
        x.snapshot,
      ).first();
      if (!rec) fail(404);
      entries = JSON.parse(rec.body);
    } else if (![2, 3].includes(x.version) || x.confirm !== "RESTORE") fail();
    const changes = checkedContent(entries, clean, fail);
    const commands = [
      ...snapshot(q, actor, "恢复前"),
      q("DELETE FROM content"),
      q(
        "INSERT INTO content SELECT json_extract(value,'$.kind'),json_extract(value,'$.id'),json_extract(value,'$.body') FROM json_each(?)",
        JSON.stringify(changes),
      ),
    ];
    if (!x.snapshot) {
      // Merge data from the backup. Newer inquiries not in the archive are retained.
      const specs = {
        ...(x.version === 3
          ? {
              erased: ["id", "at"],
              rights: [
                "id",
                "at",
                "kind",
                "email",
                "note",
                "room",
                "state",
                "proof",
                "until",
              ],
              subscriptions: [
                "email",
                "at",
                "state",
                "version",
                "proof",
                "until",
                "stop",
              ],
              consent: ["receipt", "at", "version", "choices"],
              missing: ["path", "hits", "last"],
            }
          : {}),
        leads: [
          "id",
          "created",
          "body",
          "stage",
          "notes",
          "attachment",
          "notify",
        ],
        follow: ["id", "owner", "due", "done"],
        views: ["day", "n"],
        traffic: ["day", "dimension", "label", "n"],
        messages: ["id", "room", "sent", "speaker", "text"],
      };
      for (const [table, keys] of Object.entries(specs)) {
        if (!Array.isArray(x[table])) fail();
        if (["follow", "leads", "rights", "messages"].includes(table)) {
          const skip = new Set(
            [...(await rows("SELECT id FROM erased")), ...(x.erased || [])].map(
              (x) => x.id,
            ),
          );
          x[table] = x[table].filter(
            (a) => !skip.has(table === "messages" ? a.room : a.id),
          );
        }
        if (table === "subscriptions") {
          const skip = new Set(
            [
              ...(await rows("SELECT id FROM erased WHERE id LIKE 'sub-%'")),
              ...(x.erased || []),
            ].map((x) => x.id),
          );
          const clean = [];
          for (const a of x[table]) {
            if (skip.has("sub-" + (await sha(a.email)))) continue;
            if (a.state !== "off") {
              a.state = "pending";
              a.proof = "";
              a.stop = "";
              a.until = 0;
            }
            clean.push(a);
          }
          x[table] = clean;
        }

        if (table === "leads")
          for (const l of x[table]) {
            const files = JSON.parse(l.body)?.files;
            if (
              files !== undefined &&
              (!Array.isArray(files) ||
                files.length > 5 ||
                !files.length ||
                files[0]?.id !== l.attachment ||
                files.some(
                  (f) =>
                    !privateId.test(f?.id) ||
                    !f.name ||
                    filename(f.name) !== f.name ||
                    !Number.isSafeInteger(f.size) ||
                    f.size < 1 ||
                    f.size > 5000000,
                ))
            )
              fail();
            if (
              !/^[0-9a-f-]{36}$/.test(l.id) ||
              !["new", "open", "won", "closed"].includes(l.stage) ||
              (l.attachment && !/^private-[0-9a-f-]{36}$/.test(l.attachment)) ||
              typeof JSON.parse(l.body)?.email !== "string"
            )
              fail();
          }
        commands.push(
          q(
            "INSERT OR IGNORE INTO " +
              table +
              " SELECT " +
              keys.map((k) => "json_extract(value,'$." + k + "')").join(",") +
              " FROM json_each(?)",
            JSON.stringify(x[table]),
          ),
        );
      }
    }
    await db.batch(commands);
    return json();
  }
  fail(404);
}
