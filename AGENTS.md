# BlueLedger Repo Context for AI Agents

File ini adalah catatan onboarding untuk agent AI yang melanjutkan project ini. Tujuannya: memahami arsitektur, status implementasi, command, data flow, risiko, dan konteks pengerjaan terakhir tanpa harus membaca ulang seluruh chat lama.

## Ringkasan Produk

BlueLedger adalah platform kompetisi IT Fest 2026 untuk blue carbon MRV dan marketplace kredit karbon bagi komunitas pesisir Indonesia.

Pitch inti:
- Komunitas mendaftarkan area mangrove.
- Sistem menghitung luas polygon dengan PostGIS.
- MRV Studio mengambil citra Sentinel-2 atau fallback synthetic, melakukan segmentasi mangrove, menghitung NDVI, kesehatan area, dan estimasi tCO2e.
- Kredit karbon diterbitkan dari hasil MRV dengan buffer pool.
- Registry publik menyimpan serial kredit dan hash-chain ledger anti-tamper.
- Buyer membeli kredit di marketplace, mendapat certificate, dan melihat dashboard ESG.
- Community melihat pendapatan, payout sandbox, misi, leaderboard, dan AI Copilot.
- Verifier meninjau proyek, membandingkan satelit vs bukti lapangan, mengubah metodologi/faktor karbon, dan melihat audit/alert.

Project ini mengutamakan demo yang dapat diklik end-to-end. Banyak halaman punya curated fallback agar tidak blank ketika API/DB kosong, tetapi data real tetap dipakai bila tersedia.

## Stack dan Package Manager

Monorepo:
- Root package manager: `pnpm`.
- Frontend: Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, MapLibre GL, Recharts, Framer Motion.
- Backend: FastAPI Python 3.11, asyncpg, pydantic-settings, python-jose JWT, bcrypt, httpx.
- Database: PostgreSQL 16 container dengan PostGIS, pgvector, pgcrypto.
- MRV/ML: numpy, scikit-learn, shapely, rasterio/rioxarray, pystac-client, planetary-computer, reportlab.

Tidak ada ORM. Backend memakai SQL langsung via `asyncpg`.

## Command Penting

Dari root repo:

```powershell
pnpm setup
pnpm dev
pnpm seed
pnpm db:up
pnpm db:down
pnpm db:reset
```

Makna command:
- `pnpm setup`: install Python dependencies backend dan dependencies pnpm.
- `pnpm dev`: start DB dengan health wait, lalu menjalankan API dan web paralel via `concurrently`.
- `pnpm seed`: menjalankan demo seed di `services/api`.
- `pnpm db:reset`: hapus volume DB, start ulang, lalu seed.

Detail script root `package.json`:
- API dev memakai `python -m uvicorn app.main:app --reload --port 8000`, bukan bare `uvicorn`, karena di Windows `Scripts` dir bisa tidak ada di PATH.
- Web dev memakai `pnpm --filter web dev`.
- DB host port adalah `5433`, bukan `5432`.

Manual backend:

```powershell
cd services/api
python -m uvicorn app.main:app --reload --port 8000
python -m app.seed
```

Manual frontend:

```powershell
cd apps/web
pnpm dev
pnpm lint
pnpm build
npx tsc --noEmit
```

Verifikasi yang disarankan setelah perubahan:
- Backend syntax/import: `cd services/api; python -m py_compile app/*.py app/routers/*.py`
- Frontend: `cd apps/web; npx tsc --noEmit; pnpm lint; pnpm build`
- Untuk perubahan DB/API, jalankan DB dan seed terlebih dahulu.

## Environment

Contoh `.env.example`:
- `DATABASE_URL=postgresql://bleledger:bleledger@localhost:5433/bleledger`
- `JWT_SECRET=change-me-in-prod`
- `CORS_ORIGINS=http://localhost:3000`
- `GROQ_API_KEY=`
- `GROQ_MODEL=openai/gpt-oss-120b`
- `NEXT_PUBLIC_API_URL=http://localhost:8000`

Jangan commit `.env` atau secret.

Groq dipilih menggantikan Gemini untuk Copilot. Groq cukup untuk demo generation-only. Default model adalah `openai/gpt-oss-120b`, fallback yang disebut di chat adalah `llama-3.3-70b-versatile`. Groq tidak menyediakan embeddings, jadi Copilot RAG sekarang keyword retrieval + Groq generation; tanpa key, jawaban extractive dari chunk yang cocok.

## Struktur Repo

Root:
- `package.json`: script monorepo.
- `docker-compose.yml`: Postgres container `bleledger-db`.
- `BLUELEDGER-PRD.md`: PRD lengkap.
- `EXECUTION-PLAN.md`: rencana phase 0 sampai 7.
- `IDE-LOMBA-ITFEST2026.md`: strategi kompetisi dan pilihan ide.
- `STITCH-SCREENS.md`: manifest screen dari Google Stitch.
- `docs/ENHANCEMENT_PLAN.md`: rencana polish frontend. Catatan: status di file ini bisa tertinggal dari kode saat ini.
- `db/`: Dockerfile, init SQL, migration SQL.
- `services/api/`: FastAPI backend.
- `apps/web/`: Next.js frontend.
- `ml/`: trainer RandomForest dan metrics.

## Database

DB init:
- `db/init/01-extensions.sql`: `postgis`, `vector`, `pgcrypto`.
- `db/init/02-schema.sql`: schema utama.
- `db/migrations/01-phase3.sql`: migrasi idempotent untuk DB lama.

Tabel besar:
- Identity: `users`, `organizations`, `profiles`, `wallets`.
- Project/geospatial: `projects`, `project_geometries`, `project_evidences`.
- MRV: `mrv_runs`, `mrv_results`, `mrv_timeseries`, `mrv_alerts`, `satellite_tiles`.
- Credits/registry: `credit_batches`, `credits`, `ledger_events`.
- Marketplace: `listings`, `orders`, `order_items`, `certificates`, `reviews`.
- Community: `payouts`, `missions`, `mission_progress`, `badges`.
- AI: `embeddings`, `ai_conversations`.
- System/admin: `notifications`, `audit_logs`, `methodology_configs`.

Important constraints:
- `projects.status` enum: `draft`, `submitted`, `under_review`, `verified`, `active`, `monitoring`, `retired`, `rejected`.
- `users.role`: `community`, `buyer`, `verifier`, `admin`.
- `credit_batches(project_id, vintage_year)` unique prevents double issuance for the same vintage.
- `ledger_events.seq` orders hash-chain verification.
- `embeddings.embedding vector(768)` remains in schema, but current Groq flow stores content only.

Default methodology:
- key `default`
- carbon factors: `agb_t_per_ha`, `bgb_ratio`, `soc_t_per_ha`, `co2_ratio`
- `buffer_pct`
- thresholds: `deforestation_pct`, `health_healthy`, `health_degraded`

Methodology edits are central to Phase 6 DoD: editing factors changes the next MRV result because the MRV router reads `methodology_configs` at run time.

## Backend Architecture

Entrypoint:
- `services/api/app/main.py`
- Registers CORS, lifespan DB pool, `/health`, and routers: `auth`, `projects`, `mrv`, `credits`, `market`, `community`, `copilot`, `verifier`.

Config:
- `services/api/app/config.py`
- Uses pydantic-settings with `.env`.

DB:
- `services/api/app/db.py`
- Singleton asyncpg pool, min 1 max 10.

Auth:
- `services/api/app/security.py`: bcrypt password hashing, JWT create/decode.
- `services/api/app/deps.py`: `current_user`, `require_role`.
- Frontend stores JWT in JS-readable cookie for MVP middleware route gating. This is accepted for demo, but must be replaced by httpOnly/refresh flow for real money.

### Routers

`auth.py`:
- `POST /auth/register`
- `POST /auth/login`
- `GET /auth/me`
- Registration creates user + profile. Login returns JWT and role.

`projects.py`:
- `POST /projects`: community creates project and auto-creates community org if needed.
- `GET /projects`: community list of own projects.
- `GET /projects/{pid}`: any authenticated user can fetch project detail.
- `PUT /projects/{pid}/geometry`: community owner sets GeoJSON polygon; area calculated by PostGIS geography.
- `POST /projects/{pid}/submit`: draft -> submitted.

`mrv.py`:
- Prefix `/projects/{pid}/mrv`.
- `POST /run`: load polygon + methodology, fetch scene, segment, estimate carbon, insert MRV run/result/timeseries, update draft/submitted/verified/active to monitoring.
- `POST /timeseries`: backfill time-lapse points.
- `GET ""`: latest MRV result + timeseries.
- `GET /report.pdf`: generates MRV PDF with ReportLab.

`credits.py`:
- `POST /projects/{pid}/credits/issue`: issue credits from latest MRV with buffer, create batch, serial, available credit, marketplace listing, ledger event, status active.
- `GET /projects/{pid}/credits`
- `POST /credits/{serial}/retire`
- Public registry:
  - `GET /registry`
  - `GET /registry/stats`
  - `GET /registry/projects`
  - `GET /registry/projects/{pid}`
  - `GET /registry/verify/{serial}`
  - `GET /registry/ledger`
  - `GET /registry/ledger/verify`
  - `GET /credits/{serial}/certificate.pdf`

`market.py`:
- `GET /market/listings`
- `POST /market/checkout`: buyer-only, row-locks credits, marks sold, creates order item + purchase certificate + ledger purchase event.
- `GET /buyer/impact`
- `GET /buyer/certificates`

`community.py`:
- Prefix `/community`.
- `GET /wallet`: real earnings from buyer purchases for the org.
- `POST /payout`: sandbox payout, `simulate=true` settles as paid.
- `GET /missions`: computed missions, points, level, leaderboard from project/credit data.

`copilot.py`:
- Prefix `/copilot`.
- `POST /index`: indexes one text summary per project into `embeddings.content`.
- `POST /ask`: keyword ranks indexed content; Groq generates if key exists; otherwise extractive answer.
- System prompt instructs Bahasa Indonesia, grounded-only answers.

`verifier.py`:
- Phase 6 router, verifier/admin only.
- `GET /verifier/queue`: projects in `submitted`, `under_review`, `monitoring`.
- `POST /projects/{pid}/review`: state machine with audit log, ledger event, notification.
- `GET /verifier/projects/{pid}/compare`: satellite MRV vs field evidence.
- `GET /methodology`
- `PUT /methodology`
- `GET /verifier/audit`
- `GET /verifier/alerts`
- `POST /verifier/alerts/scan`

Review transitions:
- `start_review`: `submitted` -> `under_review`
- `approve`: `submitted|under_review|monitoring` -> `verified`, confidence `high`
- `reject`: `submitted|under_review|monitoring` -> `rejected`
- `request_changes`: `submitted|under_review` -> `submitted`

## MRV Engine

Files:
- `services/api/app/mrv/satellite.py`
- `services/api/app/mrv/segment.py`
- `services/api/app/mrv/carbon.py`
- `services/api/app/mrv/models/rf.joblib`

Satellite:
- Tries Microsoft Planetary Computer STAC anonymous Sentinel-2 L2A.
- Reads B04 red, B08 NIR, B03 green via rioxarray, clipped to polygon.
- Computes NDVI and NDWI.
- If network/GDAL/STAC fails, returns deterministic synthetic scene. This is intentional demo-hardening.

Segmentation:
- If `models/rf.joblib` exists, uses RandomForest on features `(ndvi, ndwi)`.
- Else falls back to threshold: `NDVI > 0.40` and `NDWI < 0.0`.
- `health_class` thresholds default healthy >= 0.6, degraded >= 0.35, configurable via methodology thresholds.

Carbon:
- Formula: `area_ha * (AGB + AGB * BGB_ratio + SOC) * CO2_ratio`.
- Area input is segmented mangrove area, not raw polygon area.
- Adds p5/p95 uncertainty via simple Monte Carlo with 20% coefficient of variation.
- This is deterministic-ish for demo because seed fixed.

## Ledger

File:
- `services/api/app/ledger.py`

Ledger is append-only SHA-256 hash-chain:
- canonical JSON sorted keys, compact separators.
- `event_hash(prev_hash, record)` hashes previous hash plus canonical record.
- Record shape must stay stable: `entity_type`, `entity_id`, `action`, `payload`.
- Changing record shape breaks old chain verification.

Verifier audit page calls `/registry/ledger/verify`.

## Seed Data

Command:

```powershell
pnpm seed
```

Implementation:
- `services/api/app/seed.py`
- Connects to `settings.database_url`.
- Self-applies `db/migrations/01-phase3.sql`.
- Truncates `users cascade` and `embeddings`.
- Keeps `methodology_configs`.
- Inserts 23 users, multiple community orgs, 14 projects, geometries, MRV results, timeseries, 27 field evidences, 16 credits/listings, paid/pending/cancelled orders, purchase certificates, payouts, notifications, ledger events, copilot index, and deforestation alerts.

Demo login:
- community: `budi@bl.com`
- buyer: `corp@bl.com`
- verifier: `audit@bl.com`
- admin: `admin@bl.com`
- password: `password123`

Seed projects:
- `Mangrove Teluk Benoa`: active, issued 2024 and 2025 credits, 2024 bought by buyer.
- `Restorasi Delta Mahakam`: submitted, appears in verifier queue.
- `Hutan Bakau Berau`: monitoring with timeseries decline and open deforestation alert.
- `Rehabilitasi Pesisir Demak`: rejected, demonstrates negative review state.
- `Koridor Mangrove Cilacap`: under_review, keeps verifier queue rich.
- Additional active/verified/monitoring inventory covers Sumbawa, Muna Barat, Youtefa, Muara Gembong, Karimunjawa, Wakatobi, Rote Ndao, and Segara Anakan.

After smoke testing review flows, reseed before handing to user if test mutated state.

## Frontend Architecture

Entrypoint:
- `apps/web/src/app/layout.tsx`: global metadata, fonts, Material Symbols CSS, dark theme.
- `apps/web/src/app/globals.css`: Tailwind v4 theme tokens and Stitch helper classes.

Auth/session:
- `apps/web/src/lib/api.ts`: fetch wrapper using `NEXT_PUBLIC_API_URL`, reads `bl_token` cookie.
- `apps/web/src/lib/auth.ts`: sets/clears `bl_token` and `bl_role`.
- `apps/web/src/middleware.ts`: protects `/community`, `/buyer`, `/verifier`; redirects based on role cookie.

Workspace shell:
- `apps/web/src/components/workspace-shell.tsx`
- Role-specific left nav.
- Community nav includes Field App route plus notifications bell backed by `/notifications`.
- Verifier nav is wired to queue, compare, methodology, audit.

Common components:
- `icon.tsx`: Material Symbols wrapper.
- `market-map.tsx`: MapLibre raster CARTO dark map and project markers.
- `polygon-map.tsx`: MapLibre polygon drawing for project geometry.
- `charts.tsx`: Recharts wrappers.
- `motion.tsx`: Framer Motion reveal/count-up helpers.
- `states.tsx`: skeleton/empty/error states.
- `ui.tsx`: small shared Badge, StatCard, Modal.
- `home-stats.tsx`: landing stat band, real `/registry/stats` with fallback.

### Public Pages

`/`:
- Landing page, Stitch-derived visual.
- Uses local images in `apps/web/public/img`.
- Uses `/registry/stats` via `HomeStats`, with fallback figures.

`/explorer`:
- Public national registry map.
- Fetches `/registry/projects` and `/registry/stats`.
- Search/filter project cards.
- Mobile has a compact cockpit sheet with stats, serial verification, and project cards.
- Verifies serial via `/registry/verify/{serial}`.
- Uses fallback cards/markers when no registry data.

`/project/[slug]`:
- Public project detail.
- If slug is UUID, fetches `/registry/projects/{pid}`.
- Else uses curated fallback.
- Shows hero, animated metrics, timeseries chart, methodology, SDGs, gallery, purchase CTA.

`/calculator`:
- Client-only carbon footprint calculator.
- Routes buyer to `/buyer/marketplace?offset=...`; non-buyer through login with `next`.
- Uses existing Framer helpers for count-up result and contribution reveal.

`/login`:
- Login/register roles community/buyer/verifier.
- Stores session cookies and routes to role home.

### Community Pages

`/community`:
- Real dashboard backed by `/community/dashboard`; includes profile, KPIs, alerts, revenue chart, project portfolio, skeleton/error states.

`/community/projects`:
- Real project creation/list.
- Draws polygon on map and calls `/projects`, then `/projects/{id}/geometry`.

`/community/mrv`:
- Real MRV Studio.
- Select project, run MRV, build timeseries, download MRV PDF, issue credits.
- Calls `/projects`, `/projects/{pid}/mrv`, `/run`, `/timeseries`, `/report.pdf`, `/credits/issue`, `/credits`.

`/community/field`:
- Field evidence capture flow backed by `/projects/{pid}/evidence`.
- Supports local offline queue in `localStorage` and syncs pending evidence when browser returns online.
- Supports online multipart image upload to API-served `/uploads/evidence/...` and community-owned evidence deletion.
- PWA baseline exists through `manifest.webmanifest`, `blueledger-icon.svg`, `sw.js`, and production-only service worker registration.

`/community/payout`:
- Polished page with real `/community/wallet` and `/community/payout`.
- Real revenue chart and withdrawal modal; payment methods remain demo UI.

`/community/missions`:
- Real `/community/missions`; no mock fallback, shows loading/error/empty states.

`/community/copilot`:
- Real `/copilot/index` and `/copilot/ask`.
- UI label says Groq for grounded answers.
- Keyword retrieval + Groq generation when `GROQ_API_KEY` exists; extractive fallback without key.

### Buyer Pages

`/buyer`:
- Impact dashboard.
- Uses `/buyer/impact`, `/buyer/certificates`, and `/buyer/orders`; shows empty/loading states instead of fake workspace fallback.

`/buyer/marketplace`:
- Marketplace map/list.
- Uses `/market/listings` and `/market/checkout`.
- Checkout supports instant simulated payment and gateway-style pending payment. Pending orders reserve credits; confirm/cancel endpoints finalize/release inventory.
- Empty/loading/error states when API returns no listing data.

`/buyer/certificates`:
- Uses `/buyer/certificates`.
- Select row, preview certificate, opens `/credits/{serial}/certificate.pdf`.
- Empty/loading/error states when buyer has no certificates.

`/buyer/esg`:
- ESG report builder.
- Uses `/buyer/impact` and `/buyer/certificates`.
- Export: PDF via backend ReportLab endpoint `/buyer/esg/report.pdf`, CSV/Excel-like via Blob.
- Export disabled when there are no retirements/certificates to report.

### Verifier Pages

`/verifier`:
- Real queue and review actions.
- Calls `/verifier/queue` and `/projects/{id}/review`.
- `reject` and `request_changes` require a review note; the UI opens a note modal and backend enforces it.

`/verifier/compare`:
- Reads `?pid` on mount, fetches queue for picker, fetches `/verifier/projects/{pid}/compare`.
- Shows satellite MRV vs field evidence, photo evidence grid, GPS/timestamp metadata, and marker map.

`/verifier/methodology`:
- Real methodology editor.
- Calls `GET/PUT /methodology`.
- Client-side preview matches carbon formula.

`/verifier/audit`:
- Real audit, ledger verify, alerts, scan.
- Calls `/verifier/audit`, `/verifier/alerts`, `/verifier/alerts/scan`, `/registry/ledger/verify`.

## ML Folder

`ml/train_rf.py`:
- Trains RandomForest over NDVI/NDWI pixels.
- Uses same satellite fetch path as inference.
- Demo AOIs: Benoa Bali, Wonorejo Surabaya, Muara Gembong holdout.
- Weak labels by default, optional future GMW hook through `GMW_LABELS`.
- Writes:
  - `services/api/app/mrv/models/rf.joblib`
  - `ml/metrics.json`

`ml/metrics.json` currently reports RandomForest metrics with weak labels. This is useful for pitch but should be described honestly as weak-label unless GMW labels are added.

U-Net is Phase B/stretch and not implemented.

## Current Phase Status

From execution plan and latest chat:
- Phase 0 foundation: done.
- Phase 1 geo/project core: done.
- Phase 2 MRV engine: done.
- Phase 3 credits/ledger/registry: done.
- Phase 4 marketplace/buyer: done.
- Phase 5 community + AI: done.
- Phase 6 verifier/admin: done and previously verified live against local DB.
- Phase 7 polish/demo-hardening mostly complete; remaining work is narrow QA/hardening.

Latest completed chat work:
- Groq chosen over Gemini.
- Copilot changed to Groq generation + keyword retrieval.
- `GROQ_API_KEY`/`GROQ_MODEL` added to config/env example.
- Phase 6 backend `verifier.py` added.
- Verifier pages added: queue, compare, methodology, audit.
- Seed script added and verified.
- One-command dev added in root `package.json`: `pnpm dev`.
- `concurrently` added to root devDependencies and lockfile updated.
- Phase 7A continued: workspace mock fallbacks removed from buyer/community operational pages; public Explorer/project/calculator got mobile and motion polish using local Framer helpers. React Bits was reviewed but not adopted because the useful effects require extra `gsap`/`ogl` dependencies.
- Finalization sprint added: review notes, Field App offline queue, PWA baseline, richer 5-project seed, verifier evidence photo grid, and `DEMO.md`.

Previously reported Phase 6 verification:
- Current smoke seed succeeds with 23 users, 14 projects, 27 evidences, 16 credits/listings, 11 orders, 23 ledger events, 14 embeddings.
- In-process smoke test passed for review state machine, illegal transition 409, factor to tCO2e change, alerts, audit, RBAC 403, copilot, ledger intact.
- Frontend `tsc`, ESLint, and Next build were clean at that time.

## Current Worktree Notes

At time this file was created, `git status --short` showed existing modified/untracked files from prior work:
- Modified frontend pages such as buyer/community/explorer/project/home pages.
- Modified `apps/web/package.json`, root lockfile, and `services/api/app/routers/credits.py`.
- Untracked components/assets/docs such as `apps/web/public/img/`, `charts.tsx`, `home-stats.tsx`, `motion.tsx`, `states.tsx`, `ui.tsx`, `docs/`.

Do not revert these unless user explicitly asks. Treat them as user/prior-agent work.

## Known Gaps and Risks

Functional gaps:
- Field App/PWA baseline exists with API file storage; still needs device-level field QA and object storage if deployed beyond local demo.
- Project evidence exists in seed/API path and verifier compare reads it; richer evidence editing/deletion is still limited.
- Reviews/ratings table exists but no feature uses it meaningfully.
- i18n ID/EN not implemented; app text mostly Indonesian.
- Mobile 360px and accessibility audit not yet systematically verified.

Technical risks:
- Auth token stored in JS-readable cookie; acceptable MVP, not production-grade.
- SQL is hand-written with no migration framework. Be careful with schema changes and old volumes.
- `embeddings.embedding vector(768)` is still present but unused by current Groq flow.
- Satellite/rioxarray dependencies can be heavy and fragile on Windows. Synthetic fallback prevents demo dead-end.
- MapLibre uses external CARTO raster tiles; internet needed for map tiles unless replaced/cached.
- `db/migrations/01-phase3.sql` comment mentions `psql -U bl`, but actual docker user is `bleledger`.
- `pnpm setup` uses `pip install` without venv. This matches current workflow but is not isolated.

Product/demo risks:
- Weak-label RF metrics are optimistic; say "weak-label baseline" unless GMW labels are implemented.
- Carbon factors are Tier-1 placeholders, not certification-grade.
- Payments and payouts are sandbox simulations.
- Ledger is blockchain-lite hash-chain, not real on-chain anchoring.

## Remaining Narrow Work

Recommended priority for next agent:
1. Run app with `pnpm dev`, seed with `pnpm seed`, click every role flow.
2. Fix any runtime bugs from current dirty worktree and frontend build/lint regressions.
3. Mobile pass at 360px for public, marketplace, workspace shell, and verifier tables.
4. Accessibility pass: labels, focus states, keyboard flow, contrast, table semantics.
5. Optional V1 work after competition demo:
   - object storage for evidence photos
   - edit evidence metadata
   - server-rendered ESG PDF
   - ID/EN i18n
6. Demo hardening:
   - reset command documented
   - fallback states clean
   - backup video/script
   - seed rich enough to impress.

## Editing Guidelines for Future Agents

Follow existing style:
- Minimal, explicit changes.
- Prefer existing helpers/components over new abstractions.
- Backend: use `asyncpg` and explicit SQL consistent with routers.
- Frontend: use existing tokens in `globals.css`, Material Symbols through `Icon`, `WorkspaceShell` for role pages.
- Do not introduce an ORM or heavy dependency unless user asks and benefit is clear.
- Do not modify lockfiles unless dependencies actually change.
- Do not commit/push unless user explicitly requests.
- Always account for Windows/PowerShell commands.

Before adding dependencies:
- Explain why dependency is necessary.
- Prefer stdlib/existing stack.
- Lockfile changes are expected only when dependency changes.

Before finalizing code changes:
- Run the narrowest relevant test first.
- Then run formatting/type/lint/build where applicable.
- Never claim a command passed unless it was actually executed.

## Useful Demo Flow

Reset and start:

```powershell
pnpm db:up
pnpm seed
pnpm dev
```

Open:
- Web: `http://localhost:3000`
- API: `http://localhost:8000/health`

Demo accounts:
- `budi@bl.com` / `password123` for community.
- `corp@bl.com` / `password123` for buyer.
- `audit@bl.com` / `password123` for verifier.

Suggested demo path:
1. Public landing -> Explorer -> verify a `BL-...` serial.
2. Login community -> Projects -> MRV Studio -> run MRV -> issue credit -> Copilot index/ask.
3. Login buyer -> Marketplace -> buy available serial -> Certificates -> ESG report.
4. Login verifier -> Queue -> Compare -> Methodology edit -> run MRV again to show tCO2e changes -> Audit/Alerts.

## Files to Read First for Common Tasks

Backend API change:
- `services/api/app/main.py`
- relevant `services/api/app/routers/*.py`
- `services/api/app/db.py`
- `db/init/02-schema.sql`
- `services/api/app/seed.py`

MRV/carbon change:
- `services/api/app/routers/mrv.py`
- `services/api/app/mrv/satellite.py`
- `services/api/app/mrv/segment.py`
- `services/api/app/mrv/carbon.py`
- `ml/train_rf.py` if model training changes.

Credits/marketplace/ledger change:
- `services/api/app/routers/credits.py`
- `services/api/app/routers/market.py`
- `services/api/app/ledger.py`
- `db/init/02-schema.sql`

Copilot change:
- `services/api/app/routers/copilot.py`
- `services/api/app/rag.py`
- `services/api/app/config.py`
- `.env.example`

Verifier change:
- `services/api/app/routers/verifier.py`
- `apps/web/src/app/verifier/page.tsx`
- `apps/web/src/app/verifier/compare/page.tsx`
- `apps/web/src/app/verifier/methodology/page.tsx`
- `apps/web/src/app/verifier/audit/page.tsx`

Frontend visual/system change:
- `apps/web/src/app/globals.css`
- `apps/web/src/components/workspace-shell.tsx`
- `apps/web/src/components/icon.tsx`
- `apps/web/src/components/ui.tsx`
- `apps/web/src/components/states.tsx`
- `apps/web/src/components/motion.tsx`
- `apps/web/src/components/charts.tsx`

Route auth/session change:
- `apps/web/src/lib/api.ts`
- `apps/web/src/lib/auth.ts`
- `apps/web/src/middleware.ts`
- `services/api/app/deps.py`
- `services/api/app/security.py`
