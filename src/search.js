import { postPath } from "./layout.js";
import { langs, prefix, actual, splitPath } from "./languages.js";
import { variants } from "./catalog.js";
import { route } from "./pages.js";

export const localize = (code) => (line) =>
  line.split("|")[langs.indexOf(code)];
const criteria = {
  panels: [
    "How do I size an interactive display?|如何选择交互平板尺寸？|Welche Größe braucht das interaktive Display?|Quelle taille choisir pour un écran interactif ?|¿Qué tamaño de pantalla interactiva elegir?",
    "Measure the clear wall width and the route from the loading dock. Check the mounting pattern and net weight against the bracket, then test your smallest text from the back row.|先测量可用墙宽和卸货点到房间的通道。按孔距和净重核对支架，再从最后一排试读最小字号。|Messen Sie Wandbreite und Transportweg. Prüfen Sie Lochabstand und Gewicht für die Halterung und testen Sie die kleinste Schrift aus der letzten Reihe.|Mesurez le mur et le trajet de livraison. Vérifiez les entraxes et le poids pour le support, puis testez la lisibilité au dernier rang.|Mida la pared y la ruta de entrega. Compruebe el patrón de montaje y el peso para el soporte y pruebe el texto más pequeño desde la última fila.",
  ],
  signage: [
    "Which signage format fits my content?|数字标牌如何匹配现有素材？|Welches Format passt zu meinen Inhalten?|Quel format choisir pour mes contenus ?|¿Qué formato se adapta al contenido?",
    "Match your source artwork to the screen’s native aspect ratio. For a shelf or header, test a wide bar layout. For a portrait poster, check rotation support on the player before ordering.|将素材宽高比与屏幕原生比例匹配。货架或门头可先测试条形版式，竖版海报应先核实播放器能否旋转画面。|Vergleichen Sie die Seitenverhältnisse. Testen Sie Balkenformate für Regale und prüfen Sie die Drehfunktion des Players für Hochformat.|Vérifiez le rapport largeur/hauteur. Essayez un bandeau sur un rayon et confirmez la rotation du lecteur pour une affiche verticale.|Compruebe la relación de aspecto. Pruebe una pantalla alargada en estanterías y confirme la rotación del reproductor para carteles verticales.",
  ],
  kiosks: [
    "What should a kiosk RFQ include?|自助终端询价要提供什么？|Was gehört in eine Kioskanfrage?|Que préciser pour un devis de borne ?|¿Qué indicar al cotizar un quiosco?",
    "Describe one complete transaction. List the scanner, printer or payment terminal it requires, with interface and cutout dimensions. Confirm service access and the operating system separately.|描述一次完整操作，列出需要的扫码器、打印机或支付终端及其接口和开孔尺寸，另行确认维护空间和操作系统。|Beschreiben Sie den Ablauf sowie Schnittstellen und Ausschnitte für Scanner, Drucker oder Zahlungsterminal. Klären Sie Wartungszugang und Betriebssystem.|Décrivez le parcours, les ports et les découpes du scanner, de l’imprimante ou du terminal de paiement. Vérifiez les accès et le système.|Detalle el proceso, los puertos y los recortes para lector, impresora o terminal de pago. Confirme acceso de servicio y sistema operativo.",
  ],
  walls: [
    "LCD video wall or modular LED?|选液晶拼接屏还是模块化 LED？|LCD-Videowand oder modulare LED?|Mur LCD ou LED modulaire ?|¿Videowall LCD o LED modular?",
    "Compare visible LCD seams with LED pixel pitch at the nearest viewing position. Give the installer the finished wall dimensions, target canvas resolution and space available for front or rear service.|在最近观看点比较液晶拼缝与 LED 点间距的视觉效果。向安装方提供成品墙尺寸、目标画布分辨率和前后维护空间。|Vergleichen Sie LCD-Fugen und LED-Pixelabstand aus der Nähe. Nennen Sie Wandmaße, Zielauflösung und Wartungszugang.|Comparez les jointures LCD et le pas des LED à la distance minimale. Indiquez les dimensions, la résolution et les accès de maintenance.|Compare juntas LCD y paso LED desde la posición más cercana. Indique dimensiones, resolución y acceso de mantenimiento.",
  ],
  touch: [
    "How do I select a touch PC?|怎样选触控一体机？|Wie wähle ich einen Touch-PC?|Comment choisir un PC tactile ?|¿Cómo elegir un PC táctil?",
    "Test your application on the proposed operating system. Try the intended touch method with the actual gloves or stylus and check reach at the final installation angle.|先在拟选系统上测试应用，再用实际手套或触控笔测试触控方式，按最终安装角度确认操作范围。|Testen Sie Anwendung und Betriebssystem zusammen. Prüfen Sie Handschuhe oder Stift sowie die Reichweite am geplanten Montagewinkel.|Testez le logiciel sur le système prévu. Essayez les gants ou le stylet réels et vérifiez la portée à l’angle de montage final.|Pruebe el software en el sistema previsto. Compruebe guantes o lápiz y el alcance en el ángulo de montaje final.",
  ],
  window: [
    "Do I need a double-sided window display?|橱窗需要双面屏吗？|Brauche ich ein doppelseitiges Schaufensterdisplay?|Faut-il un écran vitrine double face ?|¿Necesito una pantalla de escaparate de doble cara?",
    "Use two faces if customers inside and passers-by outside both need a message. Specify brightness for each face and check glass reflections, direct sunlight and ventilation at midday.|若店内顾客和街上行人都需要看到信息，可选双面屏。分别注明两面的亮度需求，并在正午检查玻璃反光、阳光直射和通风条件。|Für zwei Zielgruppen innen und außen sind zwei Seiten sinnvoll. Geben Sie die Helligkeit je Seite an und prüfen Sie Reflexionen, Sonne und Lüftung mittags.|Choisissez deux faces pour communiquer en magasin et dans la rue. Précisez la luminosité de chaque face et vérifiez reflets, soleil et ventilation à midi.|Use dos caras para mensajes hacia la calle y el interior. Especifique el brillo por cara y revise reflejos, sol y ventilación al mediodía.",
  ],
  outdoor: [
    "Is brightness enough to specify an outdoor display?|户外屏只看亮度够吗？|Reicht die Helligkeit als Außenkriterium?|La luminosité suffit-elle pour choisir un écran extérieur ?|¿Basta el brillo para elegir una pantalla exterior?",
    "No. Record exposure to rain and sun, the temperature range and airflow clearance. Ask for enclosure and installation documentation for the exact configuration before approving a site.|不够。记录日晒、雨淋、温度范围和散热间隙。确认现场方案前，请索取对应配置的外壳防护与安装资料。|Nein. Erfassen Sie Regen, Sonne, Temperaturen und Luftabstände. Fordern Sie Gehäuse- und Montageunterlagen für die konkrete Ausführung an.|Non. Relevez pluie, soleil, températures et dégagement pour la ventilation. Demandez les documents du boîtier et du montage exacts.|No. Anote lluvia, sol, temperaturas y espacio de ventilación. Solicite documentación de la carcasa y del montaje exactos.",
  ],
  gear: [
    "How do I check accessory compatibility?|如何核对配件兼容性？|Wie prüfe ich die Kompatibilität?|Comment vérifier la compatibilité des accessoires ?|¿Cómo comprobar la compatibilidad de los accesorios?",
    "Send the exact display model. For a mount, include hole spacing and loaded weight. For a player or OPS module, include the slot or input type, power budget and required software.|提供屏幕准确型号。支架需核对孔距与总承重，播放器或 OPS 模块需核对插槽或接口、供电能力和软件要求。|Nennen Sie das Modell. Für Halterungen zählen Lochabstand und Gesamtlast, für Player oder OPS Steckplatz, Leistung und Software.|Indiquez le modèle. Pour le support, précisez entraxes et charge totale. Pour le lecteur ou OPS, précisez connectique, alimentation et logiciel.|Indique el modelo. Para soportes, detalle patrón de montaje y carga total. Para reproductor u OPS, indique conexión, potencia y software.",
  ],
};
const comparisons = [
  ["v100-75-vs-86", ["e-series"], 75, 86],
  ["v100-98-vs-110", ["e-series"], 98, 110],
  ["window-vs-outdoor", ["portrait-window", "dual-window", "outdoor-wall"]],
];
export function guides(products) {
  return comparisons.filter(([, ids, a, b]) =>
    ids.every((id) =>
      products.some(
        (p) =>
          p.id === id &&
          (!a ||
            [a, b].every((n) => p.sizes.split(/,\s*/).includes(String(n)))),
      ),
    ),
  );
}
export const guidePath = (g) => "/guides/" + g[0];
export function specs(p, t) {
  return p.specs
    .split("\n")
    .filter(Boolean)
    .map((line) => {
      let [en, cn, val] = line.split("|");
      return { name: t(en, cn || en), value: val || cn };
    })
    .filter((x) => x.value);
}
export function searchContent({
  code,
  products,
  e,
  t,
  pre,
  a,
  name,
  btn,
  request,
  q,
}) {
  const L = localize(code),
    available = guides(products),
    entry = (id) => products.find((p) => p.id === id);
  const heading = L(
    "Display buying guides|商显采购指南|Kaufberatung für Displays|Guides d’achat d’écrans|Guías de compra de pantallas",
  );
  const guideName = ([, , x, y]) =>
    x
      ? `V100 ${x}″ vs ${y}″ · ` +
        L(
          "Dimensions, weight & VESA|外形尺寸、净重与孔距|Maße, Gewicht und VESA|Dimensions, poids et VESA|Dimensiones, peso y VESA",
        )
      : L(
          "Window display or outdoor signage?|橱窗屏与户外标牌怎么选？|Schaufenster- oder Außendisplay?|Écran de vitrine ou affichage extérieur ?|¿Pantalla de escaparate o de exterior?",
        );
  const link = (g) => a(pre + guidePath(g), e(guideName(g)) + " ↗");
  const links = (category) => {
    const items = available.filter(
      (g) => !category || g[1].some((id) => entry(id).group === category),
    );
    return items.length
      ? `<nav class="guideLinks" aria-label="${heading}"><b>${heading}</b>${items.map(link).join("")}</nav>`
      : "";
  };
  const answer = (h, d) =>
    `<aside class="answerBlock"><h2>${e(h)}</h2><p>${e(d)}</p></aside>`;
  const table = (caption, head, body) =>
    `<div class="specScroll" role="region" tabindex="0" aria-label="${e(caption)}"><table><caption>${e(caption)}</caption><thead><tr>${head.map((x) => `<th scope="col">${e(x)}</th>`).join("")}</tr></thead><tbody>${body.map(([url, n, ...cols]) => `<tr><th scope="row">${a(url, e(n))}</th>${cols.map((x) => `<td>${e(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
  const matrix = (sizes) =>
    table(
      "V100 · " +
        L(
          "Installation comparison|安装参数对照|Montagevergleich|Comparatif de montage|Comparación de montaje",
        ),
      [
        t("Size", "尺寸"),
        t("Standard (W × D × H)", "标准款（宽 × 深 × 高）") + " mm",
        "VESA (mm)",
        L("Net|净重|Netto|Poids net|Peso neto"),
        t("Max. power", "整机功耗"),
      ],
      variants
        .filter((v) => sizes.includes(String(v[0])))
        .map(([n, , w, d, , v, kg]) => [
          pre + "/product/e-series?size=" + n + "#specs",
          n + "″",
          d,
          v + " × " + (n === 110 ? 700 : 400),
          kg + " kg",
          "≤" + w + " W",
        ]),
    );
  const catalogTable = (category, list) => {
    if (!list.length || ["gear", "walls"].includes(category)) return "";
    const cols = ["Resolution", "Brightness"];
    const rows = list.map((p) => [
      pre + "/product/" + p.id + "#specs",
      name(p),
      p.sizes || "—",
      ...cols.map(
        (k) =>
          p.specs
            .split("\n")
            .find((line) => line.startsWith(k + "|"))
            ?.split("|")[2] || "—",
      ),
    ]);
    if (!rows.some((r) => r[3] !== "—" || r[4] !== "—")) return "";
    return table(
      L(
        "Compare display specifications|对比显示参数|Displays im Vergleich|Comparer les caractéristiques|Comparar especificaciones",
      ),
      [
        t("Products", "产品"),
        t("Size", "尺寸") + " (″)",
        t("Resolution", "分辨率"),
        t("Brightness", "亮度"),
      ],
      rows,
    );
  };
  const sizing = (g) => {
    const [slug, ids, x, y] = g;
    let summary, content;
    if (x) {
      const [lo, hi] = [x, y].map((n) => variants.find((v) => v[0] === n));
      const width = (v) => parseInt(v[3], 10),
        delta = width(hi) - width(lo),
        mass = hi[6] - lo[6],
        watts = hi[2] - lo[2];
      summary = L(
        `The ${y}″ Dinbye V100 is ${delta} mm wider and ${mass} kg heavier than the ${x}″ model. Its maximum power rating is ${watts} W higher.|Dinbye V100 ${y} 英寸比 ${x} 英寸宽 ${delta} mm，净重增加 ${mass} kg，整机功耗上限增加 ${watts} W。|Das Dinbye V100 mit ${y}″ ist ${delta} mm breiter und ${mass} kg schwerer als das ${x}″-Modell. Die maximale Leistung steigt um ${watts} W.|Le Dinbye V100 de ${y}″ mesure ${delta} mm de plus en largeur et pèse ${mass} kg de plus que le ${x}″. La puissance maximale augmente de ${watts} W.|El Dinbye V100 de ${y}″ es ${delta} mm más ancho y pesa ${mass} kg más que el de ${x}″. La potencia máxima aumenta ${watts} W.`,
      );
      const limit = width(hi);
      content =
        matrix([String(x), String(y)]) +
        answer(
          L(
            "Can I reuse the same mount?|旧支架可以通用吗？|Kann die Halterung bleiben?|Puis-je réutiliser le support ?|¿Puedo reutilizar el soporte?",
          ),
          L(
            `The mounting patterns differ. Verify both the hole spacing and load limit. A wall with less than ${limit} mm of clear width rules out the ${y}″ model even before allowing for cabling.|两款孔距不同。需同时核对孔距和承重。即便不计布线空间，净宽不足 ${limit} mm 的墙面也放不下 ${y} 英寸机型。|Die Lochbilder unterscheiden sich. Prüfen Sie Traglast und Abstände. Unter ${limit} mm Wandbreite passt das ${y}″-Modell selbst ohne Kabel nicht.|Les entraxes diffèrent. Vérifiez les trous et la charge. Sous ${limit} mm de largeur libre, le ${y}″ ne tient pas, même sans câbles.|Los patrones difieren. Compruebe orificios y carga. Con menos de ${limit} mm libres no cabe el modelo de ${y}″, incluso sin cables.`,
          ),
        );
      content += table(
        L(
          "Delivery clearance|搬运通道核对|Transportweg|Accès livraison|Acceso de entrega",
        ),
        [
          t("Size", "尺寸"),
          t("Packed dimensions", "包装尺寸") + " mm",
          L("Gross|毛重|Brutto|Poids brut|Peso bruto"),
        ],
        [lo, hi].map((v) => [
          pre + "/product/e-series?size=" + v[0] + "#specs",
          v[0] + "″",
          v[8],
          v[7] + " kg",
        ]),
      );
    } else {
      summary = L(
        "Choose a window display for a screen behind shop glass. For a unit exposed to weather, start with outdoor signage and confirm enclosure protection separately.|玻璃内侧展示可选橱窗屏。直接暴露在户外的设备应从户外标牌选型，并单独确认外壳防护。|Hinter Glas eignet sich ein Schaufensterdisplay. Bei Wetterkontakt wählen Sie ein Außengerät und prüfen den Gehäuseschutz.|Derrière la vitre, choisissez un écran vitrine. Pour un site exposé, étudiez un modèle extérieur et vérifiez la protection du boîtier.|Tras el cristal, elija una pantalla de escaparate. A la intemperie, evalúe un modelo exterior y confirme la protección de la carcasa.",
      );
      content =
        table(
          heading,
          [
            t("Products", "产品"),
            t("Size", "尺寸") + " (″)",
            t("Brightness", "亮度"),
            t("Resolution", "分辨率"),
          ],
          ids.map((id) => {
            const p = entry(id),
              field = (k) =>
                p.specs
                  .split("\n")
                  .find((l) => l.startsWith(k + "|"))
                  ?.split("|")[2] || "—";
            return [
              pre + "/product/" + id + "#specs",
              name(p),
              p.sizes,
              field("Brightness"),
              field("Resolution"),
            ];
          }),
        ) +
        ["window", "outdoor"]
          .map((k) => answer(...criteria[k].map(L)))
          .join("");
    }
    return {
      title: guideName(g),
      summary,
      photo: entry(ids[0]).image,
      content: `<p class="guideLead">${e(summary)}</p>${content}<nav class="guideLinks"><b>${L("Product specifications|参数来源|Produktdaten|Fiches techniques|Fichas técnicas")}</b>${ids.map((id) => a(pre + "/product/" + id + "#specs", e(name(entry(id))) + " ↗")).join("")}</nav>${btn(q + "?id=" + ids[0], request)}`,
    };
  };
  return {
    heading,
    directory: available.map((g) => [guideName(g), pre + guidePath(g)]),
    links,
    catalogTable,
    answer,
    matrix,
    sizing,
    find: (path) => available.find((g) => guidePath(g) === path),
    criteria: (k) =>
      Object.hasOwn(criteria, k) ? criteria[k].map(L) : undefined,
  };
}

export const tag = (k) => (k === "zh" ? "zh-CN" : k);
export function publicOrigin(env, url) {
  try {
    const u = new URL(env.SITE_ORIGIN);
    if (
      u.protocol === "https:" &&
      u.pathname === "/" &&
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash
    )
      return u.origin;
  } catch {}
  return url.origin;
}
export function robotRules(origin, training) {
  const rules =
    "Disallow: /admin\nDisallow: /zh/admin-preview\nDisallow: /api/\n";
  return (
    ["*", "OAI-SearchBot", ...(training === "deny" ? ["GPTBot"] : [])]
      .map(
        (b) =>
          "User-agent: " +
          b +
          "\n" +
          (b === "GPTBot" ? "Disallow: /\n" : rules),
      )
      .join("\n") +
    "\nSitemap: " +
    origin +
    "/sitemap.xml\n"
  );
}
// Build one set of eligible translations for HTML, metadata and XML.
export function variantsFor(path, options, record) {
  if (["/list", "/compare", "/saved", "/privacy-settings"].includes(path))
    return [];
  const pages = options.v3?.pages || {},
    lines = Object.entries(pages);
  const trans = lines.length
    ? lines.filter(([k, v]) => v.on && route(k.split("/")[1]) === path)
    : [];
  const policy =
    ["/privacy", "/cookies"].includes(path) &&
    lines.some(([k, v]) => v.on && k.endsWith(path));
  const redirects = options.v3?.redirects || [];
  return langs.flatMap((code) => {
    const key = prefix(code) + path,
      href = actual(key, options);
    if (
      options.seoPages?.[key]?.noindex ||
      redirects.some(([from]) => from === key || from === href)
    )
      return [];
    if (path.startsWith("/page/")) {
      const custom = options.standalone?.find(
        (p) => p.on && "/page/" + p.slug === path,
      );
      if (!custom?.words[code]?.title || !custom.words[code]?.body) return [];
    }
    if (record && code !== "en" && !(code === "zh" ? record.zh : record[code]))
      return [];
    if (trans.length && !trans.some(([k]) => k.startsWith(code + "/")))
      return [];
    if (policy && !pages[code + path]?.on) return [];
    return [{ code, href }];
  });
}
export function alternates(list) {
  if (!list.length) return [];
  return [
    ...list.map((x) => [tag(x.code), x.href]),
    ["x-default", (list.find((x) => x.code === "en") || list[0]).href],
  ];
}
export function sitemap(origin, paths, options, products, posts, e) {
  const records = new Map([
    ...products.map((p) => ["/product/" + p.id, p]),
    ...posts.map((p) => [postPath(p), p]),
  ]);
  return (
    `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">` +
    [...new Set(paths)]
      .filter(
        (path) =>
          (path !== "/articles" || posts.some((p) => p.channel !== "news")) &&
          (path !== "/news" || posts.some((p) => p.channel === "news")),
      )
      .map((path) => {
        const record = records.get(path),
          list = variantsFor(path, options, record);
        const alt = alternates(list)
          .map(
            ([code, href]) =>
              `<xhtml:link rel="alternate" hreflang="${code}" href="${e(origin + href)}"/>`,
          )
          .join("");
        const images = [
          ...new Set(
            [record?.image, ...(record?.gallery || [])].filter(Boolean),
          ),
        ]
          .map(
            (url) =>
              `<image:image><image:loc>${e(origin + url)}</image:loc></image:image>`,
          )
          .join("");
        return list
          .map(
            ({ href }) =>
              `<url><loc>${e(origin + href)}</loc>${alt}${images}</url>`,
          )
          .join("");
      })
      .join("") +
    "</urlset>"
  );
}
function compact(text, n = 170) {
  const s = text.replace(/[#*_]/g, "").replace(/\s+/g, " ").trim();
  if (s.length <= n) return s;
  return (
    Array.from(s)
      .slice(0, n - 1)
      .join("")
      .replace(/\s\S{0,18}$/, "") + "…"
  );
}
export function metadata({
  code,
  path,
  record,
  group,
  desc,
  title,
  meta,
  guide,
  t,
  extra3,
}) {
  const L = localize(code);
  let heading = title,
    detail = desc;
  const directory = {
    "/products":
      "Commercial display catalog|商用显示产品目录|Katalog für professionelle Displays|Catalogue d’écrans professionnels|Catálogo de pantallas comerciales",
    "/resources":
      "Commercial display buying guides|商用显示选型指南|Kaufberatung für professionelle Displays|Guides d’achat d’écrans professionnels|Guías de compra de pantallas comerciales",
    "/solutions":
      "Commercial displays by industry|商用显示行业解决方案|Displaylösungen nach Branche|Écrans professionnels par secteur|Pantallas comerciales por sector",
    "/quote":
      "Request a commercial display quote|商用显示项目询价|Angebot für professionelle Displays anfordern|Demander un devis pour un écran professionnel|Solicitar presupuesto para pantallas comerciales",
    "/downloads":
      "Display datasheets and catalogs|商显规格书与产品目录|Display-Datenblätter und Kataloge|Fiches techniques et catalogues d’écrans|Fichas técnicas y catálogos de pantallas",
  };
  if (directory[path]) heading = L(directory[path]);
  if (path.startsWith("/product/") && record) {
    const sizes = record.sizes.split(/,\s*/).filter(Boolean);
    sizes.sort((a, b) => Number(a) - Number(b));
    const range =
      sizes.length > 1
        ? sizes[0] + "–" + sizes.at(-1) + "″"
        : sizes.length
          ? sizes[0] + "″"
          : "";
    const facts = specs(record, t)
      .slice(0, 2)
      .map((x) => x.value);
    if (record.id === "e-series")
      heading += " · " + (facts[0] === "3840 × 2160" ? "4K " : "") + group;
    if (range && !heading.includes(range) && heading.length + range.length < 60)
      heading += " · " + range;
    detail = ["Dinbye " + title, range, ...facts, desc]
      .filter(Boolean)
      .join(" · ");
  } else if (path.startsWith("/products/")) {
    detail = title + " — " + (guide.criteria(path.split("/")[2])?.[1] || desc);
  } else if (path.startsWith("/solutions/")) {
    heading =
      title +
      " · " +
      L(
        "Display solutions|显示方案|Displaylösungen|Solutions d’affichage|Soluciones de visualización",
      );
    detail = title + " — " + desc;
  } else if (["/compare", "/list"].includes(path)) {
    detail = title + " — " + desc;
  } else if (directory[path] || extra3.body) {
    // Use only text already visible in static content, never query parameters or form data.
    const intro = extra3.body
      ?.match(/<p>(.*?)<\/p>/s)?.[1]
      ?.replace(/<[^>]*>/g, "")
      .replaceAll("&amp;", "&")
      .replaceAll("&#39;", "'")
      .replaceAll("&quot;", '"');
    const context =
      path === "/quote"
        ? L(
            "Send your display model, quantity, installation details and target size for a project quote, sample or meeting.|提交型号、数量、安装条件与目标尺寸，获取项目报价、申请样品或预约会议。|Senden Sie Modell, Menge, Montageort und Größe für ein Angebot, Muster oder Gespräch.|Précisez modèle, quantité, installation et taille pour un devis, un échantillon ou un rendez-vous.|Indique modelo, cantidad, montaje y tamaño para solicitar presupuesto, muestra o reunión.",
          )
        : path === "/resources"
          ? L(
              "Compare VESA patterns, plan access for delivery and choose signage for a shop window or an outdoor site.|对比安装孔距，规划搬运路线，了解橱窗和户外标牌选型。|Vergleichen Sie Lochbilder, planen Sie den Zugang und wählen Sie Schaufenster- oder Außendisplays.|Comparez les entraxes, préparez la livraison et choisissez un écran de vitrine ou extérieur.|Compare patrones, planifique la entrega y elija pantallas de escaparate o exterior.",
            )
          : path === "/solutions"
            ? L(
                "Plan displays for classrooms, meeting rooms, retail, healthcare, hospitality, transport and public spaces.|为教室、会议室、零售、医疗、酒店、交通和公共空间规划显示方案。|Planung für Schulen, Konferenzräume, Handel, Kliniken, Hotels und Verkehr.|Écoles, salles de réunion, commerces, hôpitaux, hôtels et transports.|Escuelas, salas de reuniones, comercios, hospitales, hoteles y transporte.",
              )
            : intro ||
              [
                t("Interactive Displays", "交互平板"),
                t("Digital Signage", "数字标牌"),
                t("Video Walls & LED", "拼接屏与 LED"),
              ].join(" · ");
    detail = "Dinbye " + heading + " — " + context;
  }
  return {
    docTitle:
      meta.title ||
      (heading.includes("Dinbye") ? heading : heading + " | Dinbye"),
    summary: meta.desc || compact(meta.answer || detail),
  };
}
export function graph({
  canonical,
  origin,
  lang,
  home,
  s,
  options,
  title,
  summary,
  photo,
  path,
  record,
  group,
  t,
  trail,
  items,
}) {
  const url = (key) => origin + actual(key, options),
    org = { "@id": origin + "/#organization" },
    site = { "@id": origin + "/#website" },
    web = { "@id": canonical + "#page" };
  const page = {
    ...web,
    "@type": items ? "CollectionPage" : "WebPage",
    url: canonical,
    name: title,
    description: summary,
    inLanguage: lang,
    isPartOf: site,
  };
  const nodes = [
    {
      ...org,
      "@type": "Organization",
      name: "Dinbye",
      url: url("/"),
      logo: origin + (s.logo || "/mark.svg"),
      ...(s.email ? { email: s.email } : {}),
      ...(s.phone ? { telephone: s.phone } : {}),
      ...(options.visual?.social?.links?.some((x) => !x.hidden)
        ? {
            sameAs: options.visual.social.links
              .filter((x) => !x.hidden)
              .map((x) => x.url),
          }
        : {}),
      ...(options.showcase?.operator
        ? { legalName: options.showcase.operator }
        : {}),
    },
    {
      ...site,
      "@type": "WebSite",
      name: "Dinbye",
      publisher: org,
      url: url("/"),
    },
    page,
  ];
  if (path !== "/") {
    page.breadcrumb = { "@id": canonical + "#breadcrumbs" };
    nodes.push({
      ...page.breadcrumb,
      "@type": "BreadcrumbList",
      itemListElement: [["Dinbye", home], ...trail, [title, null]].map(
        ([name, key], i) => ({
          "@type": "ListItem",
          position: i + 1,
          name,
          item: key ? url(key) : canonical,
        }),
      ),
    });
  }
  let entity;
  if (path.startsWith("/product/")) {
    const props = specs(record, t);
    if (record.sizes)
      props.unshift({ name: t("Size", "尺寸") + " (″)", value: record.sizes });
    entity = {
      "@type": "Product",
      name: title,
      category: group,
      brand: { "@type": "Brand", name: "Dinbye" },
      image: [...new Set([photo, ...(record.gallery || [])])].map(
        (p) => origin + p,
      ),
      description: summary,
      additionalProperty: props.map((x) => ({
        "@type": "PropertyValue",
        ...x,
      })),
    };
  } else if (
    path.startsWith("/resources/") ||
    path.startsWith("/news/") ||
    path.startsWith("/guides/")
  ) {
    entity = {
      "@type": path.startsWith("/news/") ? "NewsArticle" : "Article",
      ...(record?.publishAt || record?.date
        ? { datePublished: record.publishAt || record.date }
        : {}),
      ...(record?.author
        ? { author: { "@type": "Person", name: record.author } }
        : {}),
      ...(record?.updated ? { dateModified: record.updated } : {}),
      ...(record?.topic ? { articleSection: record.topic } : {}),
      ...(record?.source ? { citation: record.source } : {}),
      headline: title,
      image: origin + photo,
      description: summary,
      inLanguage: lang,
      publisher: org,
    };
  } else if (items?.length) {
    entity = {
      "@type": "ItemList",
      itemListElement: items.map(([name, key], i) => ({
        "@type": "ListItem",
        name,
        url: url(key),
        position: i + 1,
      })),
    };
  }
  if (entity) {
    page.mainEntity = { "@id": canonical + "#main" };
    nodes.push({
      ...page.mainEntity,
      ...entity,
      url: canonical,
      mainEntityOfPage: web,
    });
  }
  return { "@context": "https://schema.org", "@graph": nodes };
}
