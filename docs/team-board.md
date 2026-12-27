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
