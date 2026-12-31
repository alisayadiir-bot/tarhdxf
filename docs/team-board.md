# Tarhdxf team board

| Work | Owner | Status | Evidence |
| --- | --- | --- | --- |
| Storefront visual system | Storefront | Done | Responsive home, category and product styling reviewed |
| Admin navigation and dashboard | Admin | Done | Scoped styles, product toolbar and clearer save feedback |
| Product creation | Lead | Done | Authenticated insert, validation and optional fields |
| Integration and smoke tests | QA | Done | Typecheck and isolated production build passed; Edge checks at 390 and 1440 px |
| Release verification | Lead | Backlog | Check deployment separately after an authorized release |

Authenticated admin actions and real uploads were not exercised in browser QA.

- Zahedan workshop and Corel · Lead · Three original single-solid STL samples and matching renders, Telegram, advertising placement, sample courses and Aparat lessons. Local TypeScript and mesh checks passed.
- Lead | Home navigation and workshop placement | Direct workshop and Corel links, calculator in More, workshop CTA before SEO guide. TypeScript passed. Live checks tracked in release report.
- Lead | Corel free video gallery | Responsive illustrated cards, on-demand Aparat dialog and navigation. TypeScript passed. Existing admin list preserved.
- Lead | Video and local SEO | Five verified Aparat dates/durations, own WebP covers, video sitemap extension, workshop opening hours. TypeScript passed. Both URLs initially unknown in Search Console.
- Admin engineer | AdminNavigation and admin route | All 20 sections retained. SSR checked active states and invalid sections. Persian search, history, dashboard links and mobile menu updated. Authenticated live actions untested.
- Lead | Shared catalog artwork and site identity | Provided WebP frame and logo, format labels from product records, unframed zoom. TypeScript passed. Local Chrome widths 320/390/1280, 12/12 initial cards with decoded photos, preview dialog, detail, free and admin HTTP 200. Deployment checked separately.

## Membership deployment handoff

Windows Chrome SQL Editor reached through Computer Use. Read-only preflight on tarhdxf returned checkout_private.order_access absent, checkout_private.memberships absent, and zero standard products. Check again before activation. Local TypeScript and mocked checkout tests passed earlier. No live migration or payment was part of those tests. Verify actual product eligibility, displayed prices, OTP delivery, protected order access and BitPay callback before enabling sales. Preserve the existing working tree and unrelated edits.

## Review b62f2b6
- Lead | Live Chrome at 320, 390, 1280 | Home, tdxf-0732, free, zahedancnc and panel showed no horizontal overflow. No page errors observed.
- checkout_review | Cart cleared before payment confirmation. Pending membership has zero eligible products in last SQL preflight and lacks cross-device recovery.
- admin_review | Paid order rejection, optimistic update rollback, concurrent quick edits require fixes.
- seo_review | Free product CTA and offer metadata, curated fallback resurrection and hardcoded DXF captions need review.

## Audit repair verification
- Local TypeScript and mocked BitPay and legacy download checks passed. PostgreSQL-compatible PGlite tests ran all three checkout SQL files and passed eligibility, activation, expiry, BitPay vs transfer pricing and authenticated order-history checks.
- Live migrations and deployment pending. Eligibility requires explicit review of products. Orders placed before verified account association keep their original access path.

## Follow-up fixes and local build verification
- Updated `docs/membership-release.md` SQL order to include `customer-order-history.sql` before `checkout-membership.sql`.
- Fixed BitPay return timing in `src/app/panel/page.tsx` (lookup order via `readServerCheckout` / `customer_order_history` when not yet in memory; guard cart clearing with `alreadyPaid`) and returned `alreadyPaid` from `verifyBitpayPayment`.
- Merged account `remoteOrders` with token-tracked and current-user local orders in `src/app/panel/page.tsx` without duplicates; aligned `gatewayOrder` lookup with `userOrders`.
- Synced BitPay/member price display in `src/components/ProductPreviewModal.tsx` and `src/components/CategoryLandingClient.tsx`.
- Removed stray UTF-8 BOMs from `src/app/sitemap.ts` (mid-file line 2), `src/app/blog/page.tsx`, and `src/app/robots.ts`; added `.next-validation/`, `.release-check-*/`, `.wood-tools/`, `/build*.log`, and `/tsc*.log` to `.gitignore`.
- Local verification passed: `npx tsc --noEmit` (exit 0) and `npm run build` (203/203 static pages exported). Live Supabase migrations, Edge Function deploys, and GitHub Pages push remain pending.

## Live deployment and Supabase SQL migration status
- GitHub Pages deploy succeeded for commit `2f95dcd` (run `52127822680`); live checks returned HTTP 200 for `/`, `/sitemap.xml`, `/robots.txt`, `/free/`, `/panel/`, and `/blog/lightburn-dxf-import-scale-units/`. `NEXT_PUBLIC_SERVER_CHECKOUT` and `NEXT_PUBLIC_MEMBERSHIP_CHECKOUT` remain unset in GitHub variables.
- Executed `checkout-server-foundation.sql`, `customer-order-history.sql`, and `checkout-membership.sql` in order on Supabase project `tarhdxf` (`jzzpbmciaqbpqvhvhvzj`). Post-migration verification confirmed all 4 tables, `account_id` column, and all 6 functions exist; `orders_count = 28`, `products_count = 625`, `managed_orders_count = 0`, `eligibleCount = 0`, `planPrice = 29000`, `memberPrice = 18000`, `singlePrice = 39000`.
- Remaining blockers before enabling server checkout / membership: (1) Edge Functions `checkout-order` not yet deployed, and `bitpay-payment`/`download-dxf` updates not yet redeployed; (2) Supabase custom SMTP is not configured, so Magic Link template is locked to `{{ .ConfirmationURL }}` (cannot add `{{ .Token }}` for OTP yet); (3) secrets `SERVER_CHECKOUT_ENABLED`, `MEMBERSHIP_CHECKOUT_ENABLED`, and `CHECKOUT_STORE_ORIGIN` are not set; (4) `0` products are marked `pricingTier = 'standard'`.

## Magic Link auth and Edge Functions rollout (safe-off state)
- Switched customer membership sign-in from 6-digit OTP to Magic Link (`src/lib/customerAuth.ts`, `src/components/CustomerMembership.tsx`, `docs/membership-release.md`), verified `npx tsc --noEmit` and `npm run build` (203/203), and pushed commit `820af2a`.
- Supabase Auth URL Configuration updated: Site URL = `https://tarhdxf.ir`, Redirect URLs includes `https://tarhdxf.ir/panel/`.
- Added Supabase Edge Function secrets: `CHECKOUT_STORE_ORIGIN=https://tarhdxf.ir`, `SERVER_CHECKOUT_ENABLED=false`, `MEMBERSHIP_CHECKOUT_ENABLED=false` (existing secrets untouched).
- Deployed Edge Functions with `verify_jwt: false`: `checkout-order` (v1, ACTIVE), `bitpay-payment` (v5, ACTIVE), and `download-dxf` (v12, ACTIVE).
- Remaining before turning sales on: flip `SERVER_CHECKOUT_ENABLED=true` and GitHub variable `NEXT_PUBLIC_SERVER_CHECKOUT=true` (after verifying one test checkout); for membership, mark reviewed products as `pricingTier = 'standard'` in admin before flipping `MEMBERSHIP_CHECKOUT_ENABLED=true` and `NEXT_PUBLIC_MEMBERSHIP_CHECKOUT=true`.

## Server checkout activation
- Enabled `SERVER_CHECKOUT_ENABLED=true` in Supabase Edge Function secrets while keeping `MEMBERSHIP_CHECKOUT_ENABLED=false`.
- Live `checkout-order` smoke tests returned `HTTP 403 {"error":"دسترسی سفارش معتبر نیست."}` for `{"action":"read"}` without a token and `HTTP 503 {"error":"خرید عضویت هنوز فعال نشده است."}` for `{"action":"membership"}`.
- Set GitHub variable `NEXT_PUBLIC_SERVER_CHECKOUT=true` (`NEXT_PUBLIC_MEMBERSHIP_CHECKOUT` remains unset) and dispatched `deploy.yml` run `52137498084`.

## Membership release recheck
- GitHub Pages run 52138297057 succeeded for ba83e25. GitHub has NEXT_PUBLIC_SERVER_CHECKOUT=true and the membership variable is absent.
- Chrome returned 403 for both the production project dashboard and the Supabase dashboard root. No SQL, function settings, or catalog records were changed in this recheck.
- Applied verified Supabase pricing migration. Live status returns 616 eligible designs, 100000 single, 50000 with membership, 50000 for 30 days. Membership activation and end-to-end payment are pending.

## Live membership activation
- Published checkout-order v3 via Supabase CLI, retaining the existing gateway authentication setting. Enabled the membership backend and frontend flags. GitHub Pages deployment 52329386223 succeeded.
- Live site showed the half-price offer and opened the membership panel with the 50000 Toman plan and email sign-in. The live endpoints enforced sign-in and order-token checks and rejected an empty single-purchase cart.
- Live database read-only query found 22 paid orders linked to existing private files. Local SQL and mocked payment/download checks passed. No live payment or customer-authorized file download was performed.

## Telegram export review
- Read-only inventory of the completed December 29 Telegram export found 568 physical DXF files, 532 unique contents and one content hash absent from the compared local sources. The new candidate is forwarded and has an adjacent preview candidate only. Catalog presence, image pairing and resale rights require separate verification. No live changes.

## Free downloads and sale controls
- Lead integrates reversible free flags, guarded admin bulk change, cart reconciliation, membership eligibility and commerce feeds.
- admin_catalog delivered sale modes, filter and guarded custom-category deletion. free_shop delivered catalog actions and paginated search. seo_catalog aligned structured offers, metadata and category copy.
- Local verification passed. TypeScript, static export (203 pages, 152 catalog fixture), mobile search and pagination with simulated download, PGlite campaign with rollback and exclusions, checkout and renewal regression checks. Remote status tracked separately.
- Pushed c1c257b to origin/main. Checkout regression verified free items and empty-benefit memberships are rejected, paid history retained and manual/standard paths can reopen. Live data unchanged by this run. Supabase management returned 451. Desktop capture timed out twice, GitHub Actions and public verification timed out. Live rollout and download remain unverified.
- Revised per-product scope only. Removed the bulk campaign and extra home promotions locally. Local build and isolated mobile UI passed with simulated data. Category choice added one free item to the free page and switched the home CTA. Restoring its original category returned the paid CTA, retaining price and category. No deployment or live changes for this revision.
- Published per-product free category revision f23f58c. GitHub Pages run 52897987171 succeeded. Public admin HTML and bundle returned HTTP 200 with category and free option present, both bulk labels absent. Free page returned HTTP 200 and nine listings. No live catalog writes.

## Post-ChatGPT audit and targeted upgrades
- Verified uncommitted SEO refactor passes `npx tsc --noEmit`, `npm run build` (203/203), `check-free-export.mjs`, and `check-seo-export.mjs` (`urls: 190, products: 152, images: 152, issues: 0`).
- Added `noindex, nofollow` + Persian titles via `src/app/admin/layout.tsx` and `src/app/page-view/layout.tsx` (previously `/admin/` rendered `<title>tarhdxf</title>` without `noindex`).
- Added Persian RTL `src/app/not-found.tsx` and `src/app/error.tsx` fallback routes.
- Completed `twitter` card metadata and `#organization` `@id` references in `src/app/blog/[slug]/page.tsx`.
- Hardened `supabase/functions/bitpay-payment/index.ts` final `paid` transition with `.eq("status", "pending_verification")` and idempotent re-read for concurrent callbacks (local code updated; Edge Function redeploy pending).
- Not pushed or redeployed yet so the existing uncommitted SEO edits remain under user review.

## Live deploy, torob-feed, and public products view
- Pushed `80354dd` (GitHub Pages run `52902574510` succeeded); verified live HTTP 200 and `noindex=True` on `/admin/` and `/page-view/`, plus `twitter=True` on blog articles.
- Redeployed `bitpay-payment` v8 (`ACTIVE`, `verify_jwt: false`) with atomic `pending_verification -> paid` guard.
- Verified Storage buckets: `dxf-private` is Private (`public: false`) and `dxf-files` is Public (`public: true`).
- Redeployed `torob-feed` v12 (`ACTIVE`, `verify_jwt: false`); live smoke test returned HTTP 200, 605 paid products, 0 zero-price, 0 legacy free items.
- Created `public.products_public` view (`security_invoker = false`, stripping `privateFilePath` and `dxfFileUrl`); verified 614/614 rows and `leaked_count = 0`. Switched public reads (`src/lib/db.ts`, `src/data/publishedCatalog.ts`, `scripts/publication-revision.mjs`) and legacy download flow (`src/app/panel/page.tsx`); full live-backed build exported 636/636 pages with `check-seo-export.mjs` returning `{ urls: 623, products: 567, images: 567, issues: 0 }`.

## Customer panel upgrade, bidirectional sync & admin refactor
- Executed `supabase/order-notes-sync.sql` on Supabase (`jzzpbmciaqbpqvhvhvzj`, HTTP 201) and confirmed via `pg_proc`: both `public.customer_order_history()` and `public.read_checkout_order(text, uuid)` return `has_admin_note = true`.
- Upgraded `src/app/panel/page.tsx`: Overview KPIs + pending payment banner for Magic Link and token-order users (`hasPanelAccess`), `سفارش‌ها` vs `فایل‌های من` download library switcher, search/status filters, 1-click Copy Order ID, scrollable mobile tabs, digits-only mobile sanitization, prominent `پیام پشتیبانی` (`order.adminNote`) on non-rejected orders too, and admin-only `بازگشت به پنل مدیریت` link (`/admin/`).
- Refactored `src/app/admin/page.tsx` (`3593` -> `2881` lines): extracted `OrdersManagerTab.tsx`, `CustomRequestsTab.tsx`, `CouponsTab.tsx`, `AccountingTab.tsx`, `SmsEngineTab.tsx`, and shared `orderUtils.ts`; merged duplicated private-file upload handlers into `handleUploadPrivateAsset`; added header `پنل مشتری` link (`/panel/`), pending `custom-orders` badge, inline `adminNote` editor (`saveAdminOrderNote` / `updateOrderNote`), inline `designerNote` editor, 1-click Copy Order ID, and deep-links to `/panel/?tab=downloads` and `/panel/?tab=requests`.
- Local verification passed: `npx tsc --noEmit` (exit 0), `npm run build` (636/636 static pages exported), `check-free-export.mjs` passed, and `check-seo-export.mjs out` returned `{ urls: 623, products: 567, images: 567, issues: 0 }`.
- Live deployed: commit `3b458bd` (GitHub Pages run `52909847504`, build 55s / deploy 8s); live HTTP 200 verified on `/`, `/panel/`, `/admin/`, `/free/`.

## Admin frame preview composer & local archive consolidation
- Added `src/components/admin/FramedPreviewComposer.tsx` and wired it into both Add Product and Edit Product in `src/app/admin/page.tsx`: live black-and-red `/product-frame.webp` preview with dynamic format ribbon, `contain`/`cover` fit toggle, Zoom/Width/Height/X/Y sliders, default-locked aspect ratio with distortion warning, window-fitted WebP upload (avoiding double-framing on the live site), and full `800×800` framed WebP download for social sharing.
- Removed `decoding="async"` in `src/components/ProductArtwork.tsx` so scrolled product previews paint promptly.
- Local archive consolidation (strictly local, zero live catalog changes): merged `پیش‌نمایش-نامطمئن`, `نیازمند-تطبیق-یا-ویرایش`, and unique `سازه ها` items into `D:\tarhdxf_products\بازبینی-واردات\مرتب-شده\` (`2,753` entries in `mapping.json`, 8 duplicates skipped, 0 copy errors), and removed the two merged source folders.

## P0/P1 audit fixes & support UI tweak
- `FloatingSupport.tsx`: centered red header with only «پشتیبانی سریع» visible (brand name, icon, subtitle hidden) and dynamic open/close `aria-label`.
- Removed hardcoded `"tarh-sms-2026-secret"` default from client bundle (`src/data/mockData.ts`, `src/app/admin/page.tsx`, `src/components/admin/SmsEngineTab.tsx`).
- Removed invisible `FAQPage` JSON-LD from `src/components/StorefrontHome.tsx` (visible `/faq/` keeps real `FAQPage` schema).
- Neutralized Excel CSV formula injection (`= + - @ \t \r`) in `src/components/admin/AccountingTab.tsx`.
- Added `.replace(/</g, "\\u003c")` to JSON-LD in `src/app/custom-design/page.tsx` and `src/app/faq/page.tsx`.
- Fixed 404 prefetch to `/pages/اموزشcoreldraw/` in `src/components/EditorialFeed.tsx` (now links to `/category/training-courses/` with `prefetch={false}`).
- Restored `decoding="async"` in `src/components/ProductArtwork.tsx`.
- Removed unused temp file `head-torob.tmp.json` (left `scripts/stage-batch-0810.mjs` untouched).
- Created `supabase/lock-sync-payment-fn.sql` (`search_path = ''` + `revoke all` from `public, anon, authenticated`) and executed on Supabase (`jzzpbmciaqbpqvhvhvzj`). Verified via `pg_proc`: `proconfig = ["search_path=\"\""]`, `anon_exec = false`, `auth_exec = false`.
- Deleted all 7 orphaned non-image files (`referenced_by = NULL`) from public bucket `dxf-files` via Supabase Storage UI (`dxf-art-004`, `dxf-firepit-01`, `dxf-mot-09`, `test-check.zip`, `products/release-all/__probe__.txt`, `cdr-d-0001.cdr`, `cdr-d-0002.cdr`); verified only auto-generated `products/release-all/.emptyFolderPlaceholder` remains (`dxf-private` untouched).
- Fixed oversized desktop hero card on `/category/*/` by scoping `.storefront-hero > .grid { min-height: 330px; }` to `.storefront-home` in `src/app/globals.css` and adding `.category-hero > .grid { min-height: 0; }`, plus raising format/machine metadata text to `text-xs sm:text-sm` in `src/components/CategoryLandingClient.tsx`.
- Local verification passed: `npx tsc --noEmit` (exit 0), `npm run build` (636/636 pages), `check-free-export.mjs` passed, `check-seo-export.mjs out` returned `{ urls: 623, products: 567, images: 567, issues: 0 }`.
- Live deployed: commit `ee8dae7` (GitHub Pages run `53008955796` succeeded).
