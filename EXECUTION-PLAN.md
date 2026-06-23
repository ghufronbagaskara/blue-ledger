# BlueLedger — Execution Plan (Phased Build)

> Keputusan brainstorm: **ML hybrid bertingkat** · **MRV hybrid live+pre-cache** · **Scope hero-deep** · **Backend terpisah (FastAPI Python)**.
> Filosofi: alur demo mulus > 100% fitur. Semua free-tier ($0). Solo full-stack+ML, ~7 minggu.

---

## 0. Stack final (dioptimasi untuk perhitungan berat)

### Frontend (`apps/web`)
- **Next.js (App Router) + TypeScript**, Tailwind + **shadcn/ui** (port token Ocean Ink + Gold).
- **MapLibre GL** + `react-map-gl` (peta, tanpa token), **turf.js** (luas/geo di client untuk preview instan).
- **Recharts/Tremor** (chart), **Framer Motion** (microinteraction: count-up tCO₂e, confetti offset).
- Client API: TypeScript di-generate dari OpenAPI FastAPI (`openapi-typescript`) → type-safe lintas service tanpa tRPC.

### Backend API (`services/api`) — **FastAPI (Python)**
Alasan pilih Python, bukan Node: semua "library perhitungan" hidup di sini, satu bahasa:
| Kebutuhan | Library |
|---|---|
| Geo/luas/polygon | `shapely`, `geopandas`, `pyproj` |
| Raster/citra satelit | `rasterio`, `rioxarray`, `numpy`, `sentinelhub` |
| Indeks (NDVI/NDWI/NDMI) | `numpy` atas band |
| Segmentasi (Fase A) | `scikit-learn` (RandomForest) |
| Karbon (allometrik + ketidakpastian) | `numpy` (+ Monte-Carlo sederhana) |
| Ledger hash-chain | `hashlib` (SHA-256) |
| PDF laporan & sertifikat | `WeasyPrint` atau `ReportLab` (native Python, tanpa Puppeteer) |
| Auth | `python-jose` (JWT) + `passlib[bcrypt]` |
| RAG/embeddings | `google-generativeai` + `pgvector` |
| Validasi | `pydantic` v2 |

### ML service (`services/ml`) — FastAPI terpisah di **HF Spaces**
- Hanya model berat (U-Net ONNX) + `onnxruntime` + `rasterio`. API utama panggil `/infer/segment`.
- RF ringan (Fase A) jalan **di dalam `services/api`** (cukup CPU) — tak perlu service kedua dulu.
  `# ponytail: RF in-process; pisah ke services/ml hanya saat U-Net (Fase B) masuk`

### Data & Infra
- **Postgres + PostGIS + pgvector** di **Neon** (free, branching) atau Railway.
- Migrasi: SQL polos (`db/migrations`) — PostGIS/pgvector ribet di ORM, pakai SQL + `asyncpg`/SQLAlchemy core.
- Citra: **Sentinel Hub Process API** (live) + pra-cache tile/mask (GeoTIFF/PNG) untuk 2–3 lokasi demo.
- **Deploy ($0):** Vercel (web) · Railway/Render (API) · HF Spaces (ML) · Neon (DB) · Sentinel Hub free tier · Gemini Flash free.

### Repo (monorepo tunggal — solo, jangan pecah)
```
bleledger/
├── apps/web/          Next.js (port screen Stitch → komponen)
├── services/api/      FastAPI: auth, projects, mrv, credits, market, orders, rag, pdf
├── services/ml/       FastAPI ML (U-Net ONNX) — HF Spaces (Fase B)
├── ml/                notebook training (RF, U-Net) + dataset + metrik
├── db/                migrations SQL (PostGIS, pgvector) + seed
└── packages/shared/   tipe TS hasil generate dari OpenAPI
```

---

## 1. Rencana Model AI ("bikin sendiri vs ambil jadi")

**Prinsip:** model = buatan sendiri (klaim orisinalitas). "Ambil jadi" hanya untuk **label/dataset**, bukan model produk.

| Sumber | Peran | Catatan |
|---|---|---|
| **Sentinel-2 L2A** | Citra input (gratis) | via Sentinel Hub / Planetary Computer |
| **Global Mangrove Watch (GMW)** | **Label** mangrove (open) | dipakai sebagai ground-truth → **tak perlu labeling manual** untuk baseline |
| Roboflow (opsional) | Touch-up label AOI demo | hanya bila perlu akurasi ekstra |

### Fase A — RandomForest + NDVI (baseline, dijamin jalan)
1. Ambil patch Sentinel-2 di lokasi demo, hitung NDVI/NDWI/NDMI (`numpy`).
2. Sampling piksel di dalam/luar polygon GMW → fitur = band + indeks.
3. Latih `sklearn.RandomForestClassifier` (CPU, jam-an) → prediksi mask.
4. Evaluasi **IoU / F1 / akurasi piksel** vs GMW held-out → tampil di pitch.
5. Output: mask + `mangrove_area_ha`.

### Fase B — U-Net (wow, kalau waktu sisa)
1. Patch Sentinel-2 (RGB+NIR+indeks) + mask GMW.
2. `segmentation-models-pytorch` U-Net, Colab/Kaggle GPU gratis, target **IoU > 0.7**.
3. Export **ONNX** → serve di `services/ml` (HF Spaces).
4. Demo pakai yang terbaik yang siap (RF atau U-Net).

### Model #2 & #3 (stretch)
- Kesehatan kanopi: gradient boosting atas NDVI+tekstur (3 kelas).
- Spesies (Field App): MobileNetV3 transfer learning → ONNX in-browser. *(Transfer learning = boleh, bukan "ambil produk jadi".)*

**Engine karbon (bukan ML):** `tCO₂e ≈ luas(ha) × (AGB+BGB+SOC) × 3.67`, faktor konfigurable (admin) + selang ±% via Monte-Carlo ringan.

---

## 2. Phase build (urut, tiap phase = deliverable demo-able)

### Phase 0 — Foundation
- Monorepo, Next.js scaffold, **port design system** Ocean Ink + Gold → `tailwind.config` + tema shadcn (token dari `STITCH-SCREENS.md`).
- FastAPI skeleton + OpenAPI, Postgres+PostGIS+pgvector, migrasi schema (§8 PRD), **auth JWT** multi-peran, middleware guard per role di Next.
- Export kode screen dari Stitch → komponen React (mulai 4 hero + Auth).
- Pipeline deploy (Vercel/Railway/Neon/HF), `.env` secrets.
- **DoD:** login 3 peran jalan, shell 3 workspace, DB live, ke-deploy.

### Phase 1 — Geo & Project core
- Project CRUD + wizard, **gambar polygon** (MapLibre draw) + import GeoJSON/KML, **luas otomatis** (turf client + PostGIS `ST_Area` server), upload bukti + **EXIF GPS**, state machine status.
- **DoD:** buat proyek → gambar area → luas (ha) tampil & tersimpan geometry.

### Phase 2 — MRV engine ⭐ (jantung, hero)
- Fetch Sentinel-2 + **NDVI/NDWI** (`rasterio`/`numpy`), **RF segmentasi** → mask + `area_ha`, **engine karbon** (tCO₂e + selang), time-series + **time-lapse slider**, **laporan MRV PDF**.
- **Pra-cache 2–3 lokasi demo** + 1 lokasi live (Sentinel Hub).
- **DoD:** MRV Studio live untuk lokasi demo (mask + tCO₂e + time-lapse + PDF).

### Phase 3 — Credits, Ledger, Registry
- Hitung kredit (buffer), terbit (serial/vintage), **hash-chain** (`prev_hash`), anti double-count (status eksklusif), sertifikat retirement, registry view + **verifikasi serial/QR publik**.
- **DoD:** terbit kredit → muncul registry → cek serial valid.

### Phase 4 — Marketplace & Buyer ⭐
- Marketplace peta+filter, detail proyek publik (shareable+QR), listing+harga, **cart+checkout** (Midtrans/Xendit sandbox + toggle simulasi), sertifikat, **Impact Dashboard**, ESG export.
- **DoD:** jelajah → beli → sertifikat → dashboard dampak ter-update.

### Phase 5 — Community + AI
- Pendapatan/payout (simulasi), misi/leaderboard, **AI Copilot RAG** (embeddings proyek → pgvector → Gemini Flash, jawaban mengutip data), **Kalkulator Jejak** → offset 1-klik, penjelas MRV.
- **DoD:** copilot jawab dari data nyata; kalkulator → checkout.

### Phase 6 — Verifier/Admin + V1
- Antrian review, **komparasi satelit vs lapangan**, konfigurasi metodologi/faktor, audit log, alert deforestasi, rekonsiliasi ground-truth, notifikasi (Resend/WA).
- **DoD:** verifier setujui proyek end-to-end, faktor ubah → tCO₂e ikut berubah.

### Phase 7 — Polish & demo-harden
- **Seed kaya**, U-Net (Fase B) bila waktu, microinteraction (count-up/confetti), **i18n ID/EN**, **PWA/offline Field App**, pass mobile 360px, empty/error states, **rehearsal skrip demo + video cadangan**, perf (LCP<2.5s), aksesibilitas WCAG AA dasar.
- **DoD:** Definition of Done PRD §"siap juara" tercentang.

---

## 3. Flow end-to-end (yang didemokan)
```
Komunitas: daftar → wizard proyek → gambar polygon (luas ha)
   → MRV Studio: Sentinel-2 → NDVI → RF mask → tCO₂e±  → time-lapse → PDF
   → terbit kredit (serial+vintage+hash) → registry
Pembeli: marketplace peta → detail proyek → checkout (sandbox)
   → sertifikat retirement (hash+QR) → Impact Dashboard → ESG export
Publik: Explorer nasional + verifikasi serial/QR
Verifier: antrian → komparasi satelit vs lapangan → setujui
AI Copilot: RAG atas data registry → jawab + kutip sumber
```

---

## 4. Risiko → mitigasi (build)
| Risiko | Mitigasi |
|---|---|
| Training U-Net telat | RF baseline sudah cukup; U-Net = stretch |
| API satelit limit/lambat saat demo | Pra-cache lokasi demo + fallback PNG + video |
| PostGIS/geo makan waktu solo | Pakai turf.js client + PostGIS bawaan, AOI demo terbatas |
| Scope creep | Patuhi hero-deep: 4 flow live dulu, sisa seed |
| Secrets bocor | `.env` (jangan commit), signed URL untuk KYC |

---

## 5. Keputusan tersisa (1 micro-fork)
- **ML serving:** RF in-process di `services/api` (rekomendasi) vs langsung pisah `services/ml`. Default: in-process dulu, pisah saat U-Net.
- **Backend lang:** FastAPI/Python (rekomendasi, karena compute) vs NestJS/TS. Default: FastAPI.
- **Payment:** sandbox gateway + toggle "bayar sukses" (rekomendasi) vs simulasi internal saja.

> Bilang **"go Phase 0"** untuk mulai scaffold (belum execute kode sampai kamu setuju). Atau koreksi keputusan mana pun di atas.
