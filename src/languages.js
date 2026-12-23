export const langs = ["en", "zh", "de", "fr", "es"];
export const prefix = (lang) => (lang === "en" ? "" : "/" + lang);
export function splitPath(path) {
  const lang =
    langs
      .slice(1)
      .find((l) => path === "/" + l || path.startsWith("/" + l + "/")) || "en";
  return {
    lang,
    path: path.slice(prefix(lang).length).replace(/\/$/, "") || "/",
  };
}
export function actual(key, options) {
  const slug = options.seoPages?.[key]?.slug;
  return slug ? prefix(splitPath(key).lang) + "/p/" + slug : key;
}
export function resolvePath(url, options) {
  const { lang, path } = splitPath(url.pathname),
    pre = prefix(lang),
    key = pre + path;
  if (path.startsWith("/p/")) {
    const original = Object.keys(options.seoPages || {}).find(
      (k) => actual(k, options) === key,
    );
    if (original) url.pathname = original;
    else {
      const previous = Object.keys(options.seoPages || {}).find(
        (k) =>
          splitPath(k).lang === lang &&
          options.seoPages[k].aliases?.includes(path.slice(3)),
      );
      if (previous)
        return {
          redirect: url.origin + actual(previous, options) + url.search,
        };
    }
  } else if (actual(key, options) !== key)
    return { redirect: url.origin + actual(key, options) + url.search };
  return {};
}
const dictionary = Object.fromEntries(
  `Products|Produkte|Produits|Productos
Get a Quote|Angebot|Devis|Cotizar
All products|Alle Produkte|Tous les produits|Todos los productos
About|Über uns|À propos|Nosotros
Resources|Ratgeber|Ressources|Recursos
Solutions|Lösungen|Solutions|Soluciones
Search products|Produkte suchen|Rechercher|Buscar productos
Privacy|Datenschutz|Confidentialité|Privacidad
Interactive Displays|Interaktive Displays|Écrans interactifs|Pantallas interactivas
Digital Signage|Digital Signage|Affichage dynamique|Señalización digital
Self-Service Kiosks|SB-Terminals|Bornes interactives|Quioscos
Video Walls & LED|Videowände & LED|Murs vidéo et LED|Videowalls y LED
Touch PCs|Touch-PCs|PC tactiles|PC táctiles
Window Displays|Schaufenster|Vitrines|Escaparates
Outdoor Displays|Außendisplays|Affichage extérieur|Pantallas exteriores
Accessories|Zubehör|Accessoires|Accesorios
Commercial display solutions|Professionelle Displays|Écrans professionnels|Pantallas profesionales
Explore E Series|E-Serie ansehen|Série E|Ver serie E
Commercial LCD|LCD-Displays|Écrans LCD|Pantallas LCD
Explore signage|Displays ansehen|Voir les écrans|Ver pantallas
Large format|Großformat|Grand format|Gran formato
Explore video walls|Videowände|Voir les murs vidéo|Ver videowalls
Product Categories|Produktkategorien|Catégories|Categorías
View all products|Alle Produkte|Voir tous les produits|Ver todos
Featured Products|Produktauswahl|Produits phares|Productos destacados
Display Guides|Ratgeber|Guides pratiques|Guías de compra
All sizes|Alle Größen|Toutes les tailles|Todos los tamaños
Reset|Zurücksetzen|Réinitialiser|Restablecer
results|Ergebnisse|résultats|resultados
Specifications|Technische Daten|Caractéristiques|Especificaciones
Installation & power|Montage & Leistung|Installation et puissance|Instalación y potencia
More products|Weitere Produkte|Autres produits|Otros productos
Print / Save PDF|Druck / PDF|Imprimer / PDF|Imprimir / PDF
Images are illustrative. Confirm options and mounting dimensions before ordering.|Abbildungen beispielhaft. Optionen und Maße vor Bestellung prüfen.|Images indicatives. Vérifiez les options et les dimensions avant commande.|Imágenes orientativas. Confirme opciones y medidas antes de comprar.
Find printable product sheets|Produktdatenblätter|Fiches produits|Fichas técnicas
Tell us about the space, screen size and quantity. We’ll help you narrow down the options.|Nennen Sie Einsatzort, Größe und Stückzahl. Wir helfen bei der Auswahl.|Indiquez le lieu, la taille et la quantité. Nous vous aiderons à choisir.|Indique el lugar, el tamaño y la cantidad. Le ayudaremos a elegir.
Full name|Name|Nom complet|Nombre completo
Work email|Geschäftliche E-Mail|E-mail professionnel|Correo profesional
Company|Firma|Entreprise|Empresa
Country / region|Land / Region|Pays / région|País / región
Help me choose|Bitte beraten Sie mich|Aidez-moi à choisir|Necesito ayuda
Size (inches)|Größe (Zoll)|Taille (pouces)|Tamaño (pulgadas)
Quantity|Menge|Quantité|Cantidad
Project details|Projektbeschreibung|Votre projet|Detalles del proyecto
Attachment|Anhang|Pièce jointe|Adjunto
I agree to be contacted about this request.|Ich stimme der Kontaktaufnahme zu dieser Anfrage zu.|J’accepte d’être contacté pour cette demande.|Acepto que me contacten sobre esta solicitud.
Send request|Anfrage senden|Envoyer|Enviar
Contact us|Kontakt|Contact|Contacto
Home|Start|Accueil|Inicio
Page not found|Seite nicht gefunden|Page introuvable|Página no encontrada
Downloads|Downloads|Téléchargements|Descargas
Compare|Vergleichen|Comparer|Comparar
Add to quote|Zur Anfrage|Ajouter au devis|Añadir a consulta
Quote list|Anfrageliste|Liste de devis|Lista de consulta
Send list|Liste anfragen|Demander un devis|Solicitar cotización
Choose products|Produkte wählen|Choisir des produits|Elegir productos
Product catalog|Produktkatalog|Catalogue|Catálogo
Size|Größe|Taille|Tamaño
Resolution|Auflösung|Résolution|Resolución
Brightness|Helligkeit|Luminosité|Brillo
Touch|Berührung|Tactile|Táctil
Power supply|Netzteil|Alimentation|Alimentación
Active area|Bildfläche|Surface active|Área activa
Standard (W × D × H)|Standard (B × T × H)|Standard (L × P × H)|Estándar (ancho × fondo × alto)
OPS power|OPS-Leistung|Puissance OPS|Potencia OPS
VESA (H × V)|VESA (horizontal × vertikal)|VESA (horizontal × vertical)|VESA (horizontal × vertical)
Bracket depth|Halterungstiefe|Profondeur du support|Profundidad del soporte
Front|Frontanschlüsse|Ports avant|Puertos frontales
Side|Seitliche Anschlüsse|Ports latéraux|Puertos laterales
Standby|Bereitschaft|Veille|En espera
Operating conditions|Betriebsbedingungen|Conditions de fonctionnement|Condiciones de funcionamiento
Color gamut|Farbraum|Gamme de couleurs|Gama de colores
Touch grid|Touch-Auflösung|Résolution tactile|Resolución táctil
Glass|Glas|Verre|Vidrio
Storage temperature|Lagertemperatur|Température de stockage|Temperatura de almacenamiento
Pen slots|Stifthalter|Porte-stylets|Soportes para lápices
Camera|Kamera|Caméra|Cámara
Display sides|Anzeigeseiten|Faces d’affichage|Caras de visualización
Seam|Fuge|Jointure|Unión
Pixel pitch|Pixelabstand|Pas de pixel|Paso de píxel
Screen range|Bildschirmgrößen|Tailles d’écran|Tamaños de pantalla
Max. power|Max. Leistung|Puissance max.|Potencia máxima
Net / gross|Netto / brutto|Net / brut|Neto / bruto
Packed dimensions|Verpackungsmaße|Emballage|Embalaje
With camera|Mit Kamera|Avec caméra|Con cámara
Configuration|Konfiguration|Configuration|Configuración
Platform / I/O|Plattform / Anschlüsse|Plateforme / ports|Plataforma / puertos
Screen sharing|Bildschirmfreigabe|Partage d’écran|Compartir pantalla
Education|Bildung|Éducation|Educación
Corporate meetings|Konferenzräume|Salles de réunion|Salas de reuniones
Retail|Einzelhandel|Commerce|Comercio
Hospitality|Hotellerie|Hôtellerie|Hostelería
Healthcare|Gesundheitswesen|Santé|Sanidad
Transportation|Verkehr|Transport|Transporte
Outdoor advertising|Außenwerbung|Publicité extérieure|Publicidad exterior
Public services|Bürgerservice|Services publics|Servicios públicos
Explore solutions|Branchen entdecken|Voir les solutions|Ver soluciones
Project planning|Projektplanung|Préparation du projet|Planificación
Frequently asked questions|Häufige Fragen|Questions fréquentes|Preguntas frecuentes
Talk to us|Kontakt|Nous contacter|Contacto
How can we help?|Wie können wir helfen?|Comment vous aider ?|¿Cómo podemos ayudarle?
Send|Senden|Envoyer|Enviar
Include your email if you need a reply after leaving.|Für eine spätere Antwort bitte E-Mail angeben.|Laissez votre e-mail pour une réponse ultérieure.|Indique su correo para recibir respuesta después.
Your list is empty.|Die Liste ist leer.|Votre liste est vide.|Su lista está vacía.
Compare up to four configurations.|Bis zu vier Varianten vergleichen.|Comparez quatre configurations maximum.|Compare hasta cuatro configuraciones.
Please confirm the mounting position, viewing distance and power supply with your installer.|Bitte Montageort, Sichtabstand und Stromversorgung prüfen.|Confirmez la fixation, le recul et l’alimentation avec votre installateur.|Confirme ubicación, distancia y alimentación con el instalador.
E Series V100|E-Serie V100|Série E V100|Serie E V100
Will the E Series fit your room?|Passt die E-Serie in Ihren Raum?|La série E convient-elle à votre salle ?|¿Cabe la serie E en su sala?
Choosing a window display for daylight|Displays für Tageslicht|Écrans en plein jour|Pantallas para luz diurna`
    .split("\n")
    .map((s) => {
      const [k, ...values] = s.split("|");
      return [k, values];
    }),
);
export const translate = (key, lang) =>
  dictionary[key.replaceAll("\n", " ")]?.[langs.indexOf(lang) - 2] || key;
export const regional = {
  de: [
    "Interaktive\nDisplays",
    "4K-Bild, präzise Berührung und kabellose Übertragung für Unterricht und Besprechungen.",
    "Dinbye bietet interaktive Displays, Digital Signage und Videowände. Nennen Sie uns die Raummaße und den geplanten Einsatz.",
    "Ihre Angaben werden zur Bearbeitung der Anfrage verwendet. Wir zählen Seitenaufrufe und speichern Chatnachrichten. Bei aktivierten Diensten werden Anfragen an E-Mail- und Vertriebstools weitergeleitet. Zum Schutz vor Missbrauch werden Netzwerkkennungen vorübergehend als Hash gespeichert. Keine vertraulichen Dateien senden. Für Auskunft oder Löschung nennen Sie Ihre Vorgangsnummer.",
  ],
  fr: [
    "Écrans\ninteractifs",
    "Image 4K, toucher précis et partage sans fil pour vos cours et vos réunions.",
    "Dinbye propose des écrans interactifs, des solutions d’affichage et des murs vidéo. Indiquez les dimensions de votre salle et son usage.",
    "Nous utilisons vos données pour répondre à votre demande. Nous comptons les pages vues et conservons les messages du chat. Si les services sont actifs, la demande est transmise à nos outils de messagerie et de vente. Un identifiant réseau haché est conservé temporairement pour prévenir les abus. Évitez les fichiers confidentiels. Pour un accès ou une suppression, indiquez votre référence.",
  ],
  es: [
    "Pantallas\ninteractivas",
    "Imagen 4K, tacto preciso y uso compartido sin cables en clases y reuniones.",
    "Dinbye ofrece pantallas interactivas, señalización y videowalls. Indíquenos las dimensiones y el uso de su sala.",
    "Usamos sus datos para responder a la solicitud. Contamos páginas vistas y guardamos los mensajes de chat. Si se habilitan servicios de correo y ventas, reciben su consulta. Guardamos temporalmente un hash de red para prevenir abusos. Evite archivos confidenciales. Para consultar o borrar sus datos, indique su referencia.",
  ],
};
export const industries = [
  [
    "education",
    "Education",
    "教育",
    "panels",
    0,
    "Measure the back-row viewing distance, board height and usable wall width. Decide whether teachers need a sliding blackboard alongside the touch surface.",
    "先测量后排观看距离、黑板高度及可用墙宽，再决定是否保留可书写的推拉黑板。",
    "Sichtabstand der letzten Reihe und Wandbreite messen. Wird eine Schiebetafel benötigt?",
    "Mesurez le recul du dernier rang et le mur disponible. Faut-il conserver un tableau coulissant ?",
    "Mida la distancia de la última fila y el ancho de pared. Valore una pizarra deslizante.",
  ],
  [
    "meetings",
    "Corporate meetings",
    "企业会议",
    "panels",
    0,
    "Check laptop inputs, camera height and seating positions. Specify the optional camera and OPS separately so quotes include the same equipment.",
    "核对电脑接口、摄像头高度与座位布局。摄像头和 OPS 请分开列入询价。",
    "Anschlüsse, Kamerahöhe und Sitzplätze prüfen. Kamera und OPS separat anfragen.",
    "Vérifiez les ports et la hauteur de la caméra. Demandez un prix distinct pour la caméra et le module OPS.",
    "Revise las conexiones y la altura de cámara. Solicite cámara y OPS por separado.",
  ],
  [
    "retail",
    "Retail",
    "商场零售",
    "window",
    1,
    "Observe reflections during peak daylight. Choose a portrait panel for vertical campaigns or a double-sided unit for passing traffic in both directions.",
    "在一天最亮时检查反光，根据海报方向和双向客流选择竖屏或双面屏。",
    "Reflexionen bei Tageslicht prüfen und je nach Laufweg ein doppelseitiges Display wählen.",
    "Vérifiez les reflets à midi et envisagez une double face pour deux sens de circulation.",
    "Compruebe reflejos y use doble cara para tráfico en ambas direcciones.",
  ],
  [
    "hospitality",
    "Hospitality",
    "酒店",
    "signage",
    1,
    "Plan a landscape welcome screen behind reception and a portrait directory near the lifts. Confirm how staff will update event schedules.",
    "前台搭配横向欢迎屏，电梯口搭配竖向导览。确认员工更新会议信息的方式。",
    "Empfangsbildschirm und Wegweiser am Aufzug planen. Zuständigkeit für Updates klären.",
    "Prévoyez un écran d’accueil et un annuaire près des ascenseurs. Désignez qui publiera les horaires.",
    "Instale una pantalla de bienvenida y un directorio junto al ascensor. Defina quién actualizará los horarios.",
  ],
  [
    "healthcare",
    "Healthcare",
    "医疗导览",
    "kiosks",
    2,
    "For reception and wayfinding, review kiosk height, access and language requirements. Confirm the interface with your queue software supplier.",
    "面向接待和导览，核对终端高度、通行空间、语言需求及排队系统接口。",
    "Für den Empfang Bedienhöhe, Sprachen und Schnittstellen zum Wartesystem klären.",
    "Pour l’accueil, vérifiez hauteur, langues et intégration avec la gestion des files.",
    "Para recepción, revise altura, idiomas e integración con el sistema de turnos.",
  ],
  [
    "transport",
    "Transportation",
    "交通运输",
    "walls",
    3,
    "Map the main approach angles and longest sightline for passenger information. Compare seams between LCD panels with LED pixel pitch.",
    "确定旅客信息屏的主要视角与最远视距，对比液晶拼缝与 LED 点间距。",
    "Sichtachsen für Fahrgäste ermitteln. LCD-Stege und LED-Pixelabstände vergleichen.",
    "Étudiez les angles de vue des voyageurs et comparez jonctions LCD et pas LED.",
    "Mida los ángulos de visión de los viajeros y compare juntas LCD y paso LED.",
  ],
  [
    "outdoor",
    "Outdoor advertising",
    "户外广告",
    "outdoor",
    1,
    "Specify direct sunlight, weather exposure, ventilation and maintenance access. Check the enclosure rating of the precise model before installation.",
    "明确日照、天气、通风及维护空间，安装前按具体型号核对防护等级。",
    "Sonneneinstrahlung, Belüftung, Wartungszugang und Schutzart des Modells prüfen.",
    "Vérifiez soleil, ventilation, accès et indice de protection du modèle choisi.",
    "Compruebe exposición, ventilación, mantenimiento y protección del modelo.",
  ],
  [
    "government",
    "Public services",
    "政务大厅",
    "touch",
    2,
    "Identify the most common visitor tasks before choosing a touch station. Confirm accessible control height, floor clearance and application support.",
    "根据常用办事流程选型，核对操作高度、通道与软件支持。",
    "Bedienhöhe, Bewegungsfläche und Software für Besucher prüfen.",
    "Vérifiez la hauteur, le dégagement et les logiciels nécessaires aux usagers.",
    "Verifique altura accesible, espacio libre y compatibilidad de aplicaciones.",
  ],
];

const modelTitles = `E-Serie V100|Série E V100|Serie E V100
Konferenzdisplay X|Écran de conférence X|Pantalla de conferencias X
Konferenzdisplay X 98″|Écran de conférence X 98″|Pantalla X de 98″
Konferenzdisplay F|Écran de réunion F|Pantalla de reuniones F
Großdisplay F|Grand écran F|Gran pantalla F
Schuldisplay H|Écran scolaire H|Pantalla educativa H
IFP-Konferenzdisplay|Écran de réunion IFP|Pantalla de reuniones IFP
Schiebetafel|Tableau coulissant|Pizarra deslizante
Digitale Tafel|Tableau intelligent|Pizarra inteligente
Mobiles Funkdisplay|Écran mobile sans fil|Pantalla móvil inalámbrica
Kapazitiver Wand-PC|PC mural capacitif|PC capacitivo de pared
Kapazitive Stele|Totem capacitif|Tótem capacitivo
Infrarot-Wand-PC|PC mural infrarouge|PC infrarrojo de pared
Infrarot-Stele|Totem infrarouge|Tótem infrarrojo
Geneigtes Terminal|Borne inclinée|Terminal inclinado
Touch-Konsole|Console tactile|Consola táctil
Smart-TV L|TV connectée L|Smart TV serie L
Streifen-Display|Écran panoramique|Pantalla ultrapanorámica
Schmalrahmen-Display|Écran à bords fins|Pantalla de bisel fino
Wanddisplay|Écran mural|Pantalla mural
Vollbild-Stele|Totem plein écran|Tótem de pantalla completa
Digitaler Plakatrahmen|Cadre numérique|Marco digital
Aufzugsdisplay|Écran d’ascenseur|Pantalla de ascensor
Digitale Stele|Totem numérique|Tótem digital
Glas-Hängedisplay hoch|Écran vitré vertical suspendu|Pantalla de vidrio vertical colgante
Glas-Hängedisplay quer|Écran vitré horizontal suspendu|Pantalla de vidrio horizontal colgante
Glas-Standdisplay|Écran vitré sur pied|Pantalla de vidrio de pie
Display mit zwei Säulen|Écran à deux colonnes|Pantalla de doble columna
LCD-Aufsteller|Chevalet LCD|Caballete LCD
Doppelseitiges Schaufensterdisplay|Écran vitrine double face|Pantalla de doble cara
Schaufensterdisplay hoch|Écran vitrine vertical|Pantalla vertical de escaparate
Schaufensterdisplay quer|Écran vitrine horizontal|Pantalla horizontal de escaparate
Überdachtes Außendisplay|Écran extérieur avec auvent|Pantalla exterior con cubierta
Luftgekühltes Wanddisplay|Écran mural extérieur ventilé|Pantalla mural exterior ventilada
Luftgekühlte Außenstele|Totem extérieur ventilé|Tótem exterior ventilado
SB-Terminal A|Borne libre-service A|Quiosco de autoservicio A
SB-Terminal B|Borne libre-service B|Quiosco de autoservicio B
LCD-Videowand|Mur vidéo LCD|Videowall LCD
LED-Farbmodul|Module LED couleur|Módulo LED a color
LED-Display 116″|Écran LED 116″|Pantalla LED de 116″
LED-Poster 80″|Affiche LED 80″|Póster LED de 80″
Klappbares LED-Poster 80″|Affiche LED pliable 80″|Póster LED plegable de 80″
Android-Player|Lecteur Android|Reproductor Android
Windows-Player|Lecteur Windows|Reproductor Windows
OPS-Rechner|Ordinateur OPS|Ordenador OPS
Funk-Sender|Émetteur sans fil|Transmisor inalámbrico
Digitalstift|Stylet intelligent|Lápiz inteligente
Rundum-Mikrofon|Micro omnidirectionnel|Micrófono omnidireccional
Konferenzkamera 1080p|Caméra de conférence 1080p|Cámara de conferencia 1080p
Mobiler A-Ständer|Pied mobile en A|Soporte móvil A
Touch-Standfuß K|Pied tactile en K|Base táctil K
Doppel-Deckenhalterung|Support double plafond|Soporte doble de techo
Mobiler T-Ständer|Pied mobile en T|Soporte móvil T`
  .split("\n")
  .map((x) => x.split("|"));
export function localize(products, posts) {
  products.forEach((p, i) => {
    for (const [j, k] of ["de", "fr", "es"].entries()) {
      p[k + "Name"] = modelTitles[i][j];
      const industry = industries.find((x) => x[3] === p.group);
      p[k] =
        p.id === "e-series"
          ? [
              "Auf einem 4K-Display gemeinsam schreiben, Folien markieren und Notizen per QR-Code teilen. Android 14 ist integriert. 48-MP-Kamera mit acht Mikrofonen und OPS-Rechner optional.",
              "Annotez vos présentations en 4K et partagez les notes par code QR. Android 14 intégré. Caméra 48 Mpx avec huit micros et ordinateur OPS en option.",
              "Anote en 4K y comparta notas por QR. Android 14 integrado. Cámara de 48 MP con ocho micrófonos y ordenador OPS opcionales.",
            ][j]
          : industry
            ? industry[7 + j]
            : [
                "Bitte nennen Sie das Displaymodell, damit wir die Kompatibilität prüfen können.",
                "Indiquez le modèle pour vérifier la compatibilité.",
                "Indique el modelo para verificar la compatibilidad.",
              ][j];
    }
  });
  for (const [i, k] of ["de", "fr", "es"].entries()) {
    posts[0][k] = [
      "Das 75″-Modell misst 1707 × 1013 mm, das 86″-Modell 1953 × 1151 mm (B × H). Mit Kamera kommen jeweils 13 mm Höhe hinzu. Horizontaler Lochabstand 600 bzw. 800 mm, vertikal 400 mm. Vor Lieferung Türen und Aufzüge prüfen.",
      "Le modèle 75″ mesure 1707 × 1013 mm et le 86″ 1953 × 1151 mm. La caméra ajoute 13 mm de hauteur. Entraxe horizontal de 600 ou 800 mm, vertical de 400 mm. Vérifiez aussi portes et ascenseurs.",
      "El modelo de 75″ mide 1707 × 1013 mm y el de 86″ 1953 × 1151 mm. La cámara añade 13 mm de altura. Separación horizontal de 600 u 800 mm y vertical de 400 mm. Revise puertas y ascensores.",
    ][i];
    posts[1][k] = [
      "Prüfen Sie Spiegelungen bei Tageslicht. Die Hoch- und Querformatmodelle bieten 2000–2500 cd/m². Prüfen Sie bei doppelseitigen Modellen beide Seiten. Bei Regen ist ein Außengehäuse erforderlich.",
      "Évaluez les reflets aux heures les plus lumineuses. Les modèles verticaux et horizontaux offrent 2000–2500 cd/m². Vérifiez chaque face. Prévoyez un boîtier extérieur en cas de pluie.",
      "Compruebe reflejos en las horas de mayor luz. Los modelos verticales y horizontales ofrecen 2000–2500 cd/m². Revise ambas caras. Use una carcasa exterior en caso de lluvia.",
    ][i];
  }
}
