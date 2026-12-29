// DINBYDIS · public presentation only. Never store passwords, route recipients or API tokens here.
export const defaultName = "DINBYDIS";
export const fontFamilies = {
  inter: 'Inter,Arial,"Microsoft Yahei",sans-serif',
  system: 'system-ui,-apple-system,"Segoe UI",sans-serif',
  humanist: 'Verdana,"Trebuchet MS",sans-serif',
  editorial: 'Georgia,"Times New Roman",serif',
};
const safeName = /^[\p{L}\p{N}][\p{L}\p{N} .+_-]{0,47}$/u;
export function cleanIdentity(input, fail) {
  const x = input || {};
  const get = (k,max) => {
    const s=x[k]??"";
    if (typeof s!=="string" || s.length>max || /[<>\x00-\x1F\x7f]/.test(s))
      fail(400,"品牌资料格式或长度错误 · "+k);
    return s.trim();
  };
  const name=get("name",48)||defaultName, short=get("short",18), sender=get("sender",48);
  if (!safeName.test(name) || (sender && !safeName.test(sender)) || (short && !/^[A-Za-z0-9][A-Za-z0-9 ._-]*$/.test(short)))
    fail(400,"品牌名称和发件人请使用文字、数字、空格或 . - _，简称用英文或数字");
  const accent=get("accent",7)||"#0960ff", ink=get("ink",7)||"#052757", font=get("font",20)||"inter";
  if (![accent,ink].every(v=>/^#[0-9a-f]{6}$/i.test(v)) || !Object.hasOwn(fontFamilies,font))
    fail(400,"请选择主题颜色和字体");
  let domain=get("domain",255).replace(/^https:\/\//i,"").replace(/\/$/,"").toLowerCase();
  if (domain && !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(domain))
    fail(400,"正式域名只填写完整主机名，如 www.dinbyedisplay.com");
  const icon=get("icon",100);
  if(icon && !/^\/(?:img\/[\w.-]+\.(?:webp|jpg|png)|media\/[a-f0-9-]{36})$/.test(icon))
    fail(400,"请上传浏览器图标");
  const pdf=get("pdf",60);
  if (pdf && !/^[\x20-\x7e]+$/.test(pdf)) fail(400,"英文目录品牌请使用英文或数字");
  return {name,short,accent,ink,font,domain,icon,sender,pdf,
    tagline:get("tagline",100), taglineZh:get("taglineZh",100),
    pdfLine:get("pdfLine",110),seo:get("seo",120),summary:get("summary",240),
    profile:get("profile",400)};
}
export function identity(s={}) {
  return cleanIdentity(s.identity,(status,message)=>{throw Error(message)});
}
export function fromName(address, b) {
  const value = String(address||"").trim();
  const email = value.match(/<([^<>\s,;]+@[^<>\s,;]+)>$/)?.[1] || value;
  return /^[^<>\s,;]+@[^<>\s,;]+$/.test(email) ? (b.sender || b.name)+" <"+email+">" : address;
}
// Match historic labels only, never email addresses, domains, host aliases, cookies or route paths.
export function rename(text,b) {
  return text.replace(/(^|[^a-zA-Z0-9@_.:/-])dinbye(?:display)?(?![a-zA-Z0-9_@]|\.[a-zA-Z0-9])/gi,
    (_,before)=>before+b.name);
}
export const symbolPath = '<path fill="#0960ff" fill-rule="evenodd" d="M50 0H130A85 85 0 0 1 201 132L50 64ZM101 50V81L154 105A35 35 0 0 0 130 50Z"/><path fill="#052757" d="M0 41L51 64V153H80Q104 153 114 132L161 154Q141 206 79 206H0Z"/><path fill="#0960ff" d="M145 124L195 145Q185 159 160 166Z"/><path fill="#052757" d="M66 78Q112 79 114 100Z"/> ';
const shapes = {
 D:"M0 6Q0 0 6 0H72Q101 0 101 30V70Q101 100 72 100H6Q0 100 0 94ZM24 22V78H68Q77 78 77 69V31Q77 22 68 22Z",
 I:"M0 4Q0 0 4 0H20Q24 0 24 4V96Q24 100 20 100H4Q0 100 0 96Z",
 N:"M0 100V12Q0 0 12 0H16Q22 0 29 7L78 62V0H102V88Q102 100 90 100H86Q80 100 74 93L24 38V100Z",
 B:"M0 5Q0 0 5 0H69Q98 0 98 26Q98 42 87 48Q101 54 101 72Q101 100 73 100H5Q0 100 0 95ZM24 21V39H67Q75 39 75 30Q75 21 67 21ZM24 59V79H69Q78 79 78 69Q78 59 69 59Z",
 Y:"M0 0H30L58 38L86 0H116L70 61V100H46V61Z",
 S:"M97 0V22H32Q24 22 24 30Q24 39 32 39H69Q100 39 100 69Q100 100 69 100H2V78H68Q76 78 76 70Q76 61 68 61H31Q0 61 0 30Q0 0 31 0Z"
};
export function artwork(b) {
  const symbol=symbolPath.replaceAll("#0960ff",b.accent).replaceAll("#052757",b.ink);
  let word="", x=246;
  if(b.name===defaultName) {
    for (const [i,c] of [...defaultName].entries()){
      if(i===5) x+=14;
      word+=`<g transform="translate(${x} 53)"><path fill="${i<5?b.ink:b.accent}" fill-rule="evenodd" d="${shapes[c]}"/>${c==="Y"?'<path fill="#00cfdf" d="M37 0H79L58 28Z"/>':""}</g>`;
      x+=({I:24,Y:116}[c]||101)+11;
    }
    x-=11;
  } else {
    x+=Math.max(120,Math.min(890,b.name.length*77));
    word=`<text x="246" y="146" font-family="Arial,sans-serif" font-weight="bold" font-size="${Math.min(120,1320/b.name.length)}" fill="${b.ink}" textLength="${x-246}" lengthAdjust="spacingAndGlyphs">${b.name}</text>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${x} 206" width="${x}" height="206">${symbol}${word}</svg>`;
}
export function logoURL(s,b=identity(s)) {
  return s.logo || "data:image/svg+xml,"+encodeURIComponent(artwork(b));
}
export const brandStyle = b => `<style>
  :root,body{--orange:${b.accent}!important;--ink:${b.ink}!important}
  body,button,input,textarea,select,body :is(h1,h2,h3,h4,.btn,summary){font-family:${fontFamilies[b.font]}!important}
  header .bar .dbLogo,footer .dbLogo,.dbLogo{display:block;width:auto;height:auto;max-height:44px;max-width:clamp(148px,14.2vw,211px);object-fit:contain}
  footer .dbLogo{max-width:194px}
  @media(max-width:760px){header .bar .dbLogo{max-width:min(38vw,164px);max-height:39px}}
  @media(max-width:380px){header .bar .dbLogo{max-width:35vw}}
  #panel .tabsMenu .current{color:var(--ink);background:#ebf3ff;box-shadow:inset 3px 0 var(--orange)}
  #panel .tabsMenu{margin-top:20px}
</style>`;
