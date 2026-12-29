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
// Only characteristics named in the catalog. Confirmation questions are not specs.
const gearChecks = {
  "accessory-0": [
    "Screen sharing|投屏方式|Bildübertragung|Partage d’écran|Transmisión de pantalla",
    "Wireless|无线|Drahtlos|Sans fil|Inalámbrica",
    "Which laptop ports, operating systems and receivers are supported? Can guests present without installing software?|支持哪些电脑端口、操作系统和接收器？访客能否免安装投屏？|Welche Anschlüsse, Betriebssysteme und Empfänger werden unterstützt? Können Gäste ohne Installation präsentieren?|Quels ports, systèmes et récepteurs sont compatibles ? Un invité peut-il présenter sans installer de logiciel ?|¿Qué puertos, sistemas y receptores admite? ¿Los invitados pueden presentar sin instalar software?",
  ],
  "accessory-1": [
    "Input device|输入设备|Eingabegerät|Périphérique de saisie|Dispositivo de entrada",
    "Smart pen|智能笔|Digitalstift|Stylet intelligent|Lápiz inteligente",
    "Does the pen work with the exact panel model and writing app? Does it need pairing or charging?|这款笔是否适配指定平板型号和书写软件？是否需要配对或充电？|Passt der Stift zum Displaymodell und zur Schreib-App? Muss er gekoppelt oder geladen werden?|Le stylet fonctionne-t-il avec ce modèle et cette application ? Faut-il le jumeler ou le charger ?|¿Funciona con este modelo de pantalla y la aplicación de escritura? ¿Requiere vinculación o carga?",
  ],
  "accessory-2": [
    "Pickup pattern|拾音指向性|Richtcharakteristik|Directivité|Patrón polar",
    "Omnidirectional|全向|Kugel|Omnidirectionnelle|Omnidireccional",
    "How far is the farthest seat from the microphone? Check pickup range and the connection to the meeting computer.|最远的座位离麦克风有多远？请核对拾音距离以及与会议电脑的连接方式。|Wie weit ist der entfernteste Platz vom Mikrofon entfernt? Reichweite und Anschluss am Rechner prüfen.|À quelle distance se trouve le siège le plus éloigné du micro ? Vérifiez la portée et la connexion à l’ordinateur.|¿A qué distancia del micrófono queda el asiento más alejado? Compruebe el alcance y la conexión al ordenador.",
  ],
  "accessory-3": [
    "Video resolution|视频分辨率|Videoauflösung|Résolution vidéo|Resolución de vídeo",
    "1080p|1080p|1080p|1080p|1080p",
    "Will the camera frame both ends of the table? Confirm the field of view, frame rate and host connection.|镜头能否拍到会议桌两端？请核对视场角、帧率和主机接口。|Sind beide Tischenden im Bild? Blickwinkel, Bildrate und Anschluss prüfen.|Les deux bouts de la table sont-ils dans le cadre ? Vérifiez l’angle de vue, la cadence et la connectique.|¿Se ven ambos extremos de la mesa? Confirme el ángulo de visión, los fotogramas por segundo y la conexión.",
  ],
  "accessory-4": [
    "Stand design|支架形式|Bauform|Type de support|Diseño del soporte",
    "A-frame mobile floor stand|人字形落地移动支架|Mobiler A-Ständer|Pied mobile en A|Soporte móvil de suelo en A",
    "Will the assembled stand clear the narrowest doorway? Ask for the overall width, height, load limit and mounting pattern.|装好屏幕后能否通过最窄的门？请确认整机宽高、额定承重和安装孔距。|Passt der Aufbau durch die engste Tür? Gesamtbreite, Höhe, Traglast und Lochbild erfragen.|L’ensemble passe-t-il par la porte la plus étroite ? Demandez les dimensions, la charge admissible et les entraxes.|¿Cabe el conjunto por la puerta más estrecha? Confirme el ancho, la altura, la carga admisible y el patrón de montaje.",
  ],
  "accessory-5": [
    "Base design|底座形式|Sockelform|Forme du socle|Forma de la base",
    "K-shaped base for a touch terminal|触控一体机 K 型底座|K-Fuß für Touchterminal|Socle en K pour borne tactile|Base en K para terminal táctil",
    "Does the base match the terminal? Request a dimensioned drawing showing the footprint, attachment points and cable exits.|底座是否适配这台触控一体机？请索取标明占地尺寸、固定点和出线位置的尺寸图。|Passt der Fuß zum Terminal? Maßzeichnung mit Stellfläche, Befestigung und Kabelauslässen anfordern.|Le socle convient-il à la borne ? Demandez un plan coté avec emprise au sol, fixations et sorties de câbles.|¿Es compatible con el terminal? Pida un plano con las dimensiones de la base, los anclajes y las salidas de cables.",
  ],
  "accessory-6": [
    "Screen arrangement|屏幕布局|Bildschirmanordnung|Disposition des écrans|Disposición de las pantallas",
    "Two screens, front and rear|双屏，前后布置|Zwei Displays, vorne und hinten|Deux écrans, avant et arrière|Dos pantallas, frontal y posterior",
    "Can the site support both screens and the mounting hardware? Have the installer verify the structure, fixings and total load.|现场是否适合安装两块屏幕及吊装组件？请安装方核验建筑结构、固定方式与总荷载。|Ist die Montage beider Displays möglich? Tragwerk, Befestigung und Gesamtlast vom Fachbetrieb prüfen lassen.|Le site convient-il aux deux écrans et au support ? Faites vérifier la structure, les fixations et la charge totale par l’installateur.|¿Admite la estructura las dos pantallas y el soporte? Pida al instalador que verifique la estructura, los anclajes y la carga total.",
  ],
  "accessory-7": [
    "Stand design|支架形式|Bauform|Type de support|Diseño del soporte",
    "T-base mobile floor stand|T 型落地移动支架|Mobiler Ständer mit T-Fuß|Pied mobile en T|Soporte móvil de suelo en T",
    "How far does the base extend into the aisle? Check base depth, screen centre height, mounting pattern and load limit.|底座会占用多少通道空间？请核对底座深度、屏幕中心高度、安装孔距及额定承重。|Wie weit ragt der Fuß in den Gang? Tiefe, Bildschirmmitte, Lochbild und Traglast prüfen.|Le pied empiète-t-il sur le passage ? Vérifiez la profondeur, la hauteur du centre de l’écran, les entraxes et la charge admissible.|¿Cuánto sobresale la base hacia el pasillo? Confirme su fondo, la altura del centro de la pantalla, los orificios y la carga admisible.",
  ],
};
const gearFact = (p, L) => p?.group === "gear" && Object.hasOwn(gearChecks, p.id)
  ? gearChecks[p.id].map(L) : null;

const comparisons = [
  ["conference-accessories", ["accessory-0", "accessory-1", "accessory-2", "accessory-3"]],
  ["display-stand-or-ceiling-mount", ["accessory-4", "accessory-5", "accessory-6", "accessory-7"]],
  ["v100-65-vs-75", ["e-series"], 65, 75],
  ["v100-86-vs-98", ["e-series"], 86, 98],
  ["kiosk-a-vs-b", ["a-kiosk", "b-kiosk"]],
  ["lcd-wall-vs-led", ["lcd-wall", "module"]],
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
          (!Object.hasOwn(gearChecks, id) || p.group === "gear") &&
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
  const confirmLabel = L("Check before ordering|下单前核对|Vor der Bestellung prüfen|À vérifier avant commande|Antes de hacer el pedido");
  const accessory = (p) => {
    const info = gearFact(p, L);
    if (!info || p.specs.trim()) return "";
    const [key, value, check] = info;
    return `<div class="spec" id="specs"><h2>${e(t("Specifications","产品规格"))}</h2><table><tr><th scope="row">${e(key)}</th><td>${e(value)}</td></tr></table><p><strong>${e(confirmLabel)}</strong></p><p>${e(check)}</p><p>${a(q + "?id=" + p.id, request + " ↗")}</p></div>`;
  };
  const guideName = ([slug, , x, y]) =>
    slug === "conference-accessories"
      ? L("Which meeting room accessories do you need?|会议室需要哪些配件？|Welches Zubehör braucht ein Konferenzraum?|Quels accessoires choisir pour une salle de réunion ?|¿Qué accesorios necesita una sala de reuniones?")
      : slug === "display-stand-or-ceiling-mount"
      ? L("Mobile display stand or dual-screen ceiling mount?|移动支架还是双屏吊架？|Mobiler Ständer oder Deckenhalterung für zwei Displays?|Pied mobile ou support de plafond pour deux écrans ?|¿Soporte móvil o de techo para dos pantallas?")
      : slug === "kiosk-a-vs-b"
      ? L("A vs B Series self-service kiosks: which screen size fits?|A 系列与 B 系列自助终端怎么选？|Kiosk der A- oder B-Serie: Welche Größe passt?|Bornes A et B : quelle taille choisir ?|Quioscos A y B: ¿qué tamaño elegir?")
      : slug === "lcd-wall-vs-led"
      ? L("LCD video wall or modular LED? Seams and pixel pitch|LCD 拼接屏和模组化 LED 怎么选？拼缝与点间距|LCD-Videowand oder LED-Module? Fugen und Pixelabstand|Mur LCD ou LED modulaire ? Joints et pas de pixel|¿Videowall LCD o LED modular? Juntas y paso de píxel")
      : x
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

    } else if (slug === "conference-accessories" || slug === "display-stand-or-ceiling-mount") {
      const meeting = slug === "conference-accessories";
      summary = meeting
        ? L("For guest presentations, start with the laptop and receiver. For hybrid meetings, check what remote participants can hear and see from the farthest seat.|访客演示先核对电脑与接收器。混合会议还要测试远端参会者能否看清、听清坐在会议桌最远端的人。|Für Gastvorträge zuerst Laptop und Empfänger prüfen. Bei hybriden Meetings testen, ob entfernte Teilnehmer auch den hintersten Platz gut sehen und hören.|Pour les présentations, vérifiez le portable et le récepteur. En réunion hybride, testez le son et l’image de la place la plus éloignée depuis un poste distant.|Para presentar, compruebe el portátil y el receptor. En reuniones híbridas, compruebe desde otra sala si se ve y se oye a quien ocupa el asiento más alejado.")
        : L("Compare A-frame and T-base stands for a shared display. For two screens facing opposite directions, review a ceiling mount with your installer.|屏幕需跨会议室移动时，先比较人字形和 T 型移动支架。若两块屏幕需要分别朝向前后，请与安装方评估双屏吊架。|Für mobile Displays A- und T-Ständer vergleichen. Bei zwei entgegengesetzten Blickrichtungen eine Deckenhalterung mit dem Fachbetrieb prüfen.|Comparez les pieds en A et en T pour un écran mobile. Pour deux écrans dos à dos, étudiez une fixation au plafond avec votre installateur.|Compare los soportes en A y en T para mover una pantalla. Si dos pantallas miran en sentidos opuestos, consulte al instalador sobre el montaje en techo.");
      content = table(
        meeting
          ? L("Meeting room checklist|会议室配件核对表|Checkliste für den Konferenzraum|Équipement de salle de réunion|Equipo para la sala de reuniones")
          : L("Stand and mount checklist|支架与底座核对表|Checkliste für Halterungen|Comparatif des supports|Comparativa de soportes"),
        [t("Products", "产品"), L("Design|产品特点|Bauart|Conception|Diseño"), confirmLabel],
        ids.map((id) => {
          const p = entry(id), [, value, check] = gearChecks[id].map(L);
          return [pre + "/product/" + id + "#specs", name(p), value, check];
        }),
      ) + (meeting
        ? answer(
            L("How can a guest test screen sharing?|如何测试访客投屏？|Wie testen Gäste die Bildschirmübertragung?|Comment tester le partage pour un invité ?|¿Cómo probar la presentación de un invitado?"),
            L("Try a visitor’s laptop with its usual security settings. Share slides, play a clip with sound, then switch presenters. Note any driver prompts and whether the meeting app shares the audio.|用访客电脑的日常安全设置打开演示文稿，播放一段有声视频，再换人投屏。记录是否提示安装驱动，以及会议软件能否同步分享声音。|Mit den üblichen Sicherheitseinstellungen Folien und ein Video mit Ton zeigen. Dann den Vortragenden wechseln. Treiberabfragen und Tonübertragung in der Konferenz-App notieren.|Sur le portable d’un invité, gardez les réglages de sécurité habituels. Partagez des diapositives puis une vidéo sonore. Changez de présentateur et notez les demandes de pilotes et le son reçu.|Con la configuración habitual de seguridad, comparta diapositivas y un vídeo con sonido. Cambie de ponente y anote si se necesitan controladores y si se recibe el audio."),
          ) + answer(
            L("How do I test the far seats?|如何测试远端座位？|Wie prüfe ich die hinteren Plätze?|Comment tester les places éloignées ?|¿Cómo probar los asientos más alejados?"),
            L("Join the call from a second room. Ask people at both ends of the table to speak in turn and point to a note on the board. Record where speech becomes unclear or faces leave the frame. Send the seating sketch and distances with your enquiry.|从另一个房间加入会议，请桌子两端的人依次发言，并指向白板上的批注。标出听不清或人脸出画的位置，询价时附座位草图和距离。|Aus einem zweiten Raum teilnehmen. Personen an beiden Tischenden sprechen nacheinander und zeigen auf eine Notiz. Unklare Stimmen und fehlende Gesichter im Sitzplan markieren. Den Plan mit Abständen mitsenden.|Depuis une autre pièce, demandez aux personnes aux deux bouts de la table de parler à tour de rôle et de montrer une note. Indiquez sur un croquis les voix peu audibles et les visages hors champ. Joignez les distances.|Conéctese desde otra sala. Pida a las personas de ambos extremos que hablen por turnos y señalen una nota. Marque en un plano dónde se pierde claridad o se corta la imagen e incluya las distancias."),
          )
        : answer(
            L("How do I compare two mobile stands?|两种移动支架怎么比较？|Wie vergleiche ich zwei mobile Ständer?|Comment comparer deux pieds mobiles ?|¿Cómo comparar dos soportes móviles?"),
            L("Mark each base outline on the floor with tape. Check chair clearance and the turn into the next room. Compare the assembled dimensions with the narrowest doorway. Ask for the approved screen weight and mounting pattern for each stand.|用胶带在地面标出两种底座的轮廓，检查座椅空间和转入隔壁房间时的余量。将安装屏幕后的外形尺寸与最窄门洞比较，分别索取支架允许的屏幕重量和安装孔距。|Beide Grundflächen abkleben. Platz für Stühle und die Kurve zum nächsten Raum prüfen. Gesamtmaße mit der engsten Tür vergleichen. Zulässiges Displaygewicht und Lochbild je Ständer erfragen.|Marquez les deux bases au sol avec du ruban. Vérifiez le recul des chaises et le virage vers la pièce voisine. Comparez les dimensions montées à la porte la plus étroite. Demandez la charge admissible et les entraxes.|Marque ambas bases en el suelo con cinta. Compruebe las sillas y el giro hacia la sala siguiente. Compare las medidas del conjunto con la puerta más estrecha y pida el peso admitido y los orificios de cada modelo."),
          ) + answer(
            L("What should a two-screen enquiry include?|双屏吊装询价要提供什么？|Welche Angaben braucht eine Anfrage für zwei Displays?|Que préciser pour deux écrans suspendus ?|¿Qué indicar para dos pantallas suspendidas?"),
            L("List each screen’s model, weight without its tabletop base, and horizontal and vertical mounting hole spacing. Mark both viewing directions and the desired height on a side view. Ask the installer to assess the complete assembly before ordering.|逐台列出型号、去掉桌面底座后的重量及横纵安装孔距。在侧视图上标注两个观看方向和期望高度。下单前请安装方评估完整的吊装方案。|Je Display Modell, Gewicht ohne Tischfuß sowie horizontale und vertikale Lochabstände angeben. Blickrichtungen und Höhe in einer Seitenansicht markieren. Vor Bestellung die gesamte Konstruktion fachlich prüfen lassen.|Indiquez le modèle, le poids sans pied et les entraxes de chaque écran. Sur une vue de côté, marquez les deux orientations et la hauteur souhaitée. Faites valider l’ensemble par l’installateur avant la commande.|Indique el modelo, el peso sin peana y las distancias horizontal y vertical entre orificios de cada pantalla. Marque ambas orientaciones y la altura en una vista lateral. Pida al instalador que revise el conjunto antes del pedido."),
          ));
    } else if (slug === "kiosk-a-vs-b" || slug === "lcd-wall-vs-led") {
      const kiosk = slug === "kiosk-a-vs-b";
      const [first, second] = ids.map(entry);
      const field = (p, key) => p.specs.split("\n").find(line => line.startsWith(key + "|"))?.split("|")[2] || "—";
      const sizes = p => p.sizes.split(",").map(v=>v.trim()).filter(Boolean).map(v=>v+"″").join(", ") || "—";
      summary = kiosk ? L(
        "For a check-in kiosk, start with the A Series for a compact screen or the B Series for a larger interface. Test whether the user can reach the highest control and collect a receipt without moving away from the screen.|签到机需要小屏时先看 A 系列，需要更大操作界面时先看 B 系列。请实际测试用户能否触及最上方按钮，以及能否站在屏幕前取走小票。|Für kompakte Check-in-Terminals eignet sich die A-Serie, für größere Bedienflächen die B-Serie. Prüfen Sie die Reichweite der obersten Taste und der Belegausgabe.|Pour une borne compacte, examinez la série A. Pour une interface plus grande, examinez la série B. Testez l’accès au bouton le plus haut et au reçu depuis la même position.|Para una pantalla compacta de registro, consulte la serie A. Para una interfaz más grande, consulte la B. Compruebe el alcance del botón superior y de la salida del recibo."
      ) : L(
        "Choose an LCD video wall when the content fits a grid of panels. Consider modular LED if a seam would cross text or faces. Compare both at the nearest viewing position using the smallest text in the actual content.|素材适合按屏幕分格时，可选 LCD 拼接墙。拼缝会穿过文字或人脸时，可考虑模组化 LED。用实际内容中最小的文字，在最近观看点比较两种方案。|LCD eignet sich für Inhalte im Panelraster. Prüfen Sie modulare LEDs, wenn Fugen durch Text oder Gesichter laufen. Vergleichen Sie die kleinste Schrift am nächsten Betrachtungspunkt.|Préférez le LCD pour un contenu organisé en grille. Envisagez les modules LED si les raccords traversent des mots ou des visages. Testez les plus petits caractères à la distance minimale.|Elija LCD si el contenido encaja en una cuadrícula. Considere LED modular si las juntas cruzan texto o rostros. Compare el texto más pequeño desde el punto más cercano."
      );
      if (kiosk && first.sizes && second.sizes) {
        const a=sizes(first), b=sizes(second);
        const counts=L("A Series sizes|A 系列尺寸|Größen der A-Serie|Tailles de la série A|Tamaños de la serie A")+" — "+a+". "+
          L("B Series sizes|B 系列尺寸|Größen der B-Serie|Tailles de la série B|Tamaños de la serie B")+" — "+b+". ";
        summary=counts+summary;
      }
      const headings = kiosk
        ? [t("Size","尺寸"),t("Brightness","亮度"),L("Platform|平台|Plattform|Plateforme|Plataforma")]
        : [L("Panel size or module dimensions|面板或模组尺寸|Panel- oder Modulgröße|Taille du panneau ou du module|Tamaño del panel o del módulo"),L("LCD seam|液晶拼缝|LCD-Fuge|Joint LCD|Junta LCD"),L("LED pixel pitch|LED 点间距|LED-Pixelabstand|Pas de pixel LED|Paso de píxel LED")];
      const caption=kiosk ? L("Screen and platform options|屏幕与平台选项|Bildschirm und Plattform|Écrans et plateformes|Pantallas y plataformas")
        : L("Panel and module specifications|面板与模组规格|Panel- und Moduldaten|Caractéristiques des panneaux et modules|Especificaciones de paneles y módulos");
      content = table(caption,[t("Products","产品"), ...headings],
        [first,second].map(p=>[
          pre+"/product/"+p.id+(p.specs?"#specs":""),name(p),
          ...(kiosk ? [sizes(p),field(p,"Brightness"),field(p,"Platform / I/O")]
            : [p===first?sizes(p):field(p,"Configuration"),field(p,"Seam"),field(p,"Pixel pitch")])
        ]));
      content += answer(...criteria[kiosk?"kiosks":"walls"].map(L));
      content += answer(
        L("What should I test before ordering?|下单前应测试什么？|Was sollte ich vor der Bestellung testen?|Que tester avant de commander ?|¿Qué debo probar antes del pedido?"),
        kiosk ? L(
          "Run a complete check-in with the intended scanner and printer. Try a failed scan, a second language and the longest name your form accepts. Check that staff can replace the paper after installation.|使用预定的扫码器和打印机跑完一次签到。测试扫码失败、切换语言和最长姓名输入，并检查安装后能否顺利换纸。|Testen Sie mit Scanner und Drucker einen vollständigen Check-in, einen Lesefehler, Sprachwechsel und lange Namen. Prüfen Sie den Papierwechsel am Einbauort.|Simulez une arrivée avec le lecteur et l’imprimante prévus. Testez un échec de lecture, une autre langue et un nom long. Vérifiez l’accès au papier après installation.|Simule el registro con el lector y la impresora previstos. Pruebe una lectura fallida, un segundo idioma y un nombre largo. Compruebe el acceso al papel tras instalar el equipo."
        ) : L(
          "Display the actual dashboard at its intended scale. For LCD, move a label across a panel joint. For LED, inspect thin lines and small numbers at the proposed pixel pitch. A seam width and a pixel pitch measure different things.|按照实际比例显示看板。LCD 屏要测试标签横跨拼缝的效果，LED 屏要在拟选点间距下检查细线和小数字。拼缝宽度与像素间距不能直接比较。|Testen Sie das Dashboard in Originalgröße. Schieben Sie bei LCD Text über eine Fuge. Prüfen Sie bei LED feine Linien und Zahlen. Fugenbreite und Pixelabstand sind unterschiedliche Maße.|Affichez le tableau de bord à l’échelle prévue. Placez un mot sur un joint LCD. Sur LED, contrôlez les lignes fines et les chiffres. La largeur du joint et le pas de pixel mesurent deux choses différentes.|Pruebe el panel a escala real. En LCD, coloque una etiqueta sobre una junta. En LED, revise líneas finas y cifras pequeñas. El ancho de junta y el paso de píxel miden cosas diferentes."
        )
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
      content: `<p class="guideLead">${e(summary)}</p>${content}<nav class="guideLinks"><b>${L("Product specifications|参数来源|Produktdaten|Fiches techniques|Fichas técnicas")}</b>${ids.map((id) => a(pre + "/product/" + id + "#specs", e(name(entry(id))) + " ↗")).join("")}</nav>${btn(ids.length > 1 ? q : q + "?id=" + ids[0], request)}`,
    };
  };
  return {
    heading,
    directory: available.map((g) => [guideName(g), pre + guidePath(g)]),
    links,
    accessory,
    accessoryProperty: (p, html) => {
      if (!p || p.specs?.trim()) return;
      const info = gearFact(p, L);
      if (info && html.includes('<th scope="row">' + e(info[0]) + '</th><td>' + e(info[1]) + '</td>'))
        return { name: info[0], value: info[1] };
    },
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
  // Consolidate only the public Dinbye aliases. Keep previews and local hosts isolated.
  return ["dinbyedisplay.com","www.dinbyedisplay.com","dinbye-disaply-web.pages.dev"].includes(url.hostname)
    ? "https://www.dinbyedisplay.com" : url.origin;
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
  if (path === "/") {
    detail = L("Compare Dinbye interactive flat panels for classrooms and meeting rooms, digital signage for retail, self-service kiosks and video walls. Check sizes and request a quote.|浏览 Dinbye 教室和会议室交互平板、零售数字标牌、自助终端和拼接屏。对比尺寸与安装参数，按项目申请报价。|Vergleichen Sie interaktive Dinbye-Displays für Schule und Konferenzraum, Digital Signage, Kioske und Videowände. Prüfen Sie die Maße und fordern Sie ein Angebot an.|Comparez les écrans interactifs Dinbye pour les salles de classe et de réunion, l’affichage dynamique, les bornes et les murs d’images. Demandez un devis.|Compare paneles interactivos Dinbye para aulas y reuniones, cartelería digital, quioscos y videowalls. Consulte las medidas y solicite presupuesto.");
  }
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
    if (range && !heading.includes(range) && !(sizes.length === 1 && heading.includes(range.slice(0,-1)+"-inch")) && heading.length + range.length < 60)
      heading += " · " + range;
    const headlineFacts = specs(record,t).filter(x=>x.value.length<=52).slice(0,2)
      .map(x=>x.name+" "+x.value);
    const gear = !record.specs.trim() && gearFact(record, L);
    const snippet = gear && ["fr", "de", "es"].includes(code) ? gear[2] : desc;
    detail = ["Dinbye " + title, range, ...headlineFacts, snippet]
      .filter(Boolean)
      .join(" · ");
  } else if (path.startsWith("/products/")) {
    const category=path.split("/")[2];
    const copy = {
      panels:["Interactive Flat Panels for Classrooms & Meeting Rooms","Compare interactive flat panels and smart blackboards by size, resolution and brightness. Check V100 mounting dimensions, power and weight."],
      signage:["Commercial Digital Signage Displays","Compare wall-mounted signage, freestanding digital posters and ultra-wide bar displays by screen size, resolution and brightness."],
      kiosks:["Self-Service Kiosks for Check-In & Ordering","Compare Dinbye A and B Series kiosk screen sizes and platforms. Plan scanner, printer and payment terminal integration before requesting a quote."],
      walls:["LCD Video Walls & LED Displays","Compare LCD video wall seams and LED pixel pitch. Explore LED modules, presentation displays and digital posters for your installation."],
      touch:["Touch Screen PCs & Interactive Terminals","Compare capacitive and infrared touch PCs, touch totems and consoles by size and platform for your application."],
      window:["High-Brightness Storefront Window Displays","Compare single- and double-sided window displays, portrait and landscape formats, and brightness options for retail windows."],
      outdoor:["Outdoor Digital Signage Displays","Compare canopy displays, wall-mounted screens and freestanding outdoor signage by size and brightness. Confirm ventilation and weather protection."],
      gear:["Commercial Display Accessories & Mounts","Find OPS computers, media players, stands and mounts. Check display compatibility, mounting patterns and connection requirements."],
    };
    if (code==="en" && Object.hasOwn(copy,category)) [heading,detail]=copy[category];
    else detail = title + " — " + (guide.criteria(category)?.[1] || desc);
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
  fallbackFact,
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
    publisher: org,
    primaryImageOfPage: {"@type":"ImageObject", contentUrl:origin+photo},
    ...(path==="/about" || path==="/contact" ? {about:org} : {}),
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
      contactPoint: {
        "@type":"ContactPoint",
        contactType:"sales",
        url:url("/contact"),
        ...(s.email?{email:s.email}:{}),
        ...(s.phone?{telephone:s.phone}:{}),
      },
      ...(options.showcase?.operator
        ? { legalName: options.showcase.operator }
        : {}),
    },
    {
      ...site,
      "@type": "WebSite",
      name: "Dinbye",
      publisher: org,
      inLanguage: langs.map(tag),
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
    if (!props.length && fallbackFact) props.push(fallbackFact);
    if (record.sizes)
      props.unshift({ name: t("Size", "尺寸") + " (″)", value: record.sizes });
    entity = {
      "@type": "Product",
      name: title,
      category: group,
      ...(record.sizes ? { size: record.sizes.split(/,\s*/).filter(Boolean).map(n=>n+"″") } : {}),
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
      ...(path.startsWith("/guides/") ? {
        citation:(comparisons.find(g=>guidePath(g)===path)?.[1]||[]).map(id=>url(home+"product/"+id))
      } : {}),
      headline: title,
      image: origin + photo,
      description: summary,
      inLanguage: lang,
      publisher: org,
    };
  } else if (items?.length) {
    entity = {
      "@type": "ItemList",
      numberOfItems: items.length,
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
