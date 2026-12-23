import { postPath } from "./layout.js";
import { policyKeys, brandKeys } from "./operations.js";
const phrases =
  `purposes|We use inquiry data to respond to a request, assess the requested product configuration and follow up. We use security records to protect access and prevent misuse. With permission, site analytics may associate the referring domain, campaign, approximate country and first page with the request. Email updates require a separate confirmation. You may withdraw optional choices or unsubscribe at any time.|我们使用询盘资料回复需求、核对产品配置并跟进。安全记录用于保护账户和防止滥用。允许分析后，来源域名、活动标记、大致国家或地区和首个访问页面可能与询盘关联。产品邮件需要另行确认，您可随时撤回可选授权或退订。|Wir verwenden Anfragen zur Beratung und Nachverfolgung, Sicherheitsdaten zum Schutz vor Missbrauch. Mit Ihrer Erlaubnis verbinden wir Quelle, Kampagne, Land und Einstiegsseite mit Ihrer Anfrage. Produkt-E-Mails erfordern eine separate Bestätigung. Sie können Ihre Auswahl ändern oder sich abmelden.|Les demandes servent au conseil et au suivi, les journaux à la sécurité. Avec votre accord, la source, la campagne, le pays et la première page peuvent être associés à la demande. Les e-mails produits exigent une confirmation distincte. Vous pouvez retirer votre accord ou vous désabonner.|Usamos las consultas para asesorar y hacer seguimiento, y los registros para prevenir abusos. Con su permiso podemos vincular el origen, campaña, país y página de entrada con su consulta. Las novedades requieren confirmación aparte. Puede retirar el permiso o cancelar su suscripción.
partners|Cloudflare hosts the site. Where enabled, Resend handles email delivery. CRM integrations may receive request details. Optional Google and Meta tags and external video players may process network and device information. Provider locations and transfer arrangements depend on the services enabled.|网站由 Cloudflare 托管。启用邮件后由 Resend 投递，已接入的 CRM 可能收到询盘资料。经授权启用的 Google、Meta 标签和外部视频播放器可能处理网络及设备信息。服务商所在地与跨境安排取决于实际启用的服务。|Cloudflare hostet diese Website. Bei Aktivierung stellt Resend E-Mails zu, und CRM-Dienste erhalten Anfragedaten. Optionale Google- und Meta-Tags sowie Videoplayer können Netzwerk- und Gerätedaten verarbeiten.|Cloudflare héberge le site. Si activés, Resend livre les e-mails et le CRM reçoit les demandes. Les balises Google et Meta et les lecteurs externes peuvent traiter des données de réseau et d’appareil.|Cloudflare aloja el sitio. Si se activan, Resend envía correos y el CRM recibe las solicitudes. Las etiquetas opcionales de Google y Meta y los reproductores externos pueden procesar datos de red y dispositivo.
retention|Our records may include quotes, attachments, chat, consent history and internal follow-up tasks. Clearing browser storage does not erase server records. Use the privacy form to request a review of these records or complain to the relevant data protection authority where applicable.|记录可能包括询盘、附件、聊天、隐私选择和内部跟进任务。清除浏览器数据不会删除服务端记录。如需处理上述记录，请通过隐私表单申请。您也可以在适用时向有管辖权的数据保护机构投诉。|Anfragen, Anhänge, Chat und Einwilligungen können serverseitig gespeichert sein. Das Löschen lokaler Daten entfernt sie nicht. Nutzen Sie das Formular oder wenden Sie sich gegebenenfalls an die Datenschutzbehörde.|Les demandes, fichiers, messages et choix peuvent rester sur le serveur après suppression des données locales. Utilisez le formulaire ou contactez, si nécessaire, l’autorité compétente.|Las consultas, archivos, mensajes y preferencias pueden seguir en el servidor al borrar los datos locales. Use el formulario o contacte con la autoridad de protección de datos competente.
storageInfo|The site uses localStorage for choices, lists and optional remembered items. sessionStorage holds a chat key when you start a conversation and, with analytics, the referring source. Admin sign-in uses an eight-hour session cookie. Security verification may run on forms. External video players are not contacted until enabled.|本站使用 localStorage 保存偏好、清单及可选的记忆内容。启动客服后，sessionStorage 保存会话标识，授权分析后还会保存来源。后台登录会话 Cookie 有效期为 8 小时。表单可能启用安全验证。外部视频播放器在获准后才会加载。|localStorage speichert Auswahl und Listen. sessionStorage speichert den Chat-Schlüssel und bei erlaubter Analyse die Quelle. Die Admin-Sitzung dauert acht Stunden. Externe Videos benötigen Ihre Erlaubnis.|localStorage conserve les choix et les listes. sessionStorage conserve la clé du chat et, avec accord, la source. La session administrateur dure huit heures. Les vidéos nécessitent votre accord.|localStorage guarda preferencias y listas. sessionStorage guarda la clave de chat y, con permiso, la fuente. La sesión del administrador dura ocho horas. Los vídeos requieren permiso.

privacy|Privacy policy|隐私政策|Datenschutz|Confidentialité|Privacidad
cookies|Cookies & storage|Cookie 与浏览器存储|Cookies und Speicher|Cookies et stockage|Cookies y almacenamiento
center|Privacy settings|隐私设置|Datenschutzeinstellungen|Paramètres de confidentialité|Ajustes de privacidad
legal|Policies & support|政策与服务|Richtlinien und Hilfe|Politiques et aide|Políticas y asistencia
directory|Site map|网站地图|Seitenübersicht|Plan du site|Mapa del sitio
preferences|Your privacy choices|您的隐私选择|Ihre Datenschutzauswahl|Vos choix de confidentialité|Sus opciones de privacidad
about|Only essential features run by default. Choose whether to allow analytics, saved history, marketing and external videos. You can change your choice anytime.|默认仅启用必要功能。您可选择是否启用访问分析、历史记录、营销和外部视频，随时可以更改。|Standardmäßig sind nur erforderliche Funktionen aktiv. Analyse, Verlauf, Werbung und Videos sind freiwillig. Sie können Ihre Wahl jederzeit ändern.|Seules les fonctions essentielles sont actives par défaut. Vous pouvez modifier à tout moment vos choix concernant l’analyse, l’historique, la publicité et les vidéos.|Solo se activan las funciones esenciales. Puede cambiar sus preferencias de análisis, historial, publicidad y vídeos en cualquier momento.
accept|Accept all|全部接受|Alle akzeptieren|Tout accepter|Aceptar todo
reject|Reject optional|拒绝非必要项|Optionale ablehnen|Tout refuser|Rechazar opcionales
custom|Customize|自定义设置|Anpassen|Personnaliser|Personalizar
save|Save choices|保存选择|Speichern|Enregistrer|Guardar
analytics|Analytics and inquiry source|访问分析及询盘来源|Analyse und Herkunft|Analyse et provenance|Análisis y procedencia
marketing|Advertising and campaign tags|广告及营销标签|Werbung und Kampagnen|Publicité et campagnes|Publicidad y campañas
media|Third-party videos|第三方视频|Externe Videos|Vidéos externes|Vídeos externos
remember|Remember chat and recently viewed products|记住客服会话和最近浏览产品|Chat und Verlauf speichern|Mémoriser le chat et les produits consultés|Recordar chat y productos vistos
clear|Clear local lists, history and chat key|清除本机清单、历史和客服标识|Listen, Verlauf und Chat-Schlüssel löschen|Effacer listes, historique et clé du chat|Borrar listas, historial y clave de chat
request|Your data rights|个人信息权利申请|Ihre Rechte|Vos droits|Sus derechos
access|Access my information|查阅我的信息|Auskunft|Accès|Acceso
export|Get a copy|导出个人信息|Datenkopie|Copie des données|Obtener copia
change|Correct my details|更正个人信息|Berichtigung|Rectification|Rectificación
delete|Delete my data|删除个人信息|Löschung|Effacement|Eliminación
object|Object or restrict processing|反对或限制处理|Widerspruch oder Einschränkung|Opposition ou limitation|Oposición o limitación
complaint|Privacy complaint|隐私投诉|Beschwerde|Réclamation|Reclamación
stop|Unsubscribe from product emails|退订产品邮件|Produkt-E-Mails abbestellen|Se désabonner|Cancelar suscripción
details|Details or reference (optional)|补充说明或询盘编号（可选）|Details oder Referenz (optional)|Détails ou référence (facultatif)|Datos o referencia (opcional)
send|Send request|提交申请|Absenden|Envoyer|Enviar
done|Request received|已收到申请|Anfrage erhalten|Demande reçue|Solicitud recibida
confirm|Confirm|确认|Bestätigen|Confirmer|Confirmar
verify|Verify email|验证邮箱|E-Mail bestätigen|Vérifier l’adresse|Verificar correo
signup|Confirm email subscription|确认订阅产品邮件|Abonnement bestätigen|Confirmer l’abonnement|Confirmar suscripción
explain|We may verify your email or contact you before releasing or erasing data. Keep your reference number. Do not include identity documents.|提供或删除数据前，我们会核对邮箱或联系您验证身份。请保留编号，请勿上传证件。|Vor Auskunft oder Löschung prüfen wir Ihre Identität. Referenz aufbewahren. Keine Ausweisdaten senden.|Nous vérifions votre identité avant communication ou suppression. Conservez la référence. Ne joignez pas de pièce d’identité.|Verificaremos su identidad antes de facilitar o borrar datos. Guarde la referencia. No envíe documentos de identidad.
purpose|We use these details to respond to this request. Please avoid sensitive information.|我们将使用所填资料回复本次需求。请勿提交敏感资料。|Wir nutzen Ihre Angaben für diese Anfrage. Bitte keine sensiblen Daten.|Ces données servent à traiter votre demande. Évitez les données sensibles.|Usamos sus datos para responder. Evite información sensible.
newsletter|Email me product updates. I can unsubscribe at any time.|我希望订阅产品邮件，可随时退订。|Ich möchte Produktneuigkeiten erhalten. Jederzeit abbestellbar.|Je souhaite recevoir les actualités par e-mail. Désabonnement à tout moment.|Deseo recibir novedades. Puedo cancelar en cualquier momento.
quote|Request a quote|产品询价|Angebot|Devis|Presupuesto
sample|Request a sample|申请样品|Muster anfragen|Demander un échantillon|Solicitar muestra
distributor|Become a distributor|申请经销合作|Vertriebspartner werden|Devenir distributeur|Ser distribuidor
meeting|Request a video meeting|预约视频会议|Videotermin anfragen|Demander une visioconférence|Solicitar videollamada
catalog|Request a catalog|索取产品目录|Katalog anfordern|Demander un catalogue|Solicitar catálogo
support|Technical support|技术支持|Technischer Support|Assistance technique|Soporte técnico
schedule|Preferred time and time zone|期望时间和时区|Wunschtermin und Zeitzone|Créneau et fuseau horaire|Horario y zona horaria
saved|Saved products|收藏夹|Merkliste|Favoris|Favoritos
recent|Recently viewed|最近浏览|Zuletzt angesehen|Consultés récemment|Vistos recientemente
video|Allow external video|允许加载外部视频|Externes Video zulassen|Autoriser la vidéo externe|Permitir vídeo externo
store|Quote lists, comparisons and favorites are stored when used. Your choices are saved for 180 days. Chat stays in this tab unless you choose to remember it. Analytics can link the landing page and source to an inquiry. Optional tags and external players require your permission. Clear browser data to remove stored items.|询价清单、产品对比和收藏在使用时保存在本机。偏好保留 180 天。聊天默认限本标签页。允许分析后，访问入口和来源可关联到询盘。可选标签和外部播放器需获授权。您可清除本机数据。|Listen und Favoriten werden bei Verwendung lokal gespeichert, Ihre Auswahl 180 Tage. Chats bleiben zunächst im Tab. Analyse kann Einstiegsseite und Quelle mit Ihrer Anfrage verbinden. Optionale Tags und Videos benötigen Ihre Erlaubnis.|Les listes et favoris sont stockés à leur utilisation et les choix pendant 180 jours. Le chat reste dans cet onglet par défaut. L’analyse peut relier la page d’entrée et la source à la demande. Balises et vidéos facultatives exigent votre accord.|Las listas y favoritos se guardan al usarlos y las preferencias durante 180 días. El chat queda en esta pestaña por defecto. El análisis puede vincular la página de entrada y el origen con su solicitud. Etiquetas y vídeos opcionales requieren permiso.
notice|Dinbye uses contact details, product selections, messages and attachments to answer inquiries and support customers. We use hosting and abuse prevention services and, where configured, email and customer management providers. We record privacy choices and handle access, correction, deletion and objection requests through the privacy center. Do not send confidential drawings.|Dinbye 使用联系资料、产品选项、消息和附件回复询价及提供支持。我们使用托管和防滥用服务，以及按需启用的邮件和客户管理服务。我们记录隐私选择，您可通过隐私中心申请查阅、更正、删除或反对处理。请勿提交保密图纸。|Dinbye verarbeitet Kontaktdaten, Produktauswahl, Nachrichten und Anhänge für Anfragen und Support. Wir nutzen Hosting und Missbrauchsschutz sowie ggf. E-Mail- und CRM-Dienste. Wir protokollieren Ihre Auswahl. Auskunft, Berichtigung, Löschung und Widerspruch sind im Datenschutzbereich möglich.|Dinbye utilise vos coordonnées, produits, messages et fichiers pour répondre aux demandes. Nous utilisons des services d’hébergement et de sécurité, et éventuellement de messagerie et de gestion client. Vos choix sont enregistrés. Le centre de confidentialité permet l’accès, la rectification, l’effacement et l’opposition.|Dinbye utiliza datos de contacto, productos, mensajes y archivos para responder a consultas. Usamos alojamiento y seguridad y, si se activan, servicios de correo y gestión de clientes. Registramos sus preferencias. Puede solicitar acceso, rectificación, eliminación u oposición en el centro de privacidad.`
    .split("\n")
    .map((a) => a.split("|"));
export function wording(code) {
  const i = ["en", "zh", "de", "fr", "es"].indexOf(code) + 1;
  return Object.fromEntries(phrases.map((a) => [a[0], a[i]]));
}
export const builtin = [
  "/privacy-settings",
  "/cookies",
  "/policies",
  "/site-map",
  "/saved",
];
export const route = (k) =>
  ["privacy", "cookies"].includes(k)
    ? "/" + k
    : policyKeys.includes(k)
      ? "/policy/" + k
      : k.startsWith("market-")
        ? "/markets/" + k.slice(7)
        : "/company/" + k;
export function publishedPaths(v = {}) {
  return [
    ...new Set(
      Object.entries(v.pages || {})
        .filter(([, x]) => x.on)
        .map(([k]) => route(k.split("/")[1]))
        .filter((k) => !["/privacy", "/cookies"].includes(k)),
    ),
  ];
}
export function pages3({
  code,
  pre,
  v,
  w,
  e,
  s,
  guard,
  ready,
  all,
  articles,
  products,
  grid,
  rich,
  frame,
  intro,
  path,
  old,
  langName,
}) {
  const keys = [
    ...new Set([
      ...policyKeys,
      ...brandKeys,
      ...Object.keys(v.pages || {}).map((x) => x.split("/")[1]),
    ]),
  ];
  const get = (k) =>
    [
      v.pages?.[code + "/" + k],
      v.pages?.["en/" + k],
      ...Object.entries(v.pages || {})
        .filter(([key]) => key.endsWith("/" + k))
        .map((a) => a[1]),
    ].find((x) => x?.on);
  const link = (p, label) => `<a href="${pre + p}">${e(label)}</a>`;
  const company = keys
    .filter((k) => !policyKeys.includes(k) && get(k))
    .map((k) => link(route(k), get(k).title))
    .join("");
  const policy = policyKeys
    .filter((k) => get(k) || ["privacy", "cookies"].includes(k))
    .map((k) => link(route(k), get(k)?.title || w[k]))
    .join("");
  const settings = `<button type="button" data-options>${w.center}</button>`;
  const footer = `<div class="vlinks">${link("/policies", w.legal)}${link("/privacy", w.privacy)}${link("/cookies", w.cookies)}${link("/privacy-settings", w.center)}${link("/site-map", w.directory)}${link("/saved", w.saved)}${(v.nav || []).map(([n, p]) => `<a href="${e(p)}">${e(n)}</a>`).join("")}</div>`;
  const card = (t, content) =>
    frame(`<article class="policy">${intro(t)}${content}</article>`);
  const privacy = link("/privacy-settings", w.center);
  const subject = keys.find((k) => route(k) === path),
    page = get(subject);
  const short =
    v.controller || v.address || v.privacyEmail || s.email
      ? `<p class="entity">${[v.controller, v.address, v.privacyEmail || s.email].filter(Boolean).map(e).join(" · ")}</p>`
      : "";
  let title, body;
  if (path === "/privacy-settings") {
    title = w.center;
    body = card(
      title,
      `<div id="proofPanel" hidden></div><p>${w.store}</p><div class="choiceRow">${settings}<button id="forget">${w.clear}</button></div><h2>${w.request}</h2><p>${w.explain}</p><form id="rights"><label>${w.request}<select name="kind">${["access", "export", "change", "delete", "object", "complaint", "stop"].map((k) => `<option value="${k}">${w[k]}</option>`).join("")}</select></label><label>Email<input type="email" required maxlength="150" name="email" autocomplete="email"></label><label>${w.details}<textarea name="note" maxlength="1200"></textarea></label>${guard}<button class="btn" ${ready ? "" : "disabled"}>${w.send} →</button><output aria-live="polite"></output></form>${short}`,
    );
  } else if (path === "/policies" || path === "/site-map") {
    title = path === "/policies" ? w.legal : w.directory;
    body = card(
      title,
      `<div class="directory">${policy}${privacy}${company}${["quote", "sample", "meeting", "distributor", "support"].map((k) => link("/quote?intent=" + k, w[k])).join("")}${path === "/site-map" ? products.map((p) => link("/product/" + p.id, langName(p))).join("") + articles.map((a) => link(postPath(a), langName(a))).join("") : ""}</div>`,
    );
  } else if (path === "/saved") {
    title = w.saved;
    body = frame(
      intro(title) +
        '<div id="savedProducts"></div><h2>' +
        w.recent +
        '</h2><div id="recentProducts"></div>' +
        settings,
    );
  } else if (page || ["privacy", "cookies"].includes(subject)) {
    title = page?.title || w[subject];
    const text =
      page?.body ||
      (subject === "privacy"
        ? [old || w.notice, w.purposes, w.partners, w.retention].join("\n")
        : [w.store, w.storageInfo].join("\n"));
    body = card(
      title,
      `<small>v${e(page?.rev || v.version || "3.0")} ${e(page?.at || "")}</small>${short}${page?.image ? `<img alt="${e(title)}" src="${e(page.image)}">` : ""}${rich(text)}<div class="choiceRow">${privacy} ${settings} ${link("/quote", w.quote)}</div>`,
    );
  }
  return { title, body, company, footer };
}
