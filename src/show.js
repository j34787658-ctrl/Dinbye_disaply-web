import { brandKeys } from "./operations.js";
export function aboutCards(co, v, code, pre, e, L) {
  if (co.hideCompany) return "";
  const keys = co.lineup
    ? co.lineup.split(",").filter((k) => brandKeys.includes(k))
    : brandKeys;
  const list = [...new Set(keys)]
    .map((k) => {
      const p = [v.pages?.[code + "/" + k], v.pages?.["en/" + k]].find(
        (x) => x?.on,
      );
      if (!p) return "";
      const copy = p.body
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/[#*_]/g, "")
        .trim();
      return `<a class="d61tile" href="${pre}/company/${k}">${p.image ? `<img loading="lazy" src="${e(p.image)}" alt="${e(p.title)}">` : ""}<h3>${e(p.title)} ↗</h3><p>${e(copy.slice(0, 148))}${copy.length > 148 ? "…" : ""}</p></a>`;
    })
    .join("");
  return list
    ? `<section class="d61intro"><h2>${L("Inside Dinbye|走进丁百壹|Über Dinbye|Découvrir Dinbye|Conoce Dinbye")}</h2><div class="d61grid">${list}</div></section>`
    : "";
}
export function articleText(s, rich, e, L) {
  const headings = [];
  const body = s
    .split("\n")
    .map((x) => {
      if (!x.startsWith("## ")) return rich(x);
      const n = headings.push(x.slice(3));
      return rich(x).replace(
        "<h3>",
        '<h3 id="section-' + n + '" style="scroll-margin-top:100px">',
      );
    })
    .join("");
  return (
    (headings.length > 1
      ? `<div class="d61toc"><b>${L("In this article|本文目录|Inhalt|Sommaire|Índice")}</b>${headings.map((s, i) => `<a href="#section-${i + 1}">${i + 1}. ${e(s)}</a>`).join("")}</div>`
      : "") + body
  );
}
export function relatedPosts(all, p, articles, L) {
  const list = all
    .filter(
      (x) =>
        x.id !== p.id && (x.channel || "article") === (p.channel || "article"),
    )
    .sort(
      (a, b) =>
        Number(!!p.topic && b.topic === p.topic) -
        Number(!!p.topic && a.topic === p.topic),
    )
    .slice(0, 3);
  return list.length
    ? `<section class="d61intro"><h2>${L("Related reading|延伸阅读|Weitere Beiträge|À lire aussi|Artículos relacionados")}</h2>${articles(list)}</section>`
    : "";
}
export function productNotes(p, zh, L, rich) {
  const notes = [
    ["benefits", "Applications|应用场景|Anwendungen|Applications|Aplicaciones"],
    [
      "installation",
      "Installation|安装与尺寸|Montage|Installation|Instalación",
    ],
    [
      "packaging",
      "Packing & shipping|包装与运输|Verpackung und Versand|Emballage et livraison|Embalaje y envío",
    ],
    [
      "service",
      "Configuration & service|定制与服务|Konfiguration und Service|Configuration et service|Configuración y servicio",
    ],
  ]
    .map(([k, label]) => {
      const val = (zh ? p["cn" + k[0].toUpperCase() + k.slice(1)] : "") || p[k];
      return val
        ? `<div class="d61tile"><h3>${L(label)}</h3>${rich(val)}</div>`
        : "";
    })
    .join("");
  return notes ? '<div class="d61grid">' + notes + "</div>" : "";
}
