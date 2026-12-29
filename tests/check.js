import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { render, links } from "../src/render.js";
import { products, posts, settings, variants } from "../src/catalog.js";
import { onRequest } from "../functions/[[path]].js";
const paths = links(products, posts);
assert.equal(paths.length, new Set(paths).size);
assert.equal(products.length, 53);
const base = "https://example.org";
const page = (url) =>
  render(new URL(url, base), products, posts, settings, true, false);
for (const path of paths)
  for (const lng of ["", "/zh", "/de", "/fr", "/es"]) {
    const { status, html } = page(lng + path);
    assert.equal(status, 200, path);
    assert.ok(html.includes('alt="DINBYDIS"'));
    assert.ok(html.includes('property="og:site_name" content="DINBYDIS"'));
    assert.doesNotMatch(html, /\bDinbye(?:display)?\b(?!\.)/);

    assert.doesNotMatch(html, /undefined|NaN/);
    for (const [, src] of html.matchAll(/(?:src|href)="(\/[^"]*)"/g)) {
      const url = new URL(src, base);
      assert.ok(
        paths.includes(url.pathname.replace(/^\/(zh|de|fr|es)\//, "/")) ||
          existsSync("public" + url.pathname),
        src,
      );
    }
  }
for (const [size, , power] of variants)
  assert.ok(
    page("/product/e-series?size=" + size).html.includes("≤" + power + " W"),
  );
assert.equal(page("/product/missing").status, 404);
assert.ok(!page("/products?q=%22%3E%3Cscript%3E").html.includes('"><script>'));
const local = async (path, options) =>
  onRequest({
    request: new Request(base + path, options),
    env: {},
    waitUntil() {},
  });
assert.equal((await local("/")).status, 200);
assert.equal(
  (await local("/api/quote", { method: "POST", headers: { Origin: base } }))
    .status,
  503,
);
assert.equal(
  (
    await local("/dingbaiyiD5214/login", {
      method: "POST",
      headers: { Origin: "https://other.example" },
    })
  ).status,
  403,
);
for (const f of [
  "public/site.js",
  "public/manage.js",
  "public/excel.js",
  "public/template.xlsx",
  "public/img/scenes.webp",
])
  assert.ok(readFileSync(f).length > 100);
console.log(
  "OK · " +
    paths.length * 5 +
    " multilingual URLs, asset references, 6 sizes, 404, escaping and missing DB handling.",
);

// The same canonical URL set should appear in the HTML and XML. Check the
// actual rendered documents including custom slugs, opt-outs and fallbacks.
import { resolvePath } from "../src/languages.js";
import { sitemap, variantsFor } from "../src/search.js";
import { esc } from "../src/render.js";
const xml = await (await local("/sitemap.xml")).text();
const locations = new Set(
  [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]),
);
assert(!locations.has(base + "/news")); // Empty news archives are not indexed.
assert.equal(locations.size, (paths.length - 5) * 5);
assert.equal(
  (xml.match(/<image:loc>/g) || []).length,
  (products.length + posts.length) * 5,
);
assert.equal((xml.match(/hreflang="x-default"/g) || []).length, locations.size);
for (const prefix of ["", "/zh", "/de", "/fr", "/es"]) {
  const titles = new Set(),
    descriptions = new Set();
  for (const path of paths) {
    const key = prefix + path,
      { html } = page(key);
    assert.equal((html.match(/<h1>/g) || []).length, 1, key);
    const name = html.match(/<title>(.*?)<\/title>/s)[1],
      summary = html.match(/<meta name="description" content="([^"]+)"/)[1];
    assert(name && !titles.has(name), key + " title");
    assert(summary && !descriptions.has(summary), key + " description");
    titles.add(name);
    descriptions.add(summary);
    if (!locations.has(base + key)) {
      assert(html.includes("noindex,follow"), key);
      continue;
    }
    assert(!html.includes("noindex"), key);
    assert(html.includes(`rel="canonical" href="${base + key}"`), key);
    const alternate = [...html.matchAll(/hreflang="[^"]+" href="([^"]+)"/g)];
    assert.equal(alternate.length, 6, key);
    assert(alternate.every((m) => locations.has(m[1])));
    const data = JSON.parse(
      html.match(/type="application\/ld\+json">(.*?)<\/script>/s)[1],
    );
    const nodes = data["@graph"],
      get = (type) => nodes.find((v) => v["@type"] === type);
    assert(get("Organization") && get("WebSite"));
    assert.equal((get("WebPage") || get("CollectionPage")).url, base + key);
    if (path.startsWith("/product/")) {
      assert(get("Product") && !get("Product").offers);
      assert.equal(get("BreadcrumbList").itemListElement.length, 4);
    }
    if (/^\/(guides|resources)\//.test(path)) assert(get("Article"));
  }
}
for (const path of [
  "/products?q=windows",
  "/products/panels?size=98",
  "/products/missing",
  "/product/missing",
  "/dingbaiyiD5214/preview",
])
  assert((await (await local(path)).text()).includes("noindex"));
const setup = {
  origin: "https://shop.example",
  seoPages: {
    "/product/e-series": {
      slug: "new-panel",
      aliases: ["old-panel"],
      question: "How big?",
      answer: 'A <script> test </script> & "quote"',
    },
    "/fr/product/e-series": { noindex: true },
  },
  v3: {
    pages: { "en/story": { on: true, title: "Story", body: "Dinbye history" } },
    redirects: [["/solutions/retail", "/solutions"]],
  },
};
const alias = new URL("/p/old-panel?size=98", base);
assert.equal(resolvePath(alias, setup).redirect, base + "/p/new-panel?size=98");
const testPage = render(
  new URL("/product/e-series?size=98", base),
  products,
  posts,
  settings,
  true,
  false,
  setup,
).html;
assert(testPage.includes("https://shop.example/p/new-panel"));
assert(!testPage.includes("A <script>"));
assert(!testPage.includes('hreflang="fr"'));
const customXML = sitemap(
  setup.origin,
  [...paths, "/company/story"],
  setup,
  products,
  posts,
  esc,
);
assert(
  !customXML.includes("/fr/product/e-series") &&
    !customXML.includes("/zh/company/story") &&
    !customXML.includes("old-panel") &&
    !customXML.includes("https://shop.example/solutions/retail"),
);
assert(customXML.includes("https://shop.example/p/new-panel</loc>"));
assert.equal(
  variantsFor("/product/e-series", {}, { ...products[0], de: "" }).length,
  4,
);
assert(
  !links(
    products.filter((p) => p.id !== "e-series"),
    posts,
  ).some((p) => p.includes("/guides/v100-")),
);
assert(page("/guides/v100-75-vs-86").html.includes("246 mm wider"));
assert(page("/guides/v100-98-vs-110").html.includes("43 kg heavier"));
assert(page("/guides/window-vs-outdoor").html.includes("700–3000"));
const robotText = await (
  await onRequest({
    request: new Request(base + "/robots.txt"),
    env: { SITE_ORIGIN: "https://shop.example", GPTBOT: "deny" },
  })
).text();
assert(
  robotText.includes("OAI-SearchBot") &&
    robotText.includes("GPTBot\nDisallow: /\n") &&
    robotText.includes("Sitemap: https://shop.example/sitemap.xml"),
);
console.log(
  "OK · " +
    locations.size +
    " canonical pages, titles, descriptions, headings, JSON-LD, alternate links, images, robots and historical redirects.",
);

const sampleB = {name:"SampleTech",short:"ST",accent:"#1257ff",ink:"#203049",font:"system",
  tagline:"Beyond the panel",seo:"SampleTech displays",summary:"Commercial solutions",profile:"Product support"};
const brandedHTML=render(new URL(base+"/"),products,posts,{...settings,identity:sampleB},true,false).html;
for (const needle of ['alt="SampleTech"', 'Beyond the panel','<title>SampleTech displays</title>',
  '"alternateName":"ST"', '"description":"Product support"', 'info@dinbyedisplay.com', '--orange:#1257ff'])
  assert.ok(brandedHTML.includes(needle),needle);
assert.throws(()=>render(new URL(base+"/"),products,posts,{...settings,identity:{name:'x<bad>'}},true,false));
