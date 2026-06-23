# BlueLedger — Product Requirements Document (PRD) Lengkap
### *Blue Carbon MRV & Marketplace untuk Komunitas Pesisir Indonesia*
**Untuk: Software Development Competition — IT Festival 2026 (IPB)**
**Status dokumen:** v1.0 — *Championship Build Spec* · Disusun gaya Product Manager · Target: **JUARA 1**

> Tagline: **"Jagа alam, hasilkan karbon."** — Mengubah hutan mangrove yang dijaga komunitas pesisir menjadi kredit karbon biru terverifikasi, diukur otomatis dari satelit oleh AI buatan sendiri, lalu dijual ke pasar.

---

## 📑 Daftar Isi
1. [Ringkasan Eksekutif & Visi](#1-ringkasan-eksekutif--visi)
2. [Masalah & Peluang (dengan data)](#2-masalah--peluang)
3. [Solusi & Value Proposition](#3-solusi--value-proposition)
4. [Persona & Peran Pengguna](#4-persona--peran-pengguna)
5. [Peta Aplikasi (Information Architecture)](#5-peta-aplikasi-information-architecture)
6. [⭐ KATALOG FITUR LENGKAP (inti dokumen)](#6--katalog-fitur-lengkap)
7. [Spesifikasi Model AI/ML (buatan sendiri)](#7-spesifikasi-model-aiml-buatan-sendiri)
8. [Data Model / Skema Database](#8-data-model--skema-database)
9. [Desain API & Integrasi](#9-desain-api--integrasi)
10. [Sistem Desain & UI/UX Spec](#10-sistem-desain--uiux-spec)
11. [Keamanan, Peran & Hak Akses](#11-keamanan-peran--hak-akses)
12. [Gamifikasi & Pemberdayaan](#12-gamifikasi--pemberdayaan)
13. [Non-Functional Requirements](#13-non-functional-requirements)
14. [Analytics, Metrik & KPI](#14-analytics-metrik--kpi)
15. [Prioritisasi Fitur (MVP → V1 → V2)](#15-prioritisasi-fitur)
16. [Tech Stack & Opsi Arsitektur](#16-tech-stack--opsi-arsitektur)
17. [Roadmap Build 7 Minggu](#17-roadmap-build-7-minggu)
18. [Skrip Demo Final (20 menit)](#18-skrip-demo-final)
19. [Pemetaan ke Rubrik & Proposal](#19-pemetaan-ke-rubrik--proposal)
20. [Risiko & Mitigasi](#20-risiko--mitigasi)
21. [Glosarium](#21-glosarium)

---

## 1. Ringkasan Eksekutif & Visi

**BlueLedger** adalah platform **MRV (Measurement, Reporting, Verification) karbon biru + marketplace kredit karbon** yang menghubungkan komunitas pesisir/pulau kecil (penjaga mangrove) dengan pembeli offset (perusahaan & individu). Inti teknologinya: **mengukur luas & kesehatan mangrove otomatis dari citra satelit Sentinel-2 menggunakan model AI segmentasi buatan sendiri**, mengonversinya menjadi estimasi stok karbon (tCO₂e), menerbitkan kredit yang tercatat di registry anti-penggandaan, dan menjualnya secara transparan.

### Visi
> *Menjadikan setiap hektar mangrove yang dijaga komunitas Indonesia sebagai aset ekonomi yang terukur, terverifikasi, dan dapat diperdagangkan — sehingga melestarikan alam menjadi sumber penghidupan.*

### Mengapa ini menang (sinopsis)
- **Menabrak 3 subtema** lomba sekaligus: Smart Small Island + Green Economy + sentuhan Agro/Logistik pesisir.
- **Wow teknis nyata**: satelit + **2 model AI buatan sendiri** + registry. Bukan sekadar "panggil API ChatGPT".
- **Narasi yang dipedulikan juri IPB**: Indonesia punya ±20% mangrove dunia & potensi blue carbon terbesar di planet.
- **Lengkap & fungsional**: alur end-to-end (ukur → terbit → jual → sertifikat → dampak) yang bisa didemokan utuh.
- **Dampak SDG jelas**: SDG 13 (Climate), 14 (Life Below Water), 8 (Decent Work), 1 (No Poverty), 15 (Life on Land).

### Tujuan produk (Objectives)
| # | Objective | Key Result (target demo) |
|---|---|---|
| O1 | Buktikan MRV otomatis berfungsi | Ukur ≥1 lokasi mangrove nyata dari satelit, tampilkan luas + tCO₂e + selang ketidakpastian |
| O2 | Tutup loop ekonomi | Pembeli bisa checkout kredit → terima sertifikat PDF + dampak tercatat |
| O3 | Transparansi & kepercayaan | Setiap kredit punya jejak verifikasi + anchor hash + registry publik |
| O4 | Pemberdayaan komunitas | Dashboard pendapatan + misi lapangan + payout tercatat |
| O5 | UX kelas dunia | Peta time-lapse + dashboard data viz yang membuat juri berkata "wow" |

---

## 2. Masalah & Peluang

### 2.1 Masalah
1. **Mangrove hilang cepat** — Indonesia kehilangan puluhan ribu ha mangrove/tahun (konversi tambak, pembangunan). Mangrove menyimpan karbon **3–5× lebih banyak** dari hutan tropis daratan (blue carbon).
2. **Komunitas penjaga tidak dibayar** — Pokmaswas/kelompok pesisir menjaga & menanam mangrove secara sukarela, tanpa insentif ekonomi berkelanjutan.
3. **MRV mahal & rumit** — Untuk masuk pasar karbon, butuh pengukuran ilmiah (biomassa, tutupan) yang memerlukan konsultan mahal, survei lapangan intensif → **barrier of entry** mematikan untuk komunitas kecil.
4. **Pasar karbon tidak transparan** — Pembeli ragu (isu *greenwashing*, *double counting*), komunitas tak punya akses ke pembeli.
5. **Asimetri informasi** — Tidak ada satu tempat yang menampilkan: di mana mangrove sehat, berapa karbonnya, siapa menjaganya, dan bagaimana membelinya.

### 2.2 Peluang
- Pasar **Voluntary Carbon Market (VCM)** global tumbuh pesat; blue carbon adalah premium segment.
- Citra satelit **Sentinel-2 (10m) gratis** + komputasi awan gratis (Colab) memungkinkan MRV berbiaya nyaris nol.
- Regulasi Indonesia (Perpres Nilai Ekonomi Karbon, Bursa Karbon IDX) membuka jalur formal.
- **Tidak ada produk lokal** yang menggabungkan MRV-otomatis + marketplace + pemberdayaan komunitas dalam satu aplikasi yang mudah dipakai.

> **Catatan positioning (anti-overclaim):** BlueLedger diposisikan sebagai **MRV-assist & decision-support + marketplace prototipe**, bukan registry karbon resmi tersertifikasi. Ini membuat klaim Anda kuat namun jujur — justru terlihat matang di mata juri.

---

## 3. Solusi & Value Proposition

### 3.1 Lingkaran nilai (flywheel)
```
Komunitas daftar lokasi mangrove
        ↓
BlueLedger ukur otomatis dari satelit (AI) → tCO₂e + kesehatan
        ↓
Verifikator setujui → kredit terbit + tercatat di registry (anti double-count)
        ↓
Pembeli jelajah peta → beli offset → bayar → sertifikat + dashboard dampak
        ↓
Dana mengalir ke komunitas → mangrove lebih terjaga & ditanam
        ↓ (kembali ke atas — luas & karbon naik)
```

### 3.2 Value proposition per pihak
| Pihak | Sebelumnya | Dengan BlueLedger |
|---|---|---|
| **Komunitas pesisir** | Jaga mangrove tanpa bayaran, tak bisa akses pasar | Ukur karbon gratis, terbitkan kredit, dapat penghasilan transparan |
| **Pembeli (perusahaan)** | Sulit cari offset kredibel & lokal, takut greenwashing | Beli offset terverifikasi satelit, dapat sertifikat + laporan ESG + bukti dampak |
| **Pembeli (individu)** | Tak ada cara mudah & terpercaya menetralkan jejak karbon | Hitung jejak → offset sekali klik → badge dampak |
| **Verifikator/Pemda** | Data tersebar, sulit awasi | Dashboard satelit + registry + alert deforestasi |
| **Publik** | Tak ada transparansi | Explorer publik: siapa menjaga apa, berapa karbon, ke mana dananya |

---

## 4. Persona & Peran Pengguna

### Persona utama
1. **Pak Hasan — Ketua Pokmaswas (Komunitas / Seller)**
   - 45 th, pulau kecil, HP Android entry-level, sinyal tidak stabil.
   - *Goal:* dapat penghasilan dari menjaga mangrove; butuh UI sederhana, ikon besar, bisa offline, dukungan bahasa Indonesia & voice.
2. **Sarah — Sustainability Manager (Buyer korporat)**
   - 32 th, butuh offset untuk laporan ESG perusahaan, butuh bukti kredibel, invoice, & laporan ekspor.
3. **Dimas — Individu sadar lingkungan (Buyer ritel)**
   - 25 th, ingin netralkan jejak karbon penerbangan, ingin pengalaman cepat & badge yang bisa dibagikan.
4. **Bu Rina — Verifikator / Admin (Pemda/LSM)**
   - Meninjau klaim, membandingkan satelit vs lapangan, menyetujui kredit.

### Matriks peran (RBAC)
| Peran | Akses utama |
|---|---|
| `community` | Daftar & kelola proyek, lihat MRV, terbitkan kredit, dashboard pendapatan, field app |
| `buyer` | Jelajah marketplace, beli kredit, dashboard dampak, laporan ESG |
| `verifier` | Antrian review, bandingkan data, setujui/tolak |
| `admin` | Konfigurasi metodologi, kelola pengguna, audit log, override |
| `public` (tanpa login) | Explorer registry publik, halaman proyek, kalkulator jejak |

---

## 5. Peta Aplikasi (Information Architecture)

```
BlueLedger
├── Public (no-auth)
│   ├── Landing / Story
│   ├── Explorer Registry (peta semua proyek + statistik nasional)
│   ├── Halaman Proyek Publik (shareable, QR)
│   ├── Kalkulator Jejak Karbon
│   └── Auth (login/register multi-peran)
│
├── Community Workspace (role: community)
│   ├── Dashboard (pendapatan, kesehatan proyek, alert)
│   ├── Proyek Saya  → [Buat Proyek → Definisikan Area → MRV → Terbitkan Kredit]
│   ├── MRV Studio (peta satelit, time-lapse, indeks, laporan)
│   ├── Field App (PWA, survei lapangan, patroli) 
│   ├── Pendapatan & Payout (wallet)
│   ├── Misi & Leaderboard (gamifikasi)
│   └── Pusat Belajar (edukasi blue carbon)
│
├── Buyer Workspace (role: buyer)
│   ├── Dashboard Dampak (portofolio offset)
│   ├── Marketplace (peta + list + filter)
│   ├── Keranjang & Checkout
│   ├── Sertifikat & Pesanan
│   ├── Laporan ESG (export)
│   └── Widget/Badge Embeddable
│
├── Verifier/Admin Console (role: verifier/admin)
│   ├── Antrian Review
│   ├── Komparasi Satelit vs Lapangan
│   ├── Konfigurasi Metodologi & Faktor Karbon
│   ├── Deteksi Anomali/Fraud
│   └── Audit Log
│
└── AI Copilot (global, kontekstual di tiap workspace)
```

---

## 6. ⭐ KATALOG FITUR LENGKAP

> **Ini jantung dokumen.** Setiap modul berisi banyak fitur. Tiap fitur diberi: **Deskripsi**, **Alur/perilaku**, **Opsi/alternatif** (untuk Anda memilih), **Keterlibatan AI/data**, **Prioritas** (🟢 MVP wajib / 🟡 V1 / 🔵 V2 stretch), dan **Acceptance Criteria (AC)** untuk fitur kunci.
> Legenda prioritas: 🟢 = harus ada untuk menang seleksi · 🟡 = penguat kuat · 🔵 = pamungkas bila waktu cukup.

---

### MODUL 1 — Onboarding, Identitas & Akun

#### F1.1 Registrasi & login multi-peran 🟢
- **Deskripsi:** Daftar sebagai Community / Buyer (individu/korporat) / Verifier. Pemilihan peran saat onboarding mengubah workspace.
- **Alur:** Email+password / Magic link / OAuth Google → pilih peran → lengkapi profil sesuai peran.
- **Opsi:**
  - Auth provider: **Supabase Auth (rekomendasi)** / Clerk / Firebase Auth.
  - Metode: email-password • magic link • Google OAuth • (opsi) OTP WhatsApp via Fonnte.
- **AI/Data:** —
- **AC:** Pengguna baru bisa registrasi, memilih peran, dan diarahkan ke workspace yang benar; sesi persist; logout berfungsi.

#### F1.2 Profil komunitas + KYC-lite 🟢
- **Deskripsi:** Profil kelompok: nama Pokmaswas/koperasi, lokasi, jumlah anggota, foto, **upload dokumen legal** (SK kelompok, surat keterangan desa).
- **Opsi:** Verifikasi manual oleh admin • atau auto-approve untuk demo (toggle).
- **AC:** Komunitas dapat melengkapi profil & mengunggah ≥1 dokumen; status verifikasi tampil (pending/verified).

#### F1.3 Profil pembeli & organisasi 🟢
- **Deskripsi:** Untuk korporat: nama perusahaan, sektor, NPWP (opsional), tujuan offset (CSR/ESG/net-zero). Untuk individu: ringkas.
- **Opsi:** Multi-user per organisasi (team seats) — 🔵 V2.

#### F1.4 Dompet & saldo 🟡
- **Deskripsi:** Saldo internal (komunitas: pendapatan; pembeli: top-up opsional). Riwayat transaksi.
- **Opsi:** Saldo internal saja (sandbox) • integrasi Midtrans/Xendit sandbox untuk top-up nyata.

#### F1.5 Preferensi: bahasa, tema, aksesibilitas 🟡
- **Deskripsi:** Switch **ID/EN**, mode terang/gelap, ukuran font besar, mode kontras tinggi, input suara.
- **Opsi:** i18n via `next-intl` / `next-i18next`.
- **Mengapa menang:** menunjukkan inklusivitas (nilai dampak sosial).

---

### MODUL 2 — Registrasi & Definisi Proyek (Geospasial)

#### F2.1 Buat proyek mangrove 🟢
- **Deskripsi:** Wizard multi-langkah: info dasar → area → baseline → dokumen → submit.
- **Field:** nama proyek, deskripsi, lokasi (kab/kota, pulau), jenis kegiatan (konservasi/restorasi/penanaman), spesies mangrove (Rhizophora, Avicennia, dll), tanggal mulai, tujuan.
- **AC:** Proyek tersimpan sebagai `draft`; bisa lanjut/edit; muncul di "Proyek Saya".

#### F2.2 Definisi area di peta (polygon) 🟢
- **Deskripsi:** Gambar batas area langsung di peta (drawing tools), atau **import GeoJSON/KML/Shapefile**. Sistem hitung luas otomatis (PostGIS / turf.js).
- **Opsi:**
  - Peta: **MapLibre GL (gratis, tanpa token)** / Leaflet / Mapbox (free tier).
  - Input batas: gambar manual • import file • pilih dari preset lokasi demo • snap ke tutupan mangrove hasil deteksi AI (🔵 keren).
  - Hitung luas: PostGIS `ST_Area` (server) • turf.js (client).
- **AC:** Pengguna menggambar/mengimpor polygon; luas (ha) terhitung & tampil; area tersimpan sebagai geometry.

#### F2.3 Baseline & tenure 🟡
- **Deskripsi:** Data dasar: tutupan awal, status kepemilikan/izin lahan, foto kondisi awal. Untuk *additionality*.
- **Opsi:** Form sederhana • atau checklist metodologi (mengikuti gaya VM0033/blue carbon, disederhanakan).

#### F2.4 Galeri bukti ber-GPS 🟢
- **Deskripsi:** Upload foto/video lapangan; sistem baca **EXIF GPS** & tampilkan titik di peta (ground-truth).
- **AC:** Foto ter-upload, koordinat terbaca (jika ada), pin muncul di peta proyek.

#### F2.5 Pipeline status proyek 🟢
- **Deskripsi:** State machine: `draft → submitted → under_review → verified → active → (monitoring) → retired/rejected`. Badge status + timeline.
- **Opsi:** Otomatis (rules) vs manual (verifier). Untuk demo: tombol "Simulasikan verifikasi cepat".
- **AC:** Perubahan status tercatat dengan timestamp & aktor; UI menampilkan progress.

---

### MODUL 3 — MRV Studio (⭐ Mesin Inti & "Wow")

> Ini fitur pembeda utama. Tampilkan sebagai **"MRV Studio"** — studio analitik satelit yang terlihat seperti tool ilmiah profesional.

#### F3.1 Pengambilan & tampilan citra satelit 🟢
- **Deskripsi:** Ambil citra **Sentinel-2** untuk area proyek (true-color + band NIR/RED untuk indeks). Tampilkan sebagai layer di peta.
- **Opsi sumber data:**
  - **Sentinel Hub Process API** (free tier) — paling mudah.
  - **Google Earth Engine** (gratis edu) — paling kuat untuk time-series.
  - **Microsoft Planetary Computer / AWS Open Data (STAC)** — akses tile Sentinel-2 gratis.
  - **Pra-render**: untuk lokasi demo, simpan tile/PNG agar demo offline 100% mulus (rekomendasi cadangan).
- **AC:** Untuk lokasi demo, citra muncul sebagai layer; bisa ganti tanggal/tahun.

#### F3.2 Cloud masking & komposit 🟡
- **Deskripsi:** Saring tutupan awan (band QA/SCL), buat komposit median bebas awan untuk periode tertentu.
- **Opsi:** Server-side (GEE/Python) • atau pakai produk L2A yang sudah dikoreksi.

#### F3.3 Indeks vegetasi (NDVI, NDWI, dll) 🟢
- **Deskripsi:** Hitung & visualkan **NDVI** (kesehatan vegetasi), **NDWI** (air), **NDMI/SAVI** opsional sebagai heatmap berwarna.
- **AC:** Layer NDVI tampil dengan legenda warna; nilai rata-rata area terhitung.

#### F3.4 ⭐ Segmentasi mangrove (MODEL BUATAN SENDIRI) 🟢
- **Deskripsi:** Jalankan model segmentasi (U-Net/DeepLab atau NDVI+RandomForest) → **mask piksel mangrove** → hitung **luas mangrove (ha)** di dalam area proyek.
- **Opsi deploy:**
  - **Microservice FastAPI di HF Spaces/Render** (model ONNX) — untuk citra besar.
  - **In-browser (onnxruntime-web)** untuk patch kecil — efek "ajaib" saat demo, nol biaya.
  - **Pra-komputasi** mask lokasi demo → tampilkan instan (paling aman untuk panggung).
- **AC:** Untuk lokasi demo, mask mangrove ter-overlay; luas mangrove tampil & berbeda dari luas total area.
- **Pamer ke juri:** tunjukkan notebook training + metrik **IoU/F1** → bukti "model buatan sendiri".

#### F3.5 Klasifikasi kesehatan/kerapatan kanopi (MODEL #2) 🟡
- **Deskripsi:** Klasifikasi area: sehat / sedang / terdegradasi (dari NDVI + tekstur). Tampilkan peta zonasi kesehatan.
- **Opsi:** Klasifikasi diskret (3 kelas) • atau skor kontinu 0–100.

#### F3.6 ⭐ Estimasi stok karbon (tCO₂e) 🟢
- **Deskripsi:** Konversi luas + kerapatan → **biomassa → karbon → tCO₂e** memakai faktor allometrik & karbon tanah (soil organic carbon) — faktor dapat dikonfigurasi admin.
- **Rumus (disederhanakan, transparan):**
  `tCO₂e ≈ luas(ha) × (AGB + BGB + SOC faktor) × 3.67`
  (3.67 = rasio CO₂/C; faktor default dari literatur blue carbon, ditampilkan & bisa diubah).
- **Opsi metodologi:** Tier-1 (faktor default IPCC) 🟢 • Tier-2 (faktor lokal/spesies) 🟡 • kalibrasi dengan ground-truth 🔵.
- **AC:** Sistem menampilkan estimasi tCO₂e total + per-ha + asumsi/faktor yang dipakai.

#### F3.7 ⭐ Kuantifikasi ketidakpastian 🟡
- **Deskripsi:** Tampilkan **selang keyakinan** (mis. ±15%) berdasarkan akurasi model & variabilitas faktor. Menampilkan ini = **kedewasaan ilmiah** yang mengesankan juri.
- **Opsi:** Selang statis berbasis metrik model • Monte-Carlo sederhana atas faktor.
- **AC:** Setiap estimasi tCO₂e disertai rentang (low–high) + label tingkat keyakinan.

#### F3.8 ⭐ Monitoring time-series & deteksi perubahan 🟢
- **Deskripsi:** Bandingkan tutupan mangrove antar-waktu (mis. 2019 → 2026) → hitung **perubahan luas** (gain/loss) → grafik tren.
- **AC:** Grafik luas/NDVI dari beberapa titik waktu tampil; delta (bertambah/berkurang) terhitung.

#### F3.9 ⭐ Time-lapse visual (slider tahun) 🟢
- **Deskripsi:** Slider tahun yang men-*morph* citra/mask → **visual pembuktian** kelestarian/restorasi. Ini "money shot" demo.
- **Opsi:** Slide-compare (before/after swipe) • animasi auto-play • side-by-side.
- **AC:** Menggeser slider mengubah layer citra & angka luas secara sinkron.

#### F3.10 Alert deforestasi/anomali 🟡
- **Deskripsi:** Jika tutupan turun signifikan antar-periode → **alert otomatis** (penebangan/kerusakan) ke komunitas & verifier.
- **Opsi:** Threshold sederhana (Δluas > x%) • atau deteksi anomali statistik. Notifikasi via email/WA/push.
- **AC:** Penurunan luas di data demo memicu alert yang tampil di dashboard + notifikasi.

#### F3.11 Rekonsiliasi ground-truth ↔ satelit 🟡
- **Deskripsi:** Tumpang-tindih titik foto lapangan (F2.4/Field App) dengan hasil satelit → skor kecocokan → menaikkan "tingkat keyakinan" proyek.
- **AC:** Titik lapangan tampil di atas mask; indikator kecocokan dihitung.

#### F3.12 ⭐ Generator Laporan MRV (PDF) 🟢
- **Deskripsi:** Satu klik → **laporan PDF profesional**: peta, luas, NDVI, tCO₂e + rentang, metodologi, time-series, foto lapangan, tanda tangan digital/hash. Terlihat sangat "fungsional & serius".
- **Opsi:** Render server (Puppeteer/React-PDF) • template yang bisa di-branding.
- **AC:** PDF ter-generate berisi seluruh elemen MRV proyek & dapat diunduh.

---

### MODUL 4 — Penerbitan Kredit & Registry (Ledger)

#### F4.1 Mesin perhitungan kredit 🟢
- **Deskripsi:** Konversi tCO₂e (dengan buffer risiko & faktor permanensi) → **jumlah kredit** yang dapat diterbitkan. 1 kredit = 1 tCO₂e (konvensi).
- **Opsi:** Kurangi **buffer pool** (mis. 15–20% disisihkan sebagai cadangan risiko) — detail yang membuat juri terkesan paham domain.
- **AC:** Dari tCO₂e tervalidasi, sistem hitung kredit issuable setelah buffer.

#### F4.2 Penerbitan kredit + serial & vintage 🟢
- **Deskripsi:** Terbitkan batch kredit dengan **ID unik/serial**, **vintage (tahun)**, proyek asal, metodologi. Status: `available`.
- **AC:** Batch kredit muncul di registry dengan serial unik & metadata lengkap.

#### F4.3 ⭐ Anchor anti-tamper (blockchain-lite) 🟡
- **Deskripsi:** Hash (SHA-256) tiap batch/transaksi → simpan rantai hash; **opsional anchor ke testnet** (Base Sepolia/Polygon Amoy) untuk bukti immutability. Tampilkan "verification trail".
- **Opsi:** Hash-chain internal saja (cukup & gratis) • anchor on-chain (lebih "wow", tetap gratis di testnet).
- **AC:** Setiap kredit/transaksi punya hash; perubahan data terdeteksi (integritas terverifikasi).

#### F4.4 Pencegahan double counting 🟢
- **Deskripsi:** Status kredit eksklusif: `available → reserved → sold → retired`. Kredit yang `retired` tak bisa dijual ulang. Satu kredit hanya bisa di-*retire* sekali.
- **AC:** Tidak mungkin menjual/retire kredit yang sudah retired; status konsisten di registry.

#### F4.5 Sertifikat retirement 🟢
- **Deskripsi:** Saat pembeli "menggunakan" (retire) kredit untuk klaim netral → **sertifikat retirement** (PDF + ID + hash) diterbitkan.
- **AC:** Retire menghasilkan sertifikat unik & mengubah status kredit jadi `retired`.

#### F4.6 Registry / ledger view 🟢
- **Deskripsi:** Tabel/penjelajah semua kredit: proyek, vintage, jumlah, status, pemilik, jejak. Filter & cari.
- **AC:** Semua kredit tampil dengan status real-time & dapat difilter.

---

### MODUL 5 — Marketplace

#### F5.1 Jelajah proyek (peta + list + filter) 🟢
- **Deskripsi:** Halaman marketplace: **peta interaktif** marker proyek + daftar kartu + filter (lokasi/pulau, harga, vintage, jenis, tingkat keyakinan).
- **Opsi tampilan:** map-first • list-first • toggle. Sort: harga, dampak, terbaru, rating.
- **AC:** Pembeli dapat memfilter & menemukan proyek; klik marker/kartu → halaman detail.

#### F5.2 Halaman detail proyek (publik & shareable) 🟢
- **Deskripsi:** Storytelling proyek: foto, peta, time-lapse satelit, tCO₂e tersedia, harga, komunitas penjaga, bukti verifikasi, SDG, **QR + link share**.
- **AC:** Halaman dapat diakses publik (tanpa login), berisi semua bukti, punya tombol beli & share.

#### F5.3 Listing & harga kredit 🟢
- **Deskripsi:** Komunitas/admin tetapkan harga per tCO₂e. Tampilkan ketersediaan.
- **Opsi model harga:** harga tetap 🟢 • tiered (diskon volume) 🟡 • **lelang/bid** 🔵 • harga dinamis berbasis kualitas/keyakinan 🔵.
- **AC:** Listing punya harga & stok; berkurang saat terjual.

#### F5.4 Keranjang & checkout 🟢
- **Deskripsi:** Tambah kredit ke keranjang → checkout → bayar (**Midtrans/Xendit sandbox**) → terbit invoice + alokasi kredit ke pembeli.
- **Opsi pembayaran:** sandbox gateway • saldo dompet internal • simulasi "bayar berhasil" (toggle demo).
- **AC:** Alur checkout selesai end-to-end; pesanan & invoice tercatat; kredit berpindah status ke `sold/owned`.

#### F5.5 Offset sekali-klik untuk individu 🟡
- **Deskripsi:** Dari hasil **Kalkulator Jejak Karbon** (F8.x), tombol "Netralkan X ton" → otomatis pilih proyek & checkout.
- **AC:** Individu bisa offset jejaknya dalam ≤3 klik & dapat sertifikat.

#### F5.6 Langganan offset bulanan 🔵
- **Deskripsi:** Pembeli berlangganan menetralkan jejak rutin (mis. 1 ton/bln) → auto-charge & auto-retire.
- **Opsi:** Recurring via gateway sandbox • simulasi cron.

#### F5.7 API/Widget offset untuk bisnis 🔵
- **Deskripsi:** Snippet embeddable / endpoint API agar e-commerce lain menambahkan "offset saat checkout". Sangat "platform".
- **AC:** Ada widget contoh yang memanggil API BlueLedger & menghasilkan retirement.

#### F5.8 Ulasan, rating & badge verifikasi 🟡
- **Deskripsi:** Proyek punya badge ("Satelit-Verified", "Ground-Truth ✓", "High Confidence"), rating dari pembeli, jumlah pendukung.
- **AC:** Badge tampil sesuai status data; rating dapat diberikan setelah pembelian.

---

### MODUL 6 — Dashboard Dampak Pembeli

#### F6.1 Portofolio offset 🟢
- **Deskripsi:** Ringkasan: total tCO₂e di-offset, ha terlindungi, Rp dikontribusikan, jumlah proyek didukung, pohon/komunitas terbantu.
- **AC:** Angka agregat akurat dari pesanan; kartu metrik + grafik tren.

#### F6.2 Visualisasi dampak 🟢
- **Deskripsi:** Grafik dampak per waktu, peta proyek yang didukung, breakdown per proyek.
- **Opsi chart:** Recharts / Visx / Tremor.
- **AC:** Minimal 3 visualisasi berbeda dengan data nyata pembeli.

#### F6.3 Pemetaan SDG & setara emisi 🟡
- **Deskripsi:** Terjemahkan tCO₂e ke padanan relatable ("= X mobil setahun", "= Y penerbangan JKT-DPS") + tag SDG.
- **AC:** Konversi padanan tampil otomatis dari tCO₂e.

#### F6.4 Laporan ESG / export 🟡
- **Deskripsi:** Export laporan dampak (PDF/CSV) untuk laporan keberlanjutan perusahaan; berisi sertifikat & serial kredit.
- **AC:** Export menghasilkan dokumen rapi berisi seluruh retirement pembeli.

#### F6.5 ⭐ Widget/badge dampak embeddable 🔵
- **Deskripsi:** "Carbon Neutral by BlueLedger" badge + halaman dampak publik yang bisa ditempel di website pembeli (bukti + link verifikasi).
- **AC:** Ada halaman publik `/impact/{buyer}` + snippet embed.

---

### MODUL 7 — Dashboard & Pemberdayaan Komunitas

#### F7.1 Dashboard pendapatan 🟢
- **Deskripsi:** Pendapatan dari penjualan kredit, pending payout, riwayat. Grafik pertumbuhan.
- **AC:** Pendapatan terhitung dari penjualan kredit proyek komunitas.

#### F7.2 Payout / penarikan 🟡
- **Deskripsi:** Ajukan penarikan ke rekening/e-wallet (simulasi). Status payout.
- **Opsi:** Simulasi internal • integrasi disbursement sandbox (Xendit/Flip). Bagi-hasil otomatis ke anggota 🔵.
- **AC:** Komunitas dapat mengajukan & melihat status payout.

#### F7.3 Monitoring kesehatan proyek 🟢
- **Deskripsi:** Ringkasan kesehatan mangrove (dari MRV), alert deforestasi, tugas yang perlu dikerjakan.
- **AC:** Status kesehatan & alert terbaru tampil per proyek.

#### F7.4 Misi & tugas lapangan (gamifikasi) 🟡
- **Deskripsi:** Misi: "Tanam 100 bibit", "Patroli mingguan", "Unggah 10 foto ground-truth" → poin & badge → naikkan kepercayaan proyek + bonus.
- **AC:** Menyelesaikan misi menambah poin & memengaruhi skor/visibilitas proyek.

#### F7.5 Leaderboard komunitas 🔵
- **Deskripsi:** Peringkat komunitas berdasarkan ha terjaga / tCO₂e / aktivitas. Mendorong kompetisi sehat.
- **AC:** Leaderboard terurut & ter-update.

#### F7.6 Pusat belajar (edukasi) 🔵
- **Deskripsi:** Konten ringkas: apa itu blue carbon, cara menanam, cara MRV. Bisa video/artikel + kuis.
- **AC:** Minimal beberapa materi tampil & dapat diakses offline (PWA).

---

### MODUL 8 — AI Copilot & Kalkulator

#### F8.1 ⭐ Asisten percakapan (LLM, grounded/RAG) 🟢
- **Deskripsi:** Chat AI kontekstual di tiap workspace. Komunitas: "Berapa karbon di lokasi saya & bagaimana menaikkannya?" Pembeli: "Proyek mana paling cocok untuk offset 50 ton?"
- **Teknik:** **RAG** atas data proyek/registry (embeddings) + LLM (Gemini Flash utama, Groq cadangan cepat). Jawaban mengutip data nyata (anti-halusinasi).
- **Opsi:** Gemini / Groq / OpenRouter free. Embeddings: Cohere/Gemini. Vector store: pgvector (Supabase).
- **AC:** Asisten menjawab pertanyaan dengan data proyek aktual + menautkan sumber/halaman.

#### F8.2 Penjelas hasil MRV 🟡
- **Deskripsi:** AI menerjemahkan angka teknis (NDVI, tCO₂e, IoU) jadi bahasa awam + rekomendasi tindakan.
- **AC:** Setiap hasil MRV punya tombol "Jelaskan" → narasi mudah dipahami.

#### F8.3 Asisten penulisan MRV/proposal 🟡
- **Deskripsi:** Auto-draft deskripsi proyek, ringkasan metodologi, narasi dampak dari data terstruktur. Bantu komunitas yang kesulitan menulis.
- **AC:** Menghasilkan draf teks yang bisa diedit & disisipkan ke proyek/laporan.

#### F8.4 Penasihat pembeli (matchmaking) 🟡
- **Deskripsi:** Rekomendasi proyek berbasis tujuan, anggaran, lokasi, preferensi SDG pembeli.
- **AC:** Memberi ≥3 rekomendasi proyek terurut dengan alasan.

#### F8.5 ⭐ Kalkulator jejak karbon 🟢
- **Deskripsi:** Hitung jejak karbon individu/UMKM (listrik, transport, penerbangan, dll) → tampilkan tCO₂e → CTA offset.
- **Opsi:** Form kuesioner • upload struk listrik + OCR (🔵 sinergi dengan ide KarbonUMKM).
- **AC:** Menghasilkan estimasi jejak + tombol langsung offset ke marketplace.

#### F8.6 Input suara (aksesibilitas) 🔵
- **Deskripsi:** Voice input untuk komunitas literasi rendah (Web Speech API / Whisper).
- **AC:** Pertanyaan suara → transkrip → jawaban AI.

---

### MODUL 9 — Field App (PWA, Offline-First)

#### F9.1 PWA installable + offline 🟡
- **Deskripsi:** Bisa "Add to Home Screen", jalan tanpa internet (cache peta & form), sync saat online.
- **Opsi:** next-pwa/Workbox; offline tiles (MBTiles/PMTiles).
- **AC:** App tetap bisa membuka peta lokasi & mengisi form saat offline; data tersinkron saat online.

#### F9.2 Survei lapangan ber-GPS 🟡
- **Deskripsi:** Form survei: spesies, kerapatan, tinggi, kondisi + foto ber-GPS otomatis.
- **AC:** Survei tersimpan lokal (offline) lalu sync; titik muncul di MRV (F3.11).

#### F9.3 Patroli & laporan insiden 🔵
- **Deskripsi:** Catat patroli (jalur GPS), laporkan penebangan ilegal/sampah → alert ke verifier.
- **AC:** Insiden terlapor dengan lokasi & foto; tampil di console verifier.

#### F9.4 ⭐ Klasifikasi mangrove on-device 🔵
- **Deskripsi:** Foto daun/pohon → **model klasifikasi spesies/kesehatan in-browser (ONNX)** memberi hasil instan tanpa internet. Momen "wow" lapangan.
- **AC:** Klasifikasi berjalan offline & menampilkan label + confidence.

---

### MODUL 10 — Verifier / Admin Console

#### F10.1 Antrian review 🟡
- **Deskripsi:** Daftar proyek `under_review`, prioritas, SLA.
- **AC:** Verifier melihat antrian & membuka detail tiap proyek.

#### F10.2 ⭐ Komparasi satelit vs lapangan 🟡
- **Deskripsi:** Tampilan berdampingan: mask satelit + titik ground-truth + foto + indeks → keputusan setujui/tolak dengan catatan.
- **AC:** Verifier dapat membandingkan & mengubah status proyek dengan alasan tercatat.

#### F10.3 Konfigurasi metodologi & faktor 🟡
- **Deskripsi:** Atur faktor karbon, buffer %, threshold alert, kelas kesehatan. Tanpa ubah kode.
- **AC:** Perubahan faktor langsung memengaruhi perhitungan tCO₂e baru.

#### F10.4 Sinyal deteksi fraud 🔵
- **Deskripsi:** Flag otomatis: foto tanpa GPS/duplikat, polygon tumpang-tindih proyek lain, lonjakan klaim mendadak.
- **AC:** Proyek mencurigakan ter-flag dengan alasan.

#### F10.5 Audit log 🟡
- **Deskripsi:** Catat semua aksi penting (penerbitan, verifikasi, penjualan, retire) — immutable.
- **AC:** Log lengkap, dapat difilter per entity/aktor/waktu.

---

### MODUL 11 — Transparansi & Registry Publik

#### F11.1 ⭐ Explorer publik (peta nasional) 🟡
- **Deskripsi:** Peta seluruh proyek di Indonesia + statistik agregat (total ha, tCO₂e, komunitas, kredit terbit/retired). Tanpa login.
- **AC:** Publik dapat menjelajah peta & melihat statistik real-time.

#### F11.2 Verifikasi kredit publik 🟡
- **Deskripsi:** Halaman cek: masukkan serial/scan QR → tampilkan jejak lengkap kredit (asal, MRV, status, hash). Anti-greenwashing.
- **AC:** Serial valid menampilkan jejak; serial palsu ditolak.

#### F11.3 Open data / statistik 🔵
- **Deskripsi:** Halaman statistik + export CSV publik (mendorong kepercayaan & riset).
- **AC:** Data agregat dapat diunduh.

---

### MODUL 12 — Notifikasi & Engagement

#### F12.1 Notifikasi multi-kanal 🟡
- **Deskripsi:** In-app + email (Resend) + **WhatsApp (Fonnte/WA Cloud)** + push (FCM). Untuk: alert deforestasi, kredit terjual, payout, verifikasi.
- **AC:** Event memicu notifikasi sesuai preferensi pengguna.

#### F12.2 Digest dampak 🔵
- **Deskripsi:** Ringkasan berkala (mingguan/bulanan) untuk pembeli & komunitas.
- **AC:** Digest ter-generate berisi metrik periode.

---

## 7. Spesifikasi Model AI/ML (buatan sendiri)

> **Tunjukkan ini saat tanya-jawab juri** — pamerkan notebook + metrik. Inilah 20% kreativitas.

### 7.1 Model #1 — Segmentasi Mangrove (utama)
| Aspek | Spesifikasi | Opsi |
|---|---|---|
| Tugas | Semantic segmentation: mangrove vs non-mangrove (per piksel) | Klasifikasi piksel (RF) sebagai fallback ringan |
| Input | Patch Sentinel-2 multi-band (RGB+NIR, NDVI, NDWI) | + band SWIR untuk akurasi |
| Arsitektur | **U-Net** / DeepLabV3+ | NDVI+RandomForest (lebih ringan, cepat dilatih) |
| Dataset | Sentinel-2 + label **Global Mangrove Watch** / Mangrove Vegetation Index | Labeling manual via Roboflow untuk lokasi demo |
| Training | Colab/Kaggle GPU gratis | — |
| Metrik | **IoU, F1, akurasi piksel** (target IoU > 0.7) | — |
| Deploy | Export **ONNX** → FastAPI (HF Spaces) / onnxruntime-web | TF.js |
| Output | Mask + luas (ha) | + peta probabilitas |

### 7.2 Model #2 — Klasifikasi Kesehatan/Kerapatan Kanopi
- Input: NDVI/tekstur per zona. Output: sehat/sedang/terdegradasi (atau skor 0–100). Teknik: CNN ringan / gradient boosting. Untuk zonasi kesehatan & faktor karbon Tier-2.

### 7.3 Model #3 (opsional, Field App) — Klasifikasi spesies/kesehatan dari foto
- Dataset: foto mangrove (Rhizophora/Avicennia/Sonneratia) + augmentasi. MobileNetV3 transfer learning → ONNX in-browser. Untuk verifikasi lapangan on-device.

### 7.4 Estimasi karbon (engine, bukan ML)
- Allometrik biomassa (AGB+BGB) + SOC → C → ×3.67 → tCO₂e, dengan faktor terbuka & dapat dikonfigurasi + selang ketidakpastian.

### 7.5 Layer LLM (penjelasan & RAG)
- Embeddings (pgvector) atas data proyek/registry → retrieval → Gemini/Groq → jawaban tergrounded. Guardrail: selalu mengutip data, tolak menjawab di luar data.

### 7.6 Pola arsitektur juara
> **Model sendiri menghasilkan ANGKA (luas, kesehatan, karbon). LLM menerjemahkan jadi BAHASA & saran.** Kombinasi kuantitatif + naratif inilah yang membuat produk terasa "pintar sungguhan".

---

## 8. Data Model / Skema Database

> Postgres (Supabase) + **PostGIS** untuk geometry + **pgvector** untuk RAG. Ringkasan tabel inti:

```sql
-- Identitas & peran
users(id, email, role, locale, created_at)               -- role: community|buyer|verifier|admin
organizations(id, type, name, sector, kyc_status, owner_id)
profiles(user_id, display_name, phone, photo_url, prefs_jsonb)
wallets(id, owner_id, balance, currency)

-- Proyek & geospasial
projects(id, owner_org_id, name, description, activity_type, species[],
         status, start_date, methodology, confidence_level, created_at)
project_geometries(project_id, boundary GEOMETRY(Polygon,4326), area_ha)
project_evidences(id, project_id, type, url, gps GEOMETRY(Point,4326), exif_jsonb, captured_at)

-- MRV
mrv_runs(id, project_id, run_at, source, period_start, period_end)
mrv_results(id, mrv_run_id, mangrove_area_ha, ndvi_mean, health_class,
            tco2e, tco2e_low, tco2e_high, model_version, metrics_jsonb)
mrv_timeseries(id, project_id, date, area_ha, ndvi_mean)         -- untuk grafik & time-lapse
mrv_alerts(id, project_id, type, severity, delta, detected_at, status)
satellite_tiles(id, project_id, date, asset_url, kind)           -- cache citra/mask

-- Kredit & registry (ledger)
credit_batches(id, project_id, vintage_year, tco2e, buffer_pct,
               issuable_credits, methodology, issued_at, hash, onchain_tx)
credits(id, batch_id, serial, status, price, owner_id)           -- status: available|reserved|sold|retired
ledger_events(id, entity_type, entity_id, action, actor_id, hash, prev_hash, created_at)

-- Marketplace
listings(id, batch_id, price_per_tco2e, available_qty, pricing_model)
orders(id, buyer_id, total, status, payment_ref, created_at)
order_items(id, order_id, credit_id, price)
certificates(id, order_id, credit_id, type, pdf_url, serial, hash)  -- type: purchase|retirement
reviews(id, project_id, buyer_id, rating, comment)

-- Pemberdayaan & gamifikasi
payouts(id, org_id, amount, status, method, requested_at)
missions(id, project_id, type, target, reward_points, status)
mission_progress(id, mission_id, value, completed_at)
badges(id, owner_id, code, awarded_at)

-- AI / RAG
embeddings(id, source_type, source_id, embedding VECTOR(768), content)
ai_conversations(id, user_id, context, messages_jsonb)

-- Sistem
notifications(id, user_id, channel, type, payload_jsonb, read_at)
audit_logs(id, actor_id, action, entity, meta_jsonb, created_at)
methodology_configs(id, key, carbon_factors_jsonb, buffer_pct, thresholds_jsonb)
```

**Opsi penyimpanan geometry:** PostGIS (rekomendasi) • GeoJSON di kolom JSONB (lebih sederhana, tanpa PostGIS).

---

## 9. Desain API & Integrasi

### 9.1 Gaya API
- **Opsi:** Next.js Route Handlers (REST) 🟢 • tRPC (type-safe) 🟡 • Supabase auto REST/RPC 🟢 • GraphQL 🔵.

### 9.2 Endpoint inti (REST contoh)
```
POST   /api/projects                      buat proyek
PUT    /api/projects/:id/geometry         set/import polygon → hitung luas
POST   /api/projects/:id/evidence         upload bukti ber-GPS
POST   /api/mrv/run                        jalankan MRV (satelit→model→tCO2e)
GET    /api/mrv/:projectId/timeseries      data time-lapse & tren
POST   /api/credits/issue                  terbitkan batch kredit (+hash)
GET    /api/registry                       daftar kredit (filter/status)
GET    /api/marketplace                    proyek + listing (filter, geo)
POST   /api/orders                         checkout → pembayaran sandbox
POST   /api/orders/:id/retire              retire kredit → sertifikat
GET    /api/verify/:serial                 verifikasi publik kredit
POST   /api/ai/chat                        copilot (RAG)
POST   /api/footprint/calc                 kalkulator jejak karbon
GET    /api/public/stats                   statistik registry publik
```

### 9.3 Microservice model (terpisah)
```
POST /infer/segment    (FastAPI di HF Spaces)  citra → mask + area_ha + metrics
POST /infer/health     klasifikasi kesehatan
POST /infer/species    (opsional) foto → spesies
```

### 9.4 Integrasi eksternal (semua gratis/free-tier)
| Kebutuhan | Layanan | Catatan |
|---|---|---|
| Citra satelit | Sentinel Hub / GEE / Planetary Computer | pilih 1 utama + cache demo |
| Peta | MapLibre + OSM tiles | tanpa token |
| LLM | Gemini Flash (utama), Groq (cadangan) | via server route |
| Embeddings | Gemini/Cohere | pgvector |
| Pembayaran | Midtrans/Xendit sandbox | toggle simulasi |
| Email | Resend/Brevo | notifikasi & sertifikat |
| WhatsApp | Fonnte / WA Cloud API | alert |
| Push | Firebase FCM | PWA |
| On-chain anchor | Base Sepolia / Polygon Amoy testnet | opsional |
| PDF | Puppeteer / React-PDF | laporan & sertifikat |

---

## 10. Sistem Desain & UI/UX Spec

> UI/UX = **25%** nilai. Perlakukan sebagai fitur kelas satu. Ingat aturan lomba: **font, ikon, logo, aset wajib milik/lisensi Anda sendiri.**

### 10.1 Brand & visual
- **Nama:** BlueLedger. **Logo:** buat sendiri (mangrove + simpul/ledger). 
- **Palet:** teal/biru-laut (`#0E7C86`-ish) + hijau mangrove + netral pasir; aksen amber untuk CTA. Mode terang utama + gelap opsional.
- **Tipografi:** pasangan display + sans (mis. *Sora/Satoshi/Space Grotesk* + *Inter*). Lisensi terbuka (SIL OFL) → aman aturan.
- **Ikonografi:** Lucide (open-source) atau set buatan sendiri.

### 10.2 Komponen & pustaka
- **Opsi UI kit:** **shadcn/ui + Tailwind (rekomendasi)** • Radix • Chakra • Mantine.
- **Peta:** MapLibre GL + `react-map-gl`. **Chart:** Recharts/Visx/Tremor. **Animasi:** Framer Motion. **Tabel:** TanStack Table.

### 10.3 Pola UX kunci
- **Map-first** untuk marketplace & explorer (full-bleed, marker cluster, fly-to).
- **Time-lapse compare** (before/after swipe) sebagai sorotan visual.
- **Dashboard kartu** + skeleton loading + empty states ramah ("Belum ada proyek — yuk daftarkan mangrove pertamamu").
- **Wizard** untuk pembuatan proyek (progress jelas).
- **Mobile-first** (juri buka di HP) + aksesibilitas (kontras, font besar, voice).
- **Micro-interactions**: angka tCO₂e count-up, konfetti saat offset berhasil, peta menyala saat verifikasi.

### 10.4 Halaman wajib "wow" (prioritaskan kualitasnya)
1. **MRV Studio** (peta satelit + NDVI + mask + time-lapse + angka karbon).
2. **Halaman detail proyek** (storytelling + bukti).
3. **Dashboard dampak pembeli** (data viz).
4. **Explorer publik** (peta nasional + statistik).

---

## 11. Keamanan, Peran & Hak Akses

- **RBAC** via Supabase **Row Level Security (RLS)**: tiap baris difilter per `owner_id`/role.
- **Auth**: JWT (Supabase). Proteksi route per peran (middleware).
- **Validasi**: zod di server. Sanitasi upload (tipe & ukuran file).
- **Integritas data**: hash-chain `ledger_events` (prev_hash) → tamper-evident; opsi anchor on-chain.
- **Anti-fraud**: cek GPS EXIF, deteksi polygon tumpang-tindih (PostGIS `ST_Overlaps`), rate-limit (Upstash).
- **Privasi**: minimal PII; dokumen KYC di storage privat (signed URL).
- **Audit**: semua aksi sensitif tercatat (Modul 10.5).
- **Secrets**: env vars (jangan commit kunci API).

---

## 12. Gamifikasi & Pemberdayaan

- **Poin & badge** untuk misi lapangan (tanam, patroli, foto). 
- **Tingkat keyakinan proyek** naik dengan ground-truth → harga/visibilitas lebih baik (insentif kualitas).
- **Leaderboard** komunitas (ha terjaga / tCO₂e).
- **Sertifikat & badge dampak** untuk pembeli (shareable → growth loop).
- **Level komunitas** (Bronze→Silver→Gold) membuka fitur (advance financing 🔵).

---

## 13. Non-Functional Requirements

| Aspek | Target |
|---|---|
| Performa | LCP < 2.5s halaman utama; peta interaktif < 100ms pan |
| Offline | Field App & halaman kunci jalan offline (PWA) |
| Skalabilitas | Stateless API; model di microservice terpisah; cache tile |
| Reliabilitas demo | Mode "demo seed" + data pra-render + video cadangan |
| Aksesibilitas | WCAG AA dasar, kontras, keyboard, voice, ID/EN |
| Observability | Logging error (Sentry free) + analytics (PostHog/Umami) |
| Biaya | $0 (semua free-tier) |
| Kompatibilitas | Chrome/Android (juri), responsive 360px↑ |

---

## 14. Analytics, Metrik & KPI

**Metrik produk (tampilkan di pitch sebagai "kalau diluncurkan"):**
- North Star: **tCO₂e terverifikasi & ter-offset**.
- ha mangrove terpantau, jumlah komunitas onboard, kredit terbit vs retired, GMV marketplace, Rp tersalur ke komunitas, retensi pembeli.

**Telemetry in-app:** event funnel (daftar proyek → MRV → terbit → terjual), waktu ke nilai, fitur terpakai. Tools: PostHog/Umami (gratis).

---

## 15. Prioritisasi Fitur

> **Hukum #1: fungsional > fancy.** Pastikan kolom 🟢 benar-benar JALAN sebelum menyentuh 🟡/🔵.

### 🟢 MVP — "Tulang punggung juara" (wajib sebelum submit)
- F1.1 auth multi-peran · F1.2 profil komunitas · F1.3 profil pembeli
- F2.1 buat proyek · F2.2 polygon+luas · F2.4 bukti GPS · F2.5 status pipeline
- F3.1 citra satelit · F3.3 NDVI · **F3.4 segmentasi mangrove** · **F3.6 estimasi tCO₂e** · F3.8 time-series · **F3.9 time-lapse** · **F3.12 laporan MRV PDF**
- F4.1 hitung kredit · F4.2 terbit kredit · F4.4 anti double-count · F4.5 sertifikat retire · F4.6 registry
- F5.1 jelajah (peta+filter) · F5.2 detail proyek · F5.3 listing harga · **F5.4 checkout**
- F6.1 portofolio dampak · F6.2 visualisasi
- F7.1 pendapatan komunitas · F7.3 kesehatan proyek
- **F8.1 AI copilot (RAG)** · **F8.5 kalkulator jejak**

### 🟡 V1 — Penguat (kejar setelah MVP solid)
- F1.4 dompet · F1.5 i18n/aksesibilitas · F2.3 baseline · F3.2 cloud mask · F3.5 kesehatan · F3.7 ketidakpastian · F3.10 alert · F3.11 ground-truth · F4.3 hash-anchor · F5.5 offset 1-klik · F5.8 badge/rating · F6.3 SDG · F6.4 ESG export · F7.2 payout · F7.4 misi · F8.2/8.3/8.4 AI extra · F9.1/9.2 field app · F10.x verifier console · F11.1/11.2 explorer publik · F12.1 notifikasi

### 🔵 V2 — Pamungkas (kalau waktu sisa / untuk roadmap pitch)
- F5.6 langganan · F5.7 API widget · F6.5 badge embeddable · F7.5 leaderboard · F7.6 pusat belajar · F8.6 voice · F9.3 patroli · F9.4 klasifikasi on-device · F10.4 fraud · F11.3 open data · F12.2 digest

---

## 16. Tech Stack & Opsi Arsitektur

```
Frontend  : Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
            MapLibre GL · Recharts/Tremor · Framer Motion · next-pwa
Backend   : Next.js Route Handlers / tRPC  +  Supabase (Postgres+PostGIS+pgvector+Auth+Storage+Realtime)
ML svc    : FastAPI (Python) di HF Spaces/Render — model ONNX (segmentasi/kesehatan)
            + in-browser onnxruntime-web (model ringan/field)
LLM/RAG   : Gemini Flash (utama) + Groq (cadangan) · embeddings → pgvector
Geo/Data  : Sentinel Hub/GEE/Planetary Computer · Open-Meteo · OSM tiles
Pay/Notif : Midtrans/Xendit sandbox · Resend · Fonnte/WA · FCM
Ledger    : SHA-256 hash-chain (+opsi Base Sepolia testnet)
Deploy    : Vercel (web) · HF Spaces/Render (ML) · Supabase (data) — $0
Quality   : Sentry (error) · PostHog/Umami (analytics) · Playwright (e2e demo)
```

**Keputusan arsitektur (opini PM):**
1. **Pakai Supabase, jangan bikin backend dari nol** → hemat ~2 minggu.
2. **Model berat di microservice; model ringan in-browser** → in-browser = demo ajaib + $0.
3. **Pra-komputasi MRV untuk 2–3 lokasi demo** → panggung offline 100% mulus; live-call hanya saat koneksi aman.
4. **Seed data kaya sejak hari 1** → app terlihat "hidup".
5. **Satu design system sejak awal** → konsistensi UI/UX (25%).

---

## 17. Roadmap Build 7 Minggu (17 Jun → 5 Agu 2026)

| Minggu | Fokus | Deliverable |
|---|---|---|
| **W1** | Setup, design system, skema DB+PostGIS, kumpulkan dataset & lokasi demo, wireframe. Daftar lomba (gelombang berjalan). | Repo + Figma + schema + dataset |
| **W2** | Train **Model #1 (segmentasi)** di Colab (paralel) + shell app (auth, layout, peta, navigasi 3 workspace). | Model v1 ONNX + kerangka app |
| **W3** | MRV Studio end-to-end: citra→NDVI→mask→tCO₂e→time-lapse (lokasi demo). | Alur MRV demo-able |
| **W4** | Penerbitan kredit + registry + marketplace + checkout + dashboard dampak. **MVP fungsional.** | MVP utuh, deploy Vercel |
| **W5** | AI copilot (RAG) + kalkulator jejak + laporan PDF + poles UI/UX + seed data kaya + akun demo. Mulai Proposal & Pitch Deck. | App rapi + draft proposal |
| **W6** | V1 terpilih (alert, ground-truth, verifier, explorer publik, notifikasi) + bug bash + **rekam video demo cadangan** + finalisasi proposal (7 BAB) + deck. | Proposal PDF + deck + video |
| **W7** | Hardening, uji koneksi jelek, lengkapi syarat submit (URL hosting aktif, link GitHub/Drive, akun demo). **Submit 1–2 hari sebelum deadline.** | ✅ SUBMIT |

---

## 18. Skrip Demo Final (20 menit: 10 presentasi + 10 QnA)

1. **Hook emosional (1 mnt):** "Setiap tahun Indonesia kehilangan mangrove seluas X lapangan bola. Komunitas yang menjaganya tak pernah dibayar. Hari ini itu berubah."
2. **Masalah & solusi (1,5 mnt):** flywheel 1 layar.
3. **Demo — Komunitas (3 mnt):** daftar proyek → gambar polygon → **MRV Studio**: tunjukkan citra satelit, NDVI, **mask mangrove (model sendiri)**, **time-lapse slider**, angka **tCO₂e + selang ketidakpastian** → terbitkan kredit → laporan PDF.
4. **Demo — Pembeli (2 mnt):** marketplace peta → buka proyek → **checkout offset** → **sertifikat** + **dashboard dampak** (ha, tCO₂e, Rp).
5. **Demo — Transparansi (1 mnt):** scan QR/serial → verifikasi publik + hash.
6. **Teknologi (1 mnt):** pamer notebook training + metrik IoU + arsitektur (pamer "model buatan sendiri + satelit").
7. **Dampak & roadmap (0,5 mnt):** SDG + rencana skala nasional.
- **Selalu siap:** video cadangan + data pra-render (venue offline).
- **Antisipasi QnA:** akurasi model, additionality/permanence, anti double-counting, model bisnis, keaslian (anti-plagiarisme), keberlanjutan.

---

## 19. Pemetaan ke Rubrik & Proposal

### 19.1 Ke rubrik penilaian
| Kriteria | Bobot | Fitur pendukung utama |
|---|---|---|
| Fungsionalitas & Fit | 40% | Alur end-to-end MVP (MRV→kredit→marketplace→sertifikat→dampak) yang benar-benar jalan |
| UI/UX | 25% | MRV Studio, time-lapse, dashboard, explorer (Modul 10) |
| Kreativitas & Inovasi | 20% | Model segmentasi sendiri + satelit + registry hash + AI copilot |
| Kesesuaian Tema | 15% | 3 subtema (Island+Green+pesisir) + SDG 13/14/8 |

### 19.2 Ke 7 BAB Proposal
- BAB I (latar/masalah) → §2 · BAB II (tim) → solo full-stack+ML · BAB III (deskripsi+teknologi) → §3, §6, §7, §16 · BAB IV (manfaat/dampak) → §3.2, §14, SDG · BAB V (masa depan) → §15 V2 + roadmap · BAB VI (tahapan) → §17 · BAB VII (kendala) → §20.
- **Nama file:** `ITFEST26_SoftwareDevelopment_NamaTim.pdf`

---

## 20. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Akurasi model satelit kurang | Klaim diragukan | Posisikan sebagai MRV-assist + tampilkan selang ketidakpastian + ground-truth + metrik jujur |
| API satelit lambat/limit saat demo | Demo macet | Pra-komputasi MRV lokasi demo + cache tile + mode offline |
| Scope creep (terlalu banyak fitur) | MVP tak selesai | Patuhi §15: 🟢 dulu, baru 🟡/🔵 |
| WiFi venue final buruk | Demo gagal | PWA offline + data seed lokal + **video cadangan** |
| Tuduhan template/tidak orisinal | Diskualifikasi | Logo/font/aset milik sendiri (OFL), kode orisinal, commit history rapi |
| Overclaim pasar karbon | Dikritik juri | Jujur sebagai prototipe/decision-support, sebut regulasi (Perpres NEK, IDX Carbon) |
| Kompleksitas geospasial untuk solo | Telat | Pakai PostGIS bawaan Supabase + turf.js + sumber tile siap pakai |

---

## 21. Glosarium

- **Blue Carbon:** karbon yang disimpan ekosistem pesisir (mangrove, lamun, rawa) — jauh lebih padat dari hutan daratan.
- **MRV:** Measurement, Reporting, Verification — proses mengukur & memverifikasi pengurangan/penyerapan emisi.
- **tCO₂e:** ton setara CO₂ — satuan standar kredit karbon.
- **Vintage:** tahun saat pengurangan/penyerapan emisi terjadi.
- **Retirement:** "mempensiunkan" kredit (dipakai untuk klaim netral, tak bisa dijual lagi).
- **Additionality:** bukti bahwa penyerapan terjadi karena proyek (bukan akan terjadi tanpa proyek).
- **Permanence / Buffer pool:** jaminan keberlanjutan; cadangan kredit untuk risiko (kebakaran, kerusakan).
- **NDVI/NDWI:** indeks vegetasi/air dari citra satelit.
- **Double counting:** kredit yang sama diklaim >1 kali — dicegah oleh registry & status eksklusif.
- **Ground-truth:** data lapangan untuk memvalidasi hasil satelit.

---

### ✅ Definition of Done (siap juara)
- [ ] Semua fitur 🟢 berjalan end-to-end & teruji di HP.
- [ ] ≥2 lokasi demo dengan MRV pra-komputasi + mask + time-lapse + tCO₂e.
- [ ] Checkout → sertifikat → dashboard dampak berfungsi.
- [ ] AI copilot menjawab dari data nyata.
- [ ] Registry publik + verifikasi serial/QR.
- [ ] UI konsisten (design system), mobile-first, ID/EN.
- [ ] URL hosting aktif + GitHub + akun demo + seed data kaya.
- [ ] Proposal 7 BAB + Pitch Deck + video demo cadangan.
- [ ] Logo/font/aset orisinal; tidak ada template mentah.

> *"Juara bukan yang fiturnya paling banyak di slide, tapi yang alurnya paling mulus saat didemokan dan paling dipercaya juri akan menyelamatkan sesuatu yang mereka pedulikan."*

---
*Dokumen ini adalah blueprint. Langkah berikut yang bisa saya bantu: (1) skema SQL final + migrasi Supabase, (2) scaffold Next.js + design system, (3) notebook training Model #1 (dataset + langkah + target IoU), (4) draft Proposal 7 BAB. Sebut nomornya.*
