import { createHash } from "node:crypto";
import { appendFile, mkdir, writeFile } from "node:fs/promises";

// Supabase publishable key, already used by the public storefront.
const base = "https://jzzpbmciaqbpqvhvhvzj.supabase.co";
const key = "sb_publishable_T6F0sZFzjpl_FqF1V0AMaA_qJmINNYs";
const mode = process.argv[2];
const productFields = [
  "id", "title", "slug", "category", "price", "originalPrice", "competitivePrice", "dimensions",
  "recommendedThickness", "formats", "machines", "pattern", "defaultMaterial",
  "downloads", "rating", "featured", "cutReady", "isFree", "pricingTier", "previewImage", "previewStlUrl", "catalogName", "tags", "seoTitle",
  "seoDescription", "description", "createdAt",
];
const siteFields = [
  "brandName", "brandSubtitle", "promoText", "primaryColor", "heroBadge",
  "heroTitle", "heroDescription", "heroCtaText", "amazingTitle", "footerAbout",
  "supportPhone", "supportEmail", "copyrightText", "footerTagline", "telegramUrl",
  "eitaaUrl", "instagramUrl", "seoTitle", "seoDescription", "seoKeywords",
  "ogImage", "imageAltTemplate", "keywordClusters", "categoryNavigation", "pageParents", "adPlacements", "resourceNavigation",
  "googleSearchConsoleClientId", "visualBuilder",
];
const pick = (obj, fields) => Object.fromEntries(fields.filter((k) => obj?.[k] !== undefined).map((k) => [k, obj[k]]));
function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === "object") return Object.fromEntries(
    Object.keys(value).sort().map((k) => [k, stable(value[k])])
  );
  return value;
}
async function rows(table, params) {
  const all = [];
  for (let offset = 0; ; offset += 100) {
    const url = new URL("/rest/v1/" + table, base);
    url.search = new URLSearchParams({ ...params, limit: "100", offset: String(offset) });
    const response = await fetch(url, { headers: { apikey: key }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(table + " returned HTTP " + response.status);
    const batch = await response.json();
    if (!Array.isArray(batch)) throw new Error("Invalid " + table + " response");
    all.push(...batch);
    if (batch.length < 100) return all;
  }
}
async function main() {
  if (!["snapshot", "check"].includes(mode)) throw new Error("Use snapshot or check");
  const settings = await rows("settings", { select: "id,data", id: "in.(site_config,custom_pages,zahedancnc_page,corel_course_catalog)", order: "id.asc" });
  if (!settings.some((r) => r.id === "site_config")) throw new Error("Public site settings unavailable");
  const products = await rows("products_public", { select: "id,data", order: "id.asc" });
  const posts = await rows("blog_posts", { select: "slug,data", order: "slug.asc" });
  const content = {
    settings: settings.map((r) => ({ id: r.id, data: r.id === "site_config" ? pick(r.data, siteFields) : r.data })),
    products: products.filter((r) => /^(dxf-\d+|tdxf-\d{4,5}|laser-(ghab|panel|gol)-\d+)$/.test(r.id))
      .map((r) => ({ id: r.id, data: pick(r.data, productFields) })),
    posts,
  };
  const revision = createHash("sha256").update(JSON.stringify(stable(content))).digest("hex");
  if (mode === "snapshot") {
    await mkdir("public", { recursive: true });
    const baseUrl = "https://tarhdxf.ir";
    const listings = products.filter(({ id, data }) =>
      data?.slug && data.title && data.price > 0 &&
      !(data.isFree ?? ["laser-ghab-001", "laser-gol-001", "laser-panel-001", "laser-panel-002"].includes(id))
    ).map(({ data: p }) => ({
      page_url: baseUrl + "/product/" + p.slug + "/", title: p.title,
      price: Math.round(p.price * 10),
      ...(p.originalPrice > p.price ? { old_price: Math.round(p.originalPrice * 10) } : {}),
      availability: "instock", category_name: p.category,
      image_url: p.previewImage?.startsWith("http") ? p.previewImage : baseUrl + (p.previewImage || "/previews/new-001.jpg"),
    }));
    await writeFile("public/torob-products.json", JSON.stringify({ products: listings }));
    // Public slim catalog used by the client storefront when the live sync stalls.
    // Kept in sync here (prebuild) instead of writing files during page render.
    const slimProducts = products
      .filter((r) => /^(dxf-\d+|tdxf-\d{4,5}|laser-(ghab|panel|gol)-\d+)$/.test(r.id))
      .map((r) => pick(r.data, productFields));
    await writeFile("public/catalog-slim.json", JSON.stringify(slimProducts));
    await writeFile("public/publication-revision.json", JSON.stringify({ revision }) + "\n");
    const candidates = products.filter((p) => /^(dxf-\d+|tdxf-\d{4,5})$/.test(p.id) &&
      typeof p.data?.previewImage === "string");
    const slides = [...candidates.filter((p) => p.data.featured), ...candidates.filter((p) => !p.data.featured)].slice(0, 4);
    await mkdir("public/hero-previews", { recursive: true });
    const manifest = {};
    for (const { id, data } of slides) {
      try {
        const url = new URL(data.previewImage);
        if (url.origin !== base || !url.pathname.startsWith("/storage/v1/object/public/dxf-files/")) continue;
        const response = await fetch(url, { signal: AbortSignal.timeout(20000), redirect: "error" });
        const type = response.headers.get("content-type")?.split(";")[0];
        const extension = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png" }[type];
        if (!response.ok || !extension || Number(response.headers.get("content-length")) > 4000000) continue;
        const bytes = Buffer.from(await response.arrayBuffer());
        if (bytes.length > 4000000) continue;
        const file = id + "." + extension;
        await writeFile("public/hero-previews/" + file, bytes);
        manifest[data.previewImage] = "/hero-previews/" + file;
      } catch { /* The original public preview remains the fallback. */ }
    }
    await writeFile("public/hero-previews/manifest.json", JSON.stringify(manifest));
    return;
  }
  let live;
  try {
    const response = await fetch("https://tarhdxf.ir/publication-revision.json?t=" + Date.now(), {
      cache: "no-store", signal: AbortSignal.timeout(20000),
    });
    if (response.ok) live = (await response.json()).revision;
  } catch { /* Missing marker causes a publication. */ }
  const changed = live !== revision;
  console.log(changed ? "Public content changed." : "Public content is up to date.");
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `changed=${changed}\n`);
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });
