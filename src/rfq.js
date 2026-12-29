import {identity,fromName} from "./identity.js";
// Private RFQ formats only. Never unpack an archive, render a message, or trust the browser MIME.
const office = "application/vnd.openxmlformats-officedocument.";
const types = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  eml: "message/rfc822",
  msg: "application/vnd.ms-outlook",
  doc: "application/msword",
  ppt: "application/vnd.ms-powerpoint",
  xls: "application/vnd.ms-excel",
  docx: office + "wordprocessingml.document",
  pptx: office + "presentationml.presentation",
  xlsx: office + "spreadsheetml.sheet",
  zip: "application/zip",
  rar: "application/vnd.rar",
  "7z": "application/x-7z-compressed",
};
export const allowed = Object.keys(types)
  .map((k) => "." + k)
  .join(",");
export const extension = (mime) =>
  Object.keys(types).find((k) => types[k] === mime) || "bin";
export const privateId = /^private-[a-f0-9-]{36}$/;
export function filename(raw) {
  const leaf = String(raw || "")
    .split(/[\\/]/)
    .pop()
    .replace(
      /[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069<>:"|?*]/g,
      "_",
    )
    .trim();
  const pos = leaf.lastIndexOf(".");
  if (pos <= 0) return "";
  const ext = leaf.slice(pos + 1).toLowerCase();
  if (!Object.hasOwn(types, ext)) return "";
  const stem = Array.from(leaf.slice(0, pos))
    .slice(0, 72)
    .join("")
    .replace(/^\.+/, "")
    .trim();
  return (stem || "file") + "." + ext;
}
// Central-directory inspection only, bounded even for heavily compressed inputs.
function officeZip(bytes, required) {
  const d = new DataView(bytes.buffer, bytes.byteOffset, bytes.length);
  let i = bytes.length - 22;
  for (; i >= Math.max(0, bytes.length - 65557); i--) {
    if (
      d.getUint32(i, true) === 0x06054b50 &&
      i + 22 + d.getUint16(i + 20, true) === bytes.length
    )
      break;
  }
  if (i < Math.max(0, bytes.length - 65557)) return false;
  let p = d.getUint32(i + 16, true),
    count = d.getUint16(i + 10, true),
    ct = false,
    main = false;
  if (count > 8192) return false;
  const decode = new TextDecoder();
  for (let j = 0; j < count; j++) {
    if (p + 46 > i || d.getUint32(p, true) !== 0x02014b50) return false;
    const len = d.getUint16(p + 28, true);
    if (len > 1024) return false;
    const name = decode.decode(bytes.subarray(p + 46, p + 46 + len));
    if (/vbaProject\.bin$/i.test(name)) return false;
    ct ||= name === "[Content_Types].xml";
    main ||= name === required;
    p += 46 + len + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
  }
  return p === i && ct && main;
}
export function quoteKind(name, buf, restoreMime = "") {
  const ext = restoreMime
    ? extension(restoreMime)
    : filename(name).split(".").pop();
  const bytes = new Uint8Array(buf);
  const starts = (...a) => a.every((n, i) => bytes[i] === n);
  const ascii = (start, n) =>
    String.fromCharCode(...bytes.subarray(start, start + n));
  let ok = false;
  switch (ext) {
    case "png":
      ok = starts(137, 80, 78, 71, 13, 10, 26, 10);
      break;
    case "jpg":
    case "jpeg":
      ok = starts(255, 216, 255);
      break;
    case "gif":
      ok = /^GIF8[79]a$/.test(ascii(0, 6));
      break;
    case "webp":
      ok = ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP";
      break;
    case "pdf":
      ok = ascii(0, 5) === "%PDF-";
      break;
    case "rar":
      ok =
        starts(82, 97, 114, 33, 26, 7, 0) ||
        starts(82, 97, 114, 33, 26, 7, 1, 0);
      break;
    case "7z":
      ok = starts(55, 122, 188, 175, 39, 28);
      break;
    case "zip":
      ok = starts(80, 75, 3, 4) || starts(80, 75, 5, 6);
      break;
    case "docx":
    case "pptx":
    case "xlsx":
      ok =
        starts(80, 75, 3, 4) &&
        officeZip(
          bytes,
          {
            docx: "word/document.xml",
            pptx: "ppt/presentation.xml",
            xlsx: "xl/workbook.xml",
          }[ext],
        );
      break;
    case "doc":
    case "ppt":
    case "xls":
    case "msg":
      ok = starts(208, 207, 17, 224, 161, 177, 26, 225);
      break;
    case "eml": {
      const h = new TextDecoder()
        .decode(bytes.subarray(0, 65536))
        .split(/\r?\n\r?\n/)[0];
      ok =
        /^[\w-]+:/.test(h) &&
        /^from:\s*\S/im.test(h) &&
        /^(to|date|subject|message-id):/im.test(h) &&
        !h.includes("\0");
      break;
    }
  }
  return ok ? types[ext] : "";
}
export function recipients(raw) {
  const a = [
    ...new Set(
      String(raw || "")
        .split(/[,，;；\s]+/)
        .filter(Boolean)
        .map((s) => s.toLowerCase()),
    ),
  ];
  return a.length <= 5 &&
    a.every(
      (s) =>
        s.length <= 150 && /^[a-z0-9_.+%-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(s),
    )
    ? a
    : [];
}
export function fileList(body, first) {
  return Array.isArray(body.files) ? body.files : first ? [{ id: first }] : [];
}
function encode(buf) {
  const b = new Uint8Array(buf);
  if (b.toBase64) return b.toBase64();
  let s = "";
  for (let i = 0; i < b.length; i += 8192)
    s += String.fromCharCode(...b.subarray(i, i + 8192));
  return btoa(s);
}
export async function sendRFQ(env, q, id, item, claim, sender, key) {
  const row = await q("SELECT body FROM content WHERE kind='settings' AND id='main'").first();
  const b8=identity(JSON.parse(row?.body || "{}"));
  const fields = JSON.parse(item.body),
    tos = recipients(env.MAIL_TO);
  if (!tos.length) return { status: 400 };
  const rows = fileList(fields, item.attachment),
    attachments = [],
    notes = [],
    used = new Set();
  let basic = false,
    total = 0;
  const intent =
    {
      sample: "申请样品",
      meeting: "预约会议",
      distributor: "经销商合作",
      catalog: "产品目录",
      support: "技术支持",
      quote: "产品报价",
    }[fields.intent] || "产品报价";
  const lines = [
    "询盘编号 · " + id,
    "提交时间 · " + item.created,
    "需求类型 · " + intent,
    "",
    ...[
      ["客户", fields.name],
      ["回复邮箱", fields.email],
      ["公司", fields.company],
      ["国家或地区", fields.country],
      ["产品", fields.product],
      ["尺寸（英寸）", fields.size],
      ["数量", fields.quantity],
      ["预约时间", fields.schedule],
    ]
      .filter(([, v]) => v)
      .map(([label, v]) => label + " · " + v),
    ...(fields.items || []).map(
      (a) => "• " + a.product + " " + a.size + " × " + a.qty,
    ),
    "",
    "客户留言",
    String(fields.message || "")
      .split(/\r?\n/)
      .map((v) => "> " + v)
      .join("\n"),
    "",
    ...[
      ["负责人", claim.owner],
      ["下次跟进", claim.followDate || claim.due],
      ["优先级", fields.priority],
      ["来源", fields.source],
      ["页面", fields.page],
    ]
      .filter(([, v]) => v)
      .map(([label, v]) => label + " · " + v),
  ];
  if (fields.blockedCount)
    notes.push("已拦截并丢弃的文件数 " + fields.blockedCount);
  for (const f of rows) {
    if (!privateId.test(f.id)) continue;
    let label = filename(f.name) || f.id;
    try {
      const a = await q(
        "SELECT a.mime,a.remote,s.status,s.size FROM assets a LEFT JOIN file6 s ON s.id=a.id WHERE a.id=?",
        f.id,
      ).first();
      if (!a) throw Error();
      let name =
        filename(f.name) || b8.name+"-" + f.id.slice(8) + "." + extension(a.mime);
      if (used.has(name)) name = used.size + 1 + "-" + name;
      used.add(name);
      label = name;
      const permitted =
        a.status === "clean" ||
        (a.status === "basic" &&
          !env.SCANNER &&
          env.ATTACHMENT_MODE === "basic");
      if (
        !permitted ||
        env.ATTACHMENT_MODE === "off" ||
        env.RFQ_FILES === "links" ||
        !a.size ||
        a.size + total > 5000000
      ) {
        notes.push(name + " · 未附送，请登录后台检查附件状态");
        continue;
      }
      const data = a.remote
        ? await (await env.FILES.get(f.id)).arrayBuffer()
        : (await q("SELECT data FROM assets WHERE id=?", f.id).first()).data;
      if (!data) throw Error();
      const content = typeof data === "string" ? data : encode(data);
      if (content.length !== 4 * Math.ceil(a.size / 3)) throw Error();
      total += a.size;
      basic ||= a.status === "basic";
      attachments.push({ filename: name, content });
      notes.push(name + " · " + a.size + " bytes");
    } catch {
      notes.push(label + " · 无法读取，请登录后台检查");
    }
  }
  const text = [
    b8.name+" · 客户询盘",
    ...lines,
    ...(notes.length
      ? [
          "",
          "客户附件",
          ...notes,
          "请按询盘编号在后台核对。附件来自外部，请先查毒，勿启用宏或打开可疑链接。",
        ]
      : []),
    ...(basic ? ["基础模式仅校验格式，未做病毒扫描。"] : []),
  ].join("\n");
  const msg = {
    from: fromName(env.MAIL_FROM,b8),
    to: [tos[0]],
    ...(tos.length > 1 ? { bcc: tos.slice(1) } : {}),
    subject: b8.name+" RFQ " + id,
    reply_to: fields.email,
    text,
  };
  const request = async (withFiles, fallback = false) => {
    const body = withFiles
      ? { ...msg, attachments }
      : fallback
        ? {
            ...msg,
            text: text + "\n附件投递被拒，已改发正文。请在后台查看原件。",
          }
        : msg;
    const res = await sender("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(9800),
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Idempotency-Key": key + (fallback ? "/text" : ""),
      },
      body: JSON.stringify(body),
    });
    return res.status;
  };
  let status = await request(attachments.length > 0);
  const fallback =
    attachments.length > 0 && [400, 413, 415, 422].includes(status);
  if (fallback) status = await request(false, true);
  const detail = fallback
    ? " · 附件被拒，改发正文"
    : rows.length
      ? " · 随信 " + attachments.length + "/" + rows.length + " 件"
      : "";
  return { status, detail };
}
