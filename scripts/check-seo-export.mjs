// Run after the static export. Check the actual HTML a crawler receives.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.argv[2] || "out";
const read = file => readFileSync(join(root, file), "utf8");
const products = JSON.parse(read("catalog-slim.json"));
const urls = [...read("sitemap.xml").matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
const paths = new Set(urls.map(url => decodeURIComponent(new URL(url).pathname)));
const titles = new Map();
const descriptions = new Map();
const issues = [];
const bySlug = new Map(products.map(p => [p.slug, p]));
const linked = new Set();
let images = 0;
const unique = (map, key, value, path) => {
  if (!value?.trim()) issues.push([path, "missing " + key]);
  else if (map.has(value)) issues.push([path, "duplicate " + key, map.get(value)]);
  else map.set(value, path);
};
if (!paths.size || paths.size !== urls.length) issues.push(["sitemap", "empty or duplicate URLs"]);
for (const path of paths) {
  const file = [path, encodeURI(path)].map(p => join(p, "index.html")).find(f => existsSync(join(root, f)));
  if (!file) { issues.push([path, "missing HTML"]); continue; }
  const html = read(file);
  unique(titles, "title", html.match(/<title>(.*?)<\/title>/s)?.[1], path);
  unique(descriptions, "description", html.match(/<meta name="description" content="([^"]*)"/)?.[1], path);
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)?.[1];
  if (!canonical || decodeURI(canonical) !== "https://tarhdxf.ir" + path) issues.push([path, "canonical", canonical]);
  if (/<meta name="robots" content="[^"]*noindex/.test(html)) issues.push([path, "noindex"]);
  if ((html.match(/<h1\b/g) || []).length !== 1) issues.push([path, "expected one H1"]);
  const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map(m => JSON.parse(m[1])).flatMap(s => s["@graph"] || [s]);
  if (path === "/free/") {
    const list = schemas.find(s => s["@type"] === "CollectionPage")?.mainEntity?.itemListElement ?? [];
    const displayed = [...html.matchAll(/data-artwork="([^"]+)"/g)].map(m => m[1]);
    const ids = list.map(item => bySlug.get(new URL(item.url).pathname.split("/")[2])?.id);
    if (JSON.stringify(ids) !== JSON.stringify(displayed)) issues.push([path, "free listing mismatch"]);
  }
  if (!path.startsWith("/product/")) {
    for (const match of html.matchAll(/href="\/product\/([^"/?#]+)\/?"/g)) linked.add(match[1]);
    continue;
  }
  const product = bySlug.get(path.split("/")[2]);
  const schema = schemas.find(s => s["@type"] === "Product");
  if (!product || schema?.sku !== product.id) { issues.push([path, "product schema"]); continue; }
  const alt = html.match(/<meta property="og:image:alt" content="([^"]*)"/)?.[1];
  if (product.previewImage) {
    images++;
    const missing = product.formats.filter(f => !alt?.toUpperCase().includes(f.toUpperCase()));
    if (!alt || missing.length || (!product.formats.includes("DXF") && alt.includes("فایل آماده DXF")))
      issues.push([path, "preview formats", missing]);
  }
}
for (const p of products) {
  if (!paths.has("/product/" + p.slug + "/")) issues.push([p.slug, "missing in sitemap"]);
  if (!linked.has(p.slug)) issues.push([p.slug, "no link from listings"]);
}
console.log({ urls: urls.length, products: products.length, images, issues: issues.length });
if (issues.length) {
  console.table(issues.slice(0, 15));
  process.exitCode = 1;
}
