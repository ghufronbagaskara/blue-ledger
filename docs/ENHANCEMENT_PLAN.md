# BlueLedger — Frontend Enhancement Sprint

> Status snapshot: **Phase 0–7 finalization DONE enough for demo** · remaining work is narrow QA/V1 hardening.
> Web app builds green (`npm run build`, 21 routes). Backend `credits.py` compiles.

## Context

Backend audit: **all 8 routers are real and DB-backed** (auth, projects, MRV/Sentinel-2,
credits + SHA-256 hash-chain, marketplace, community wallet/missions, copilot RAG, verifier).
Nothing in the API is a meaningful stub.

The weak point — and what a jury actually sees — was the **frontend presentation layer**:

1. **Expiring images** — every hero/gallery/card image was a temporary Google Stitch CDN URL
   (`lh3.googleusercontent.com/aida-public/…`) that can 404 mid-demo.
2. **Mocks ignoring the real backend** — the worst was `project/[slug]` ignoring the slug and always
   rendering "Mangrove Berau". Explorer KPIs, buyer/community dashboards, certificate preview, ESG — all static.
3. **Hand-drawn SVG "charts"** — no tooltips/axes/interactivity.
4. **Dead controls** — marketplace filters/sort, ESG export, certificate row-select, buyer chart toggle.
5. **No loading/empty/error states**.

Goal: comprehensive visual + functional uplift, every screen showing **real data**.
Per request: **no tests-first** (the project has no test runner; correctness verified via build + manual e2e).

## Decisions (confirmed with user)

| Topic | Choice |
|---|---|
| Images | Commit **local** photos to `/public` (demo-ready, offline-safe) |
| Charts | Add **Recharts** |
| Motion | Add **framer-motion** |
| Scope | **Both** — visual polish AND wire mock pages to the real backend |

## Design constraints

Dark "Ocean Ink + Gold" tokens live in `apps/web/src/app/globals.css` `@theme`:
`primary #d4af37`, `secondary/cyan #38bdf8`, `background #020617`, surface elevation ramp,
`outline`/`outline-variant`. Fonts: Space Grotesk (display), Inter (body). Utilities:
`.glass-panel`, `.glass-panel-glow`, `.hero-gradient`, `.text-glow`, `.glow-line`, `.scrollbar-hide`.
All new components consume these tokens (e.g. Recharts `stroke="#38bdf8"`).

---

## Phase status

| Phase | Scope | Status |
|---|---|---|
| 0 | Foundation: deps, backend registry endpoints, shared components, local images | ✅ DONE |
| 1 | Public showcase: landing, explorer, project/[slug] | ✅ DONE |
| 2 | Buyer workspace: dashboard, marketplace, certificates, ESG | ✅ DONE |
| 3 | Community workspace: dashboard, payout, missions/mrv/copilot/projects | ✅ DONE |
| 4 | Verifier workspace polish | ✅ DONE |
| 5 | Cross-cutting: states, shell, login, a11y, replace alert/prompt | ✅ PARTIAL |
| 6 | Phase 7A workspace data hardening + public mobile/motion polish | ✅ DONE |
| 7 | Finalization: review notes, Field App offline queue, PWA baseline, rich seed, demo docs | ✅ DONE |

---

## ✅ Phase 0 — Foundation (DONE)

**Dependencies** — added `recharts@3.9` + `framer-motion@12.41` via **pnpm** (repo is a pnpm workspace;
`npm install` fails on the maplibre postinstall — use `pnpm add` here).

**Local images** — all 11 unique Stitch CDN URLs across `src/` were downloaded and committed to
`apps/web/public/img/s-<sha1>.png`, and every reference in `src/` rewritten from the `lh3…` URL to
`/img/s-<hash>.png` (zero CDN refs remain). See `public/img/CREDITS.md`.
*Note:* Wikimedia Commons download was blocked by their robot policy; the working approach was
localizing the already-curated Stitch images (kills expiry, keeps intended visuals).

**Shared components** (new, in `apps/web/src/components/`):
- `charts.tsx` — `AreaTrend`, `Bars`, `Sparkline` (Recharts, themed to tokens, dark tooltip).
- `motion.tsx` — `FadeIn`, `Reveal` (scroll-in), `Stagger` + `StaggerItem`, `CountUp` (animated KPI numbers).
- `states.tsx` — `Skeleton`, `EmptyState`, `ErrorState`.
- `ui.tsx` — `Badge` (tone pill), `StatCard`, `Modal` (framer-motion AnimatePresence).
- `home-stats.tsx` — landing stats band island (real `/registry/stats` + CountUp + fallback).

**Backend — public read endpoints** added to `services/api/app/routers/credits.py`
(public, no auth; gated to `status in ('verified','active','monitoring')`):
- `GET /registry/stats` → `{ area_ha, tco2e, projects, partners }` (landing + explorer KPIs).
- `GET /registry/projects` → list: id, name, activity_type, status, area_ha, ndvi, available_tco2e,
  price_per_tco2e, centroid lat/lng, hero evidence url (explorer markers + featured).
- `GET /registry/projects/{pid}` → detail: + boundary GeoJSON, evidence photos, `mrv_timeseries`,
  methodology, vintage (the public `project/[slug]` page).
  *ponytail: slug = project UUID; no slug column.*

---

## ✅ Phase 1 — Public showcase (DONE)

| Page | File | What changed |
|---|---|---|
| Landing | `src/app/page.tsx` | Stats band → `<HomeStats>` (real `/registry/stats`, CountUp); `<Reveal>` on flywheel + bento; fixed dead hero CTA → `/explorer` and footer Platform links → routes. |
| Explorer | `src/app/explorer/page.tsx` | KPI sidebar → `/registry/stats` (CountUp); markers + featured → `/registry/projects`; **search box now filters** the featured list; curated fallback when registry empty. |
| Project page | `src/app/project/[slug]/page.tsx` | **Fully data-driven.** UUID slug → `/registry/projects/{id}`; non-UUID/empty → curated fallback. Real metrics/price/vintage/health; historic chart = `AreaTrend` over real `mrv_timeseries`; gallery from evidence photos; **Share** uses `navigator.share`; QR box links to `/explorer`. |

Demo-safety pattern (used throughout): fetch real data, **fall back to curated content** when the DB
is empty so no public page is ever blank.

---

## ✅ Phase 2 — Buyer workspace (DONE)

| Page | File | What changed |
|---|---|---|
| Dashboard | `src/app/buyer/page.tsx` | KPIs from `/buyer/impact` with `CountUp`; **impact chart = real cumulative tCO₂e** from `/buyer/certificates` via `AreaTrend`; **1Y/ALL toggle works**; real cert table; `Skeleton` while loading. |
| Marketplace | `src/app/buyer/marketplace/page.tsx` | **Working filters** (search, Jenis, Keyakinan) + **sort** (tCO₂e / price asc/desc), all client-side over `/market/listings`; map markers + the stat panel (total tCO₂e, listing count) reflect the filtered set; empty state. |
| Certificates | `src/app/buyer/certificates/page.tsx` | **Row-select drives the preview panel** (real serial, tCO₂e, **real SHA-256 hash**, status, date); working search + vintage filter; **real pagination** (6/page). |
| ESG report | `src/app/buyer/esg/page.tsx` | **Controlled form** (period, project checkboxes, format, toggles); A4 preview reflects selections + real `/buyer/impact` + `/buyer/certificates`; chart = `AreaTrend`; **export works** — CSV/Excel via `Blob` download, PDF via `window.print()` (added `print:` classes to hide the sidebar). |

---

## ✅ Phase 3 — Community workspace (DONE)

| Page | File | Planned work |
|---|---|---|
| Dashboard | `src/app/community/page.tsx` | Real `/community/dashboard`: profile, KPI, alerts, revenue chart, project portfolio, skeleton/error states. |
| Payout | `src/app/community/payout/page.tsx` | Real `/community/wallet` + `/community/payout`; modal withdrawal; no prompt/alert; real revenue chart. |
| Missions / MRV / Copilot / Projects | `src/app/community/{missions,mrv,copilot,projects}/page.tsx` | Real endpoints with loading/error/empty states; no mock fallback in missions. |

## ✅ Phase 4 — Verifier workspace polish (DONE)

`src/app/verifier/{page,compare,methodology,audit}/page.tsx`: live queue/review actions,
satellite-vs-field compare, methodology editor, audit trail, hash-chain verification, and alert scan.
These pages hit real endpoints.

## ✅ Phase 5/6 — Cross-cutting + Phase 7A Polish (PARTIAL, ACTIVE)

- Workspace data hardening: buyer/community operational pages no longer use fake workspace fallback data.
- `WorkspaceShell` (`src/components/workspace-shell.tsx`): notification bell backed by `/notifications`; route nav wired.
- MRV Studio: satellite scan preview, staggered metric reveal, count-up carbon output.
- Public Explorer: mobile cockpit sheet, serial verification, and responsive panels.
- Public project detail: animated registry metrics, responsive gallery, mobile nav sizing.
- Calculator: count-up total/emission equivalence and staggered contribution bars.
- Verifier queue: negative decisions require notes; backend enforces and UI opens a reason modal.
- Verifier compare: photo evidence grid with GPS/timestamp metadata.
- Field App: local offline evidence queue with manual/online sync, plus PWA baseline manifest/service worker.
- Seed: 23 users, 14 projects, 27 field evidences, 16 listings, paid/pending/cancelled orders, payouts, notifications, deforestation alerts, and richer status coverage.
- Demo guide: `DEMO.md`.
- `src/app/login/page.tsx`: controlled inputs, role-selector cards, polish.
- Remaining cross-cutting work: mobile visual QA, deeper accessibility pass, and screenshot review.
- A11y basics: `alt` on images, `aria-label` on icon-only buttons, focus rings.
- React Bits note: useful Aurora/SplitText effects were reviewed but skipped because the available snippets require
  extra GSAP/OGL dependencies; current polish uses existing Framer Motion helpers.

---

## Verification

- Per batch: `npx tsc --noEmit`, `npx eslint src`, `npm run build` — **all green** through Phase 2.
- Backend: `python -m py_compile app/routers/credits.py` — OK.
- Remaining manual e2e (do before judging): bring up DB + API + web, click every route, confirm real
  data renders, images load offline, charts show tooltips, no inert buttons.

## Deliberate simplifications (ponytail ledger)

- Images: fixed reused set in `/public`, not an asset pipeline.
- ESG PDF: `window.print()` print-stylesheet, not a server-rendered PDF.
- Marketplace filters: client-side over the fetched list (small N), no backend filter params.
- Public project slug = UUID, no slug column.
- Extracted only `StatCard`/`Badge`/`Modal`/charts/motion/states — not a full design system.
- Explorer search filters the featured list, not the map markers (avoids re-instantiating the map per keystroke).
