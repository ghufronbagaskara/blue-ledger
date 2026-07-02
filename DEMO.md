# BlueLedger Demo Guide

Panduan singkat untuk menjalankan demo end-to-end BlueLedger.

## Quick Start

```powershell
pnpm setup
pnpm seed
pnpm dev
```

Jika database perlu dibersihkan total:

```powershell
pnpm db:reset
```

URL lokal:
- Web: `http://localhost:3000`
- API: `http://localhost:8000`
- API health: `http://localhost:8000/health`

## Demo Accounts

Semua password: `password123`

| Role | Email | Flow utama |
|---|---|---|
| Community | `budi@bl.com` | Dashboard, Field App, MRV, payout, missions, Copilot |
| Buyer | `corp@bl.com` | Marketplace, checkout, certificates, ESG |
| Verifier | `audit@bl.com` | Queue, compare, methodology, audit, alerts |
| Admin | `admin@bl.com` | Reserved for admin-only future flows |

## Seed Snapshot

`pnpm seed` mengembalikan data demo bersih:
- 23 users (`@bl.com`): community, buyer, verifier, admin
- 14 projects across Indonesian coastal locations
- 27 field evidences
- 16 credit batches/listings
- 11 seeded orders: paid, pending gateway, and cancelled
- hash-chain ledger
- 14 Copilot registry summaries
- review notifications
- payout history
- deforestation alerts

Project status coverage:
- `Mangrove Teluk Benoa`: active, issued credits, buyer purchase
- `Restorasi Delta Mahakam`: submitted, verifier queue
- `Hutan Bakau Berau`: monitoring, deforestation alert
- `Rehabilitasi Pesisir Demak`: rejected
- `Koridor Mangrove Cilacap`: under_review
- Additional market inventory: Sumbawa, Muna Barat, Youtefa, Muara Gembong, Karimunjawa, Wakatobi, Rote Ndao.

## Suggested Demo Flow

1. Public: open `/`, then `/explorer`, verify a serial from marketplace/certificate, open a project page.
2. Calculator: open `/calculator`, estimate footprint, continue to marketplace.
3. Buyer: login as buyer, open marketplace, checkout available credit, inspect certificates and ESG.
4. Community: login as community, open dashboard, Field App, MRV Studio, payout, missions, Copilot.
5. Verifier: login as verifier, open queue, compare satellite vs field evidence, request changes with a note, inspect audit.
6. Methodology: change carbon factor, rerun/check MRV impact if needed.

## Field App Offline

`/community/field` supports offline evidence queue in the browser:
- If offline/API fails, evidence is saved to localStorage.
- Pending evidence syncs when browser returns online.
- Manual Sync button is shown when pending items exist.
- Online file uploads are stored by the API under `/uploads/evidence/...`.
- Community can delete its own evidence from the Field App.

PWA baseline exists:
- `manifest.webmanifest`
- `blueledger-icon.svg`
- production-only service worker registration
- `sw.js` caches shell pages and Field App fallback

## ESG Export

Buyer ESG supports:
- PDF from backend ReportLab endpoint: `/buyer/esg/report.pdf`
- CSV/Excel-like export from the browser

## Payment Gateway

Checkout supports two paths:
- `simulate=true`: instant paid order, credit becomes sold, certificate is minted.
- `simulate=false`: gateway-style pending order, credit becomes reserved, payment instructions are returned.

Environment:
- `PAYMENT_GATEWAY=internal` keeps the demo offline-safe.
- `PAYMENT_GATEWAY=midtrans` + `MIDTRANS_SERVER_KEY` attempts Midtrans Core API.
- Pending orders can be confirmed/cancelled through `/market/orders/{id}/confirm` and `/market/orders/{id}/cancel`.

## Verification Commands

```powershell
pnpm --filter web typecheck
pnpm --filter web lint
pnpm check:api
pnpm smoke
pnpm --filter web build
```

`pnpm smoke` reseeds before and after checks, so the demo returns to a clean state.

On Windows, if `next build` fails with `EPERM` inside `.next-build`, stop dev servers and delete the generated folder:

```powershell
Remove-Item -LiteralPath apps/web/.next-build -Recurse -Force
pnpm --filter web build
```

## Honest Limits

- Carbon factors are Tier-1 demo factors, not certification-grade.
- Groq has no embeddings endpoint; Copilot retrieval is keyword-based, generation uses Groq when `GROQ_API_KEY` exists.
- Payments and payouts are sandbox simulations.
- Ledger is a tamper-evident hash-chain, not public blockchain anchoring.
- Map tiles use external CARTO raster tiles.
