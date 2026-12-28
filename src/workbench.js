import { snapshot } from "./services.js";
import { policyKeys, report } from "./operations.js";
export const mediaId = /^d62bcafe-[a-f0-9-]{27}$/;
const validKey = (k) =>
  /^(zh|en|de|es|fr)\/[a-z-]+$/.test(k) && policyKeys.includes(k.split("/")[1]);
export function validateWork(raw, str, fail) {
  const w = { gallery: [], drafts: {}, reviews: {} };
  if (!Array.isArray(raw.gallery) || raw.gallery.length > 60)
    fail(400, "相册和证书合计最多 60 项");
  for (const item of raw.gallery) {
    if (
      !mediaId.test(item.id) ||
      !["factory", "certificate"].includes(item.kind) ||
      w.gallery.some((i) => i.id === item.id)
    )
      fail(400, "资料编号或分类无效");
    const a = {
      id: item.id,
      kind: item.kind,
      pdf: item.pdf === true,
      title: str(item.title, 155),
      cn: str(item.cn, 155),
      caption: str(item.caption, 500),
      expiry: str(item.expiry, 10),
      on: item.on === true,
      rights: item.rights === true,
    };
    if (
      (a.pdf && a.kind !== "certificate") ||
      (a.expiry && !/^\d{4}-\d\d-\d\d$/.test(a.expiry))
    )
      fail();
    if (a.on && (!a.rights || !a.title))
      fail(400, "请填写英文名称并确认有权公开该文件");
    w.gallery.push(a);
  }
  for (const [k, d] of Object.entries(raw.drafts || {})) {
    if (!validKey(k)) fail();
    w.drafts[k] = {
      title: str(d.title, 150),
      body: str(d.body, 15000),
      rev: str(d.rev, 50),
      at: str(d.at, 10),
      base: str(d.base, 64),
    };
  }
  for (const [k, d] of Object.entries(raw.reviews || {})) {
    if (!validKey(k)) fail();
    w.reviews[k] = {
      by: str(d.by, 100),
      at: str(d.at, 40),
      stamp: str(d.stamp, 64),
    };
  }
  return w;
}
export const visible62 = (a) =>
  a.on &&
  a.rights &&
  (!a.expiry || a.expiry >= new Date().toISOString().slice(0, 10));
export async function workspace({
  r,
  db,
  q,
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
}) {
  const d = await data(),
    o = d.options,
    v = (o.v3 ||= {});
  const w = (o.work62 ||= { gallery: [], drafts: {}, reviews: {} });
  const ver = await digest(JSON.stringify([d.settings, o]));
  const stamp = async (k) =>
    digest(
      JSON.stringify([
        v.pages?.[k] || null,
        ...(k.endsWith("/privacy")
          ? [v.controller, v.privacyEmail, v.address]
          : []),
      ]),
    );
  if (!post) {
    const approved = {};
    for (const [key, row] of Object.entries(w.reviews))
      if (row.stamp === (await stamp(key)) && v.pages?.[key]?.on)
        approved[key] = row;
    return json({
      ver,
      w,
      approved,
      settings: d.settings,
      showcase: o.showcase || {},
      v: {
        pages: v.pages || {},
        address: v.address,
        privacyEmail: v.privacyEmail,
        controller: v.controller,
      },
    });
  }
  const multi = r.headers
    .get("content-type")
    ?.startsWith("multipart/form-data");
  const form = multi ? await r.formData() : null;
  const x = multi ? Object.fromEntries(form) : await r.json();
  if (ver !== x.ver)
    fail(409, "网站资料已被其他窗口更新，请保留文案并刷新后再试");
  let settings,
    notice = "已保存",
    newId;
  if (x.task === "company") {
    settings = clean("settings", {
      ...d.settings,
      email: x.email,
      extraEmails: x.extraEmails ?? d.settings.extraEmails,
      phone: x.phone,
      whatsapp: x.whatsapp,
    });
    const co = (o.showcase ||= {});
    for (const k of [
      "office",
      "operator",
      "city",
      "support",
      "hours",
      "reply",
      "region",
      "languages",
      "intro",
      "introZh",
    ])
      co[k] = x[k] || "";
    if (x.sync === true) {
      v.controller = x.operator;
      v.address = x.office;
      v.privacyEmail = x.privacyEmail;
      v.version = new Date().toISOString();
    }
    notice = "已发布联系方式，请核对联系页和页脚";
  } else if (x.task === "upload" && multi) {
    if (w.gallery.length >= 60) fail(400, "资料数量已达 60 项");
    const file = form.get("file"),
      pdf = file?.type === "application/pdf" || /\.pdf$/i.test(file?.name);
    if (
      !["factory", "certificate"].includes(x.kind) ||
      (pdf && x.kind !== "certificate")
    )
      fail(400, "工厂相册只接收图片");
    const bytes = new Uint8Array(await file.slice(0, 5).arrayBuffer());
    if (!pdf && String.fromCharCode(...bytes) === "%PDF-") fail();
    newId = "d62bcafe" + uid().slice(8);
    await asset(file, false, pdf, newId);
    w.gallery.push({
      id: newId,
      kind: x.kind,
      pdf,
      title: file.name.replace(/\.[^.]*$/, "").slice(0, 150),
      cn: "",
      caption: "",
      expiry: "",
      on: false,
      rights: false,
    });
    notice = "已保存为未发布资料";
  } else if (x.task === "media") {
    const i = w.gallery.findIndex((a) => a.id === x.id);
    if (i < 0) fail(404);
    const item = w.gallery[i];
    if (x.op === "remove") w.gallery.splice(i, 1);
    else if (x.op === "up" && i > 0)
      w.gallery.splice(i - 1, 0, w.gallery.splice(i, 1)[0]);
    else if (x.op === "save") {
      for (const k of ["title", "cn", "caption", "expiry", "rights", "on"])
        item[k] = x[k];
      if (
        item.on &&
        item.expiry &&
        item.expiry < new Date().toISOString().slice(0, 10)
      )
        fail(400, "该证书已过期，请先更新文件或取消公开");
    }
  } else if (x.task === "policy") {
    const key = x.key;
    if (!validKey(key)) fail();
    const pages = (v.pages ||= {}),
      original = pages[key];
    if (x.op === "discard") delete w.drafts[key];
    else if (x.op === "unpublish") {
      if (!original?.on) fail(409, "当前没有上线版本");
      original.on = false;
      delete w.reviews[key];
      if (w.drafts[key]) w.drafts[key].base = await stamp(key);
    } else {
      const base = await stamp(key);
      const draft = {
        title: str(x.title),
        body: str(x.body, 15000),
        rev: str(x.rev, 50),
        at: str(x.at, 10),
        base: w.drafts[key]?.base || base,
      };
      if (x.op === "draft") {
        w.drafts[key] = draft;
        notice = "草稿已保存，原网站内容保持不变";
      } else if (x.op === "publish") {
        if (draft.base !== base)
          fail(409, "线上版本有更新，请复制当前文案，放弃旧草稿后重新审阅");
        if (
          x.checked !== true ||
          !draft.body ||
          !draft.title ||
          !draft.rev ||
          !draft.at ||
          /\[\[|\]\]/.test(draft.body + draft.title)
        )
          fail(400, "请填写完整内容、替换占位符并确认审核");
        if (
          key.endsWith("/privacy") &&
          !(v.controller && v.privacyEmail && v.address)
        )
          fail(400, "请先在公司资料同步主体、地址和隐私邮箱");
        pages[key] = {
          ...original,
          ...draft,
          image: original?.image || "",
          on: true,
        };
        delete pages[key].base;
        const cleanPage = clean("options", o).v3.pages[key];
        pages[key] = cleanPage;
        w.reviews[key] = {
          by: actor,
          at: new Date().toISOString(),
          stamp: await stamp(key),
        };
        delete w.drafts[key];
        notice = "已审核并发布";
      } else fail();
    }
    if (
      ["publish", "unpublish"].includes(x.op) &&
      /\/(privacy|cookies)$/.test(key)
    )
      v.version = new Date().toISOString();
  } else fail();
  const safe = clean("options", o);
  if (JSON.stringify(safe).length > 450000)
    fail(400, "网站设置容量不足，请精简草稿");
  const put = (kind, x) =>
    q(
      "INSERT OR REPLACE INTO content VALUES(?,'main',?)",
      kind,
      JSON.stringify(x),
    );
  await db.batch([
    ...snapshot(q, actor, "上线工作台 " + x.task),
    put("options", safe),
    ...(settings ? [put("settings", settings)] : []),
  ]);
  await report(
    q,
    actor,
    "工作台 " + x.task,
    String(x.key || x.id || newId || "").slice(0, 80) +
      " " +
      String(x.op || "").slice(0, 20),
  );
  return json({ notice, newId });
}
export function displays62(w, zh, L, e) {
  return ["factory", "certificate"]
    .map((kind) => {
      const list = (w?.gallery || []).filter(
        (x) => x.kind === kind && visible62(x),
      );
      if (!list.length) return "";
      const title =
        kind === "factory"
          ? L(
              "Factory gallery|工厂实景|Werksbilder|Notre usine|Nuestra fábrica",
            )
          : L(
              "Certificates & documents|认证资料|Zertifikate|Certifications|Certificados",
            );
      return `<section class="d61intro"><h2>${title}</h2><div class="d61grid">${list
        .map((x) => {
          const name = e((zh && x.cn) || x.title),
            url = "/media/" + x.id;
          return `<a class="d61tile" href="${url}" target="_blank" rel="noopener">${x.pdf ? '<b class="d62doc">PDF　↗</b>' : `<img src="${url}" alt="${name}" loading="lazy">`}<h3>${name} ↗</h3>${x.caption ? `<p>${e(x.caption)}</p>` : ""}${x.expiry ? `<small>${L("Valid until|有效期至|Gültig bis|Valable jusqu’au|Válido hasta")} ${e(x.expiry)}</small>` : ""}</a>`;
        })
        .join("")}</div></section>`;
    })
    .join("");
}
