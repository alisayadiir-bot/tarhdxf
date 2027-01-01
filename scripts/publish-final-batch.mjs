// Resumable, low-bandwidth batch publisher for D:\TARHDXF_FINAL
// Default mode is DRY RUN (no network writes). Pass --apply to upload & insert.
// Requires env: SUPABASE_URL (optional, defaults to tarhdxf) and SUPABASE_SERVICE_ROLE_KEY.
//
// Usage examples:
//   node scripts/publish-final-batch.mjs --category تاج-و-سرستون --limit 20
//   $env:SUPABASE_SERVICE_ROLE_KEY="..."; node scripts/publish-final-batch.mjs --category تاج-و-سرستون --limit 20 --apply

import fs from "node:fs";
import path from "node:path";
import { createHash } from "node:crypto";

const FINAL_ROOT = "D:/TARHDXF_FINAL";
const MANIFEST_PATH = path.join(FINAL_ROOT, "master-manifest.json");
const STATE_PATH = path.join(FINAL_ROOT, "published-state.json");
const SUPABASE_URL = (process.env.SUPABASE_URL || "https://jzzpbmciaqbpqvhvhvzj.supabase.co").replace(/\/+$/, "");
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

// Map D:\TARHDXF_FINAL folder names -> exact live site category names (src/data/categories.ts)
const LIVE_CATEGORY_MAP = {
  "درب":              { category: "درب و ست ورودی",            pattern: "gate",      machines: ["لیزر فایبر", "لیزر CO2", "CNC روتر", "پلاسما"] },
  "پنل-و-پارتیشن":    { category: "پنل",                       pattern: "geometric", machines: ["لیزر فایبر", "لیزر CO2", "CNC روتر", "پلاسما"] },
  "حاشیه-و-کادر":     { category: "دکوراتیو و تابلو دیواری",   pattern: "islamic",   machines: ["لیزر فایبر", "لیزر CO2", "CNC روتر"] },
  "دکوراتیو-و-تابلو": { category: "دکوراتیو و تابلو دیواری",   pattern: "mountain",  machines: ["لیزر فایبر", "لیزر CO2", "CNC روتر"] },
  "ماندالا-و-سقف":    { category: "ماندالا و گره‌های دایره‌ای", pattern: "mandala",   machines: ["لیزر فایبر", "لیزر CO2", "CNC روتر"] },
  "نرده-و-حفاظ":      { category: "نرده و حفاظ نما",           pattern: "gate",      machines: ["لیزر فایبر", "پلاسما", "CNC روتر"] },
  "نما-پنجره":        { category: "نرده و حفاظ نما",           pattern: "geometric", machines: ["لیزر فایبر", "پلاسما", "CNC روتر"] },
  "تاج-و-سرستون":     { category: "دکوراتیو و تابلو دیواری",   pattern: "islamic",   machines: ["لیزر فایبر", "لیزر CO2", "CNC روتر"] },
  "سنگ-و-بافت":       { category: "پنل",                       pattern: "geometric", machines: ["CNC روتر", "لیزر CO2", "لیزر فایبر"] },
  "ساعت-و-لوازم":     { category: "دکوراتیو و تابلو دیواری",   pattern: "geometric", machines: ["لیزر CO2", "CNC روتر", "لیزر فایبر"] },
  "میز-و-مبلمان":     { category: "مبلمان و سازه فلزی",        pattern: "geometric", machines: ["لیزر فایبر", "پلاسما", "CNC روتر"] },
  "سازه-و-چوبی":      { category: "طرح CNC چوب و MDF",         pattern: "geometric", machines: ["CNC روتر", "لیزر CO2"] },
  "چاقو-و-ابزار":     { category: "دکوراتیو و تابلو دیواری",   pattern: "geometric", machines: ["لیزر فایبر", "پلاسما"] },
};

function parseArgs(argv) {
  const args = { category: "", limit: 50, apply: false, price: 100000, overrides: "" };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--category") args.category = argv[++i] || "";
    else if (argv[i] === "--limit") args.limit = Math.max(1, Number(argv[++i]) || 50);
    else if (argv[i] === "--price") args.price = Math.max(1000, Number(argv[++i]) || 100000);
    else if (argv[i] === "--overrides") args.overrides = argv[++i] || "";
    else if (argv[i] === "--apply") args.apply = true;
  }
  return args;
}

function previewHash(filePath) {
  return createHash("sha256").update(fs.readFileSync(filePath)).digest("hex").slice(0, 12);
}

function loadState() {
  if (!fs.existsSync(STATE_PATH)) return { uploaded: {}, skippedLive: [] };
  return JSON.parse(fs.readFileSync(STATE_PATH, "utf8"));
}

function saveState(state) {
  fs.writeFileSync(STATE_PATH, JSON.stringify(state, null, 2), "utf8");
}

function mimeForExt(ext) {
  switch (ext.toLowerCase()) {
    case ".webp": return "image/webp";
    case ".dxf": return "application/dxf";
    case ".svg": return "image/svg+xml";
    case ".zip": return "application/zip";
    case ".cdr": return "application/octet-stream";
    case ".dwg": return "application/octet-stream";
    case ".stl": return "model/stl";
    default: return "application/octet-stream";
  }
}

async function uploadStorage(bucket, objectPath, filePath, contentType) {
  const body = fs.readFileSync(filePath);
  const res = await fetch(`${SUPABASE_URL}/storage/v1/object/${bucket}/${objectPath}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVICE_KEY}`,
      apikey: SERVICE_KEY,
      "Content-Type": contentType,
      "x-upsert": "false",
    },
    body,
  });
  if (!res.ok) {
    const text = await res.text();
    // 409 / Duplicate means already uploaded — safe to treat as idempotent!
    if (res.status === 409 || text.includes("already exists") || text.includes("Duplicate")) return { ok: true, existed: true };
    throw new Error(`Storage ${bucket}/${objectPath} failed (${res.status}): ${text.slice(0, 200)}`);
  }
  return { ok: true, existed: false };
}

async function upsertProduct(row) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/products`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SERVICE_KEY}`,
      apikey: SERVICE_KEY,
      "Content-Type": "application/json",
      Prefer: "resolution=ignore-duplicates,return=minimal",
    },
    body: JSON.stringify(row),
  });
  if (!res.ok) {
    throw new Error(`DB insert ${row.id} failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (!args.category || !LIVE_CATEGORY_MAP[args.category]) {
    console.error("Valid --category values:", Object.keys(LIVE_CATEGORY_MAP).join(", "));
    process.exit(1);
  }
  if (args.apply && !SERVICE_KEY) {
    console.error("Missing SUPABASE_SERVICE_ROLE_KEY env variable. Refusing to run --apply.");
    process.exit(1);
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, "utf8"));
  const state = loadState();
  const catMeta = LIVE_CATEGORY_MAP[args.category];

  // Fetch existing live product IDs (public read) to prevent duplicates with current catalog
  const mock = fs.readFileSync("src/data/mockData.ts", "utf8");
  const anonKey = (mock.match(/supabaseAnonKey:\s*"([^"]+)"/) || [])[1];
  const liveIds = new Set();
  if (anonKey) {
    for (let off = 0; off < 5000; off += 200) {
      const r = await fetch(`${SUPABASE_URL}/rest/v1/products_public?select=id&order=id.asc&limit=200&offset=${off}`, {
        headers: { apikey: anonKey },
      });
      if (!r.ok) break;
      const page = await r.json();
      if (!Array.isArray(page) || !page.length) break;
      for (const row of page) liveIds.add(row.id.toLowerCase());
      if (page.length < 200) break;
    }
  }

  // Pre-compute preview hashes across the manifest to block blank/duplicate placeholder previews
  const previewCounts = new Map();
  for (const m of manifest) {
    if (!m.cleanPreview) continue;
    const p = path.join(FINAL_ROOT, m.cleanPreview);
    if (!fs.existsSync(p)) continue;
    const h = previewHash(p);
    previewCounts.set(h, (previewCounts.get(h) || 0) + 1);
  }

  const overrideMap = new Map();
  if (args.overrides && fs.existsSync(args.overrides)) {
    const raw = JSON.parse(fs.readFileSync(args.overrides, "utf8"));
    for (const row of Array.isArray(raw) ? raw : Object.values(raw)) {
      if (row && row.id) overrideMap.set(String(row.id).toUpperCase(), row);
    }
  }

  let blockedBadPreview = 0;
  const candidates = manifest.filter((m) => {
    if (m.category !== args.category) return false;
    if (!m.cleanPreview || !m.framedPreview) return false;
    if (state.uploaded[m.sha256]) return false;
    const p = path.join(FINAL_ROOT, m.cleanPreview);
    if (!fs.existsSync(p) || (previewCounts.get(previewHash(p)) || 0) > 1) {
      blockedBadPreview++;
      return false;
    }
    const orig = (m.originalPath || "").toLowerCase();
    if ([...liveIds].some((id) => id.length >= 6 && orig.includes(id))) return false;
    return true;
  });

  const batch = candidates.slice(0, args.limit);
  let totalBytes = 0;
  for (const m of batch) {
    totalBytes += fs.statSync(path.join(FINAL_ROOT, m.file)).size;
    totalBytes += fs.statSync(path.join(FINAL_ROOT, m.cleanPreview)).size;
  }

  console.log(JSON.stringify({
    mode: args.apply ? "APPLY" : "DRY_RUN",
    categoryFolder: args.category,
    liveCategory: catMeta.category,
    liveProductsChecked: liveIds.size,
    blockedDuplicateOrBlankPreviews: blockedBadPreview,
    overridesLoaded: overrideMap.size,
    remainingCandidates: candidates.length,
    batchCount: batch.length,
    estimatedUploadMB: +(totalBytes / 1048576).toFixed(2),
  }, null, 2));

  if (!args.apply) {
    console.log("Sample items:", batch.slice(0, 5).map((m) => ({ id: m.id.toLowerCase(), title: m.title, format: m.format })));
    return;
  }

  let ok = 0, failed = 0;
  for (const m of batch) {
    const id = m.id.toLowerCase();
    const ext = path.extname(m.file).toLowerCase();
    const privPath = `catalog-v2/${id}${ext}`;
    const pubImgPath = `catalog-v2/${id}.webp`;
    try {
      await uploadStorage("dxf-files", pubImgPath, path.join(FINAL_ROOT, m.cleanPreview), "image/webp");
      await uploadStorage("dxf-private", privPath, path.join(FINAL_ROOT, m.file), mimeForExt(ext));
      const previewUrl = `${SUPABASE_URL}/storage/v1/object/public/dxf-files/${pubImgPath}`;
      const ov = overrideMap.get(m.id.toUpperCase()) || {};
      const title = ov.title || m.title;
      const categoryName = ov.category || catMeta.category;
      const productData = {
        id,
        slug: id,
        title,
        category: categoryName,
        catalogName: title.split("|")[0].trim(),
        price: args.price,
        pricingTier: "standard",
        isFree: false,
        cutReady: false,
        dimensions: "مطابق ابعاد فایل؛ پیش از برش بررسی شود",
        recommendedThickness: "متناسب با متریال و تنظیمات دستگاه",
        formats: [m.format],
        machines: catMeta.machines,
        pattern: ov.pattern || catMeta.pattern,
        defaultMaterial: "blackIron",
        downloads: 0,
        rating: 0,
        tags: Array.isArray(ov.tags) && ov.tags.length ? ov.tags : [args.category.replace(/-/g, " "), m.format, "طرح برش لیزر"],
        previewImage: previewUrl,
        privateFilePath: privPath,
        seoTitle: ov.seoTitle || `${title} | tarhdxf`,
        seoDescription: ov.seoDescription || `${title} — پیش‌نمایش، فرمت و مشخصات فایل را پیش از خرید و برش بررسی کنید.`,
        description: ov.description || `${title}. این طرح از مجموعهٔ یکپارچه tarhdxf آماده شده است؛ پیش از اجرای نهایی، مقیاس و مسیرهای برش را در نرم‌افزار کارگاهی کنترل کنید.`,
        createdAt: new Date().toISOString(),
      };
      await upsertProduct({ id, data: productData });
      state.uploaded[m.sha256] = { id, category: args.category, at: new Date().toISOString() };
      saveState(state);
      ok++;
      if (ok % 10 === 0) console.log(`Uploaded ${ok}/${batch.length}...`);
    } catch (e) {
      failed++;
      console.error(`Failed ${id}:`, e.message);
    }
  }
  console.log(JSON.stringify({ done: true, ok, failed }));
}

main().catch((e) => { console.error(e); process.exit(1); });
