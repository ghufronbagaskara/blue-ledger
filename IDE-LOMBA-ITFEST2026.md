# Battle Plan — Software Development Competition, IT Festival 2026 (IPB)
### Brainstorm ide aplikasi pemenang untuk **Solo Dev** | Tema: *Driving Sustainability in Nature Through Digital Innovation*

> Disusun dengan kacamata Product Manager. Target: **menang**, bukan sekadar ikut.
> Profil builder: full-stack kuat + bisa training model + nyaman geospatial/data, nyala di **ketiga** subtema.
> Deadline submit: **5 Agustus 2026 23:59 WIB**. Hari ini 17 Juni 2026 → realistis **~7 minggu**.

---

## 0. TL;DR — Baca ini dulu (30 detik)

**Rekomendasi #1 (JUARA play):** **"BlueLedger"** — platform *Blue Carbon MRV* untuk komunitas pesisir/pulau kecil. Pakai **citra satelit Sentinel-2 gratis + model segmentasi mangrove buatan sendiri** untuk mengukur karbon biru, lalu menghubungkan komunitas ke **pasar kredit karbon**. Menyentuh **3 subtema sekaligus** (Small Island + Green Economy + sedikit Agro), sangat selaras keahlian juri IPB, dan punya "wow factor" teknis yang jarang berani disentuh peserta lain.

**Rekomendasi #2 (safe + impactful):** **"NusaTrace"** — traceability rantai pasok agro *farm-to-table* + **AI grading produk via computer vision** + optimasi rute distribusi. Paling aman terhadap rubrik (fungsional, jelas, demo-able).

**Rekomendasi #3 (paling emosional):** **"Nelayan Pintar"** — super-app nelayan pulau kecil: prediksi zona tangkap (citra laut), cuaca/keselamatan, harga pasar real-time, SOS. Cerita juara, demo menyentuh.

Detail lengkap + 20+ ide lain ada di bawah. Bagian **§1 (cara menang)**, **§6 (juara pick)**, dan **§8 (timeline)** adalah inti.

---

## 1. Cara Menang Lomba INI (analisis rubrik — wajib paham)

Memenangkan lomba bukan soal ide terbaik, tapi **ide terbaik yang cocok dengan kertas penilaian**. Ini rubriknya:

### Seleksi Awal (online) — yang menentukan Anda 10 besar
| Kriteria | Bobot | Artinya untuk Anda |
|---|---|---|
| **Fungsionalitas & Fit** | **40%** | Fitur LENGKAP & jalan beneran. Bukan mockup. Ini bobot terbesar → **kelengkapan > kepintaran**. |
| **Tampilan / UI-UX** | **25%** | Harus terlihat seperti produk startup, bukan tugas kuliah. |
| **Kreativitas & Inovasi** | **20%** | Di sinilah "model buatan sendiri + satelit" memberi nilai. |
| **Kesesuaian Tema** | **15%** | Mudah diraih kalau ide benar; jangan sampai melenceng. |

### Final (offline) — akumulasi
| Kriteria | Bobot |
|---|---|
| **Hasil Karya Aplikasi** | **70%** |
| **Presentasi** (10 mnt presentasi + 10 mnt tanya jawab + demo) | **30%** |

### 7 Hukum kemenangan (turunan dari rubrik di atas)
1. **Fungsional menang dari fancy.** 40% nilai ada di "fitur lengkap & jalan". Lebih baik 6 fitur yang benar-benar jalan daripada 15 fitur setengah jadi. Demo yang nge-*lag*/error = bunuh diri.
2. **UI/UX adalah 25% — perlakukan sebagai fitur, bukan finishing.** Pakai design system rapi sejak awal (lihat §7). Map-based dashboard + data viz = terlihat mahal.
3. **Satu "wow" teknis yang nyata.** Juri ingat 1 hal. Buat itu **model AI buatan sendiri** (segmentasi satelit / grading CV) — bukan sekadar "panggil ChatGPT API". Ini pembeda 20% kreativitas.
4. **Cerita > fitur.** Juri IPB = orang agro/lingkungan/pesisir. Bangun narasi: "Indonesia negara kepulauan & mangrove terbesar dunia; pesisir kita underserved." Emosi memutuskan, logika membenarkan.
5. **Akun demo + data seed yang kaya.** Juknis menyarankan akun demo. Aplikasi kosong = terlihat mati. Isi dengan data dummy realistis (peta penuh marker, grafik berisi).
6. **Selalu sediakan fallback offline untuk demo.** Final OFFLINE di Gedung Zeta IPB. WiFi venue tak bisa dipercaya. Siapkan mode demo lokal / data cache / video cadangan.
7. **Proposal & pitch deck = 1 sumber kebenaran.** Map proposal 1:1 ke 7 BAB yang diminta (§9). Banyak tim bagus gugur di seleksi awal karena proposalnya lemah, padahal app-nya oke.

> ⚠️ **Aturan diskualifikasi yang gampang kena:** dilarang pakai template jadi tanpa pengembangan (poin 15) — jadi jangan submit "starter kit" mentah; logo/font/aset harus dari Anda. Karya harus orisinal & belum pernah dilombakan (poin 13). 1 tim 1 karya (poin 16).

---

## 2. Arsenal Senjata GRATIS (semua yang bisa Anda integrasikan)

Anda minta "list semua yang bisa diwujudkan". Ini gudang senjata gratis untuk solo dev. Pakai ini sebagai *menu integrasi* untuk menambah kesan "banyak service & canggih".

### Hosting / Infra (free tier cukup untuk lomba)
- **Vercel / Netlify / Cloudflare Pages** — deploy Next.js, gratis, domain `*.vercel.app` (penuhi syarat "URL hosting aktif").
- **Cloudflare Workers / Pages Functions** — serverless gratis, edge.
- **Render / Railway / Fly.io** — backend kontainer, cron, worker.
- **Hugging Face Spaces** — host model/inference API gratis (CPU; ada antrian GPU).
- **Google Colab / Kaggle Notebooks** — GPU gratis untuk **training model sendiri**.

### Database / Backend-as-a-Service
- **Supabase** — Postgres + Auth + Storage + Realtime + **PostGIS (geospatial!)** + Edge Functions. *Pilihan utama untuk Anda.*
- **Firebase** — Auth, Firestore, FCM push, Hosting.
- **Neon / Xata** — Postgres serverless gratis.
- **Upstash** — Redis & Kafka serverless gratis (queue, rate-limit, realtime).
- **Turso / PocketBase** — SQLite edge / all-in-one ringan.

### AI / LLM (gratis atau free tier murah hati)
- **Google Gemini API** — free tier sangat royal (Flash). Untuk chatbot/agent/RAG/vision.
- **Groq** — inference LLM super cepat (Llama, dll), free tier — bagus untuk demo "real-time AI".
- **OpenRouter** — banyak model gratis (`:free`).
- **Cohere** — embeddings & rerank gratis untuk RAG.
- **Hugging Face Inference API** — ribuan model siap pakai.
- **Cerebras / Together** — free credits.

### Computer Vision / Model tooling
- **Roboflow** — labeling + train + deploy CV (free tier), dataset publik melimpah.
- **Ultralytics YOLO (v8/v11)** — train detektor/segmentasi sendiri di Colab.
- **TensorFlow.js / ONNX Runtime Web / transformers.js** — jalankan model **di browser** (no server cost, terlihat ajaib saat demo offline!).
- **MediaPipe** — vision/pose/hand on-device.
- **OpenCV.js** — image processing in-browser.

### Geospatial / Satelit / Cuaca (kekuatan rahasia Anda)
- **Sentinel-2 / Sentinel Hub** (Copernicus, **gratis**) — citra satelit 10m, NDVI, deteksi vegetasi/mangrove/lahan.
- **Google Earth Engine** — komputasi geospasial planet-scale, gratis untuk riset/edu.
- **NASA Earthdata / FIRMS** — hotspot kebakaran, suhu permukaan laut, klorofil (untuk zona ikan!).
- **OpenStreetMap + Overpass** — peta & POI gratis.
- **MapLibre GL / Leaflet** — peta interaktif open-source (gratis, tanpa token).
- **Open-Meteo** — cuaca & marine forecast **gratis tanpa API key** (gelombang, angin — emas untuk app nelayan).
- **BMKG open data** — cuaca/gempa Indonesia.
- **AISStream.io** — data posisi kapal (AIS) real-time gratis (deteksi illegal fishing!).
- **Global Fishing Watch API** — data aktivitas perikanan global, gratis untuk non-komersial.

### Optimasi / Algoritma (untuk kesan "engine pintar")
- **Google OR-Tools** — Vehicle Routing Problem (rute distribusi), penjadwalan, knapsack. Sangat mengesankan di subtema logistik.
- **Prophet / statsmodels / XGBoost** — forecasting harga/permintaan/hasil panen.

### Pembayaran / Identitas / Lain-lain (penambah "kelengkapan produk")
- **Midtrans / Xendit (sandbox)** — simulasi pembayaran (untuk marketplace).
- **Resend / Brevo** — email transaksional gratis.
- **Twilio / Fonnte / WA Cloud API** — notifikasi WhatsApp (relevan banget di Indonesia).
- **Clerk / Supabase Auth** — auth + social login.
- **Polygon Amoy / Base Sepolia (testnet)** — anchor hash untuk traceability (blockchain-lite, gratis).
- **QR (qrcode lib)** — traceability/tiket, murah & demo-able.
- **Web Speech API / Whisper** — input suara (inklusif untuk petani/nelayan literasi rendah).
- **PWA + Workbox** — offline-first (krusial untuk pulau terpencil & demo offline).

---

## 3. Senjata AI/ML — terutama **MODEL BUATAN SENDIRI** (faktor "seksi")

Anda bilang model buatan sendiri "mungkin terlihat lebih seksi sehingga menang". **Benar.** Ini pembeda 20% kreativitas + bahan pamer pas tanya-jawab juri. Semua di bawah ini bisa dilatih **gratis di Colab/Kaggle** dan di-deploy sebagai ONNX/TF.js (in-browser) atau microservice di HF Spaces.

| Model buatan sendiri | Dataset gratis | Teknik | Dipakai di ide |
|---|---|---|---|
| **Segmentasi mangrove/lahan dari Sentinel-2** | Copernicus + Global Mangrove Watch labels | U-Net / DeepLab / NDVI+RandomForest | BlueLedger (#1) |
| **Klasifikasi penyakit tanaman** | PlantVillage (54k gambar) | Transfer learning MobileNetV3 → ONNX | NusaTrace / AgriDoc |
| **Grading/ripeness buah & sayur** | Fruits-360, custom foto | CNN klasifikasi + regresi mutu | NusaTrace grading |
| **Klasifikasi sampah** | TrashNet, TACO | YOLO/CNN | Waste-to-Wealth |
| **Prediksi zona tangkap ikan** | NASA SST + klorofil + tangkapan | Gradient boosting / heatmap | Nelayan Pintar |
| **Prediksi shelf-life / spoilage** | Sintetis (suhu×waktu×komoditas) | Regresi (XGBoost) | Cold-chain |
| **Prediksi hasil panen dari NDVI time-series** | Sentinel-2 + data BPS | LSTM/XGBoost | Agri-fintech |
| **OCR struk → emisi/biaya** | Receipts dataset | Donut/TrOCR + rules | Carbon accounting UMKM |
| **Deteksi coral bleaching** | Citra reef publik | CNN klasifikasi | Reef monitor |
| **Klasifikasi spesies ikan** | Fish4Knowledge | CNN | Traceability perikanan |

**Pola deploy yang bikin juri kagum:** model jalan **langsung di browser** (transformers.js/ONNX Runtime Web). Saat demo Anda buka kamera HP, foto daun/buah/sampah, hasil keluar **tanpa internet**. Itu momen "wow" yang menang.

**Plus layer LLM (Gemini/Groq) di atas model sendiri:** model sendiri menghasilkan *angka/klasifikasi*, LLM menerjemahkan jadi *saran bahasa manusia* ("daun ini terkena hawar; semprot X, panen tunda 5 hari"). Kombinasi **model sendiri (kuantitatif) + LLM (penjelasan)** = arsitektur juara.

---

## 4. KATALOG IDE (sebanyak-banyaknya) — per subtema, lengkap dengan skor

> Skor = perkiraan kekuatan terhadap rubrik (⭐ = lemah, ⭐⭐⭐⭐⭐ = sangat kuat). **Wow** = faktor inovasi. **Solo** = kemudahan dikerjakan sendiri 7 minggu (🟢 mudah / 🟡 menantang / 🔴 berat).

### 🏝️ A. SMART SMALL ISLAND

**A1. BlueLedger — Blue Carbon MRV & Marketplace** ⭐⭐⭐⭐⭐ | Wow: 🔥🔥🔥 | Solo: 🟡 *(JUARA PICK — detail §6)*
- **Problem:** Komunitas pesisir menjaga mangrove tapi tak punya akses ke uang karbon karena MRV (Measurement-Reporting-Verification) mahal & rumit.
- **Solusi:** Auto-ukur luas & kesehatan mangrove dari **Sentinel-2** + **model segmentasi sendiri** → estimasi stok karbon biru → terbitkan "kredit" terverifikasi → marketplace mempertemukan komunitas pulau dengan pembeli (perusahaan yang butuh offset).
- **Wow:** Satelit + model sendiri + peta time-lapse perubahan hutan + estimasi rupiah karbon.
- **Sentuh:** Small Island **+** Green Economy. Selaras 100% dengan keahlian juri IPB (kehutanan/kelautan).

**A2. Nelayan Pintar — Super-app Nelayan Pulau Kecil** ⭐⭐⭐⭐⭐ | Wow: 🔥🔥 | Solo: 🟢
- **Problem:** Nelayan kecil boros BBM cari ikan, rentan cuaca, & ditekan harga tengkulak.
- **Solusi:** Peta **prediksi zona tangkap** (SST + klorofil NASA + model sendiri) • cuaca laut & tinggi gelombang (Open-Meteo Marine) • **tombol SOS** + share lokasi • **harga pasar harian** & jual langsung ke pembeli (potong tengkulak) • catatan tangkapan.
- **Wow:** Heatmap ikan + safety. Demo sangat menyentuh ("menyelamatkan nyawa & nafkah").
- **Inklusif:** voice + ikon besar (literasi rendah). PWA offline-first.

**A3. PulauOS — Digital Twin Ketahanan Pulau** ⭐⭐⭐⭐ | Wow: 🔥🔥🔥 | Solo: 🔴
- **Problem:** Pemda pulau kecil sulit merencanakan energi-air-pangan-sampah secara terpadu.
- **Solusi:** Kembar digital: slider skenario ("+200 turis", "musim kering 3 bln") → simulasi ketersediaan air/energi/pangan + rekomendasi AI. Agent-based sim sederhana + peta.
- **Catatan:** Sangat keren & inovatif tapi sulit terlihat "fungsional" untuk end-user; risiko abstrak. Bagus kalau Anda jago. 

**A4. JagaLaut — Deteksi Illegal Fishing** ⭐⭐⭐⭐ | Wow: 🔥🔥🔥 | Solo: 🟡
- **Solusi:** Gabungkan **AIS (AISStream) + Global Fishing Watch** → deteksi kapal "gelap" (mematikan AIS) di kawasan konservasi, alert ke pengawas. Peta real-time + skor risiko.
- **Wow tinggi**, tapi value untuk "pengguna umum" kurang jelas; lebih cocok B2G.

**A5. PanganPulau — Early Warning Ketahanan Pangan** ⭐⭐⭐⭐ | Wow: 🔥🔥 | Solo: 🟡
- **Solusi:** Gabungkan cuaca + jadwal kapal logistik + stok pasar + harga → prediksi risiko kelangkaan pangan per pulau, dashboard pemda + alert warga. Forecasting time-series.

**A6. AirPulau — Manajemen Air Bersih & Panen Hujan** ⭐⭐⭐ | Wow: 🔥 | Solo: 🟢
- **Solusi:** Hitung potensi panen air hujan dari luas atap + curah hujan; monitoring tandon (IoT sim); optimasi distribusi air komunal.

**A7. PulauSehat — Telemedicine Offline-First** ⭐⭐⭐ | Wow: 🔥 | Solo: 🟢
- **Solusi:** Triase gejala via AI (offline ruleset + LLM saat online), antrian rujukan kapal/puskesmas, rekam medis lokal. Inklusi kesehatan pulau terpencil.

**A8. EnergiPulau — Manajemen Microgrid Komunitas** ⭐⭐⭐ | Wow: 🔥🔥 | Solo: 🟡
- **Solusi:** Dashboard surya+baterai+genset desa, prediksi beban & produksi (model), penjadwalan, simulasi peer-to-peer energy trading.

### 🌾 B. SMART AGROINDUSTRY & LOGISTIC

**B1. NusaTrace — Traceability + AI Grading + Optimasi Rute** ⭐⭐⭐⭐⭐ | Wow: 🔥🔥 | Solo: 🟡 *(RUNNER-UP — detail §6)*
- **Problem:** Rantai pasok agro tak transparan; petani ditekan harga; mutu tak terstandar; distribusi boros.
- **Solusi (3 modul):**
  1. **Traceability** QR farm-to-table (hash di testnet = anti-palsu). Scan QR → lihat asal, tanggal panen, jejak suhu.
  2. **AI Grading** produk via **computer vision sendiri** (mutu A/B/C, kematangan) — adil & objektif untuk petani.
  3. **Logistik** optimasi rute multi-stop (OR-Tools) + prediksi spoilage cold-chain.
- **Wow:** Scan QR konsumen + grading kamera + peta rute teroptimasi. Sangat selaras IPB.

**B2. AgriDoc — Dokter Tanaman AI + Agronomist** ⭐⭐⭐⭐ | Wow: 🔥🔥 | Solo: 🟢
- **Solusi:** Foto daun → **model penyakit sendiri (PlantVillage)** → diagnosis + LLM beri resep & jadwal. Plus cuaca mikro, kalender tanam, komunitas. Klasik tapi sangat fungsional & demo-able.

**B3. HargaAdil — Prediksi Harga & Pasar Langsung Petani** ⭐⭐⭐⭐ | Wow: 🔥 | Solo: 🟢
- **Solusi:** Forecast harga komoditas (data BPS/PIHPS) + marketplace D2C petani→pembeli (potong tengkulak) + rekomendasi waktu jual. Dampak ekonomi jelas.

**B4. RantaiDingin — Cold-Chain Monitoring & Anti-Susut** ⭐⭐⭐⭐ | Wow: 🔥🔥 | Solo: 🟡
- **Solusi:** Simulasi IoT sensor suhu (WebSocket) sepanjang pengiriman + **model prediksi shelf-life** → alert sebelum busuk + reroute. Susut pascapanen Indonesia besar → impact kuat.

**B5. GudangPintar — Inventory + Demand Forecast** ⭐⭐⭐ | Wow: 🔥 | Solo: 🟢
- **Solusi:** Manajemen stok agro + forecast permintaan (Prophet) + saran reorder + FEFO (first-expire-first-out).

**B6. TaniScore — Agri-Fintech / Credit Scoring Petani** ⭐⭐⭐⭐ | Wow: 🔥🔥🔥 | Solo: 🟡
- **Solusi:** Skor kredit petani dari **data alternatif**: NDVI lahan (satelit) + riwayat panen + cuaca → buka akses pinjaman. Sangat inovatif & berdampak inklusi keuangan. Wow tinggi.

**B7. MuatBalik — Optimasi Logistik & Backhaul** ⭐⭐⭐ | Wow: 🔥🔥 | Solo: 🟡
- **Solusi:** Cocokkan truk kosong arah balik dengan muatan agro (kurangi "empty miles" & emisi). VRP + matching. Green + logistik.

### 💚 C. GREEN ECONOMY

**C1. KarbonUMKM — AI Carbon Accounting untuk UMKM** ⭐⭐⭐⭐ | Wow: 🔥🔥 | Solo: 🟢
- **Problem:** UMKM butuh laporan emisi (untuk ekspor/ESG) tapi tak mampu konsultan.
- **Solusi:** Upload struk listrik/BBM/belanja → **OCR sendiri + LLM** → otomatis hitung emisi Scope 1/2/3 → dashboard + saran reduksi + sertifikat. Sangat praktis, fungsional, demo-able.

**C2. SimbioSis — Industrial Symbiosis Marketplace** ⭐⭐⭐⭐ | Wow: 🔥🔥🔥 | Solo: 🟡
- **Solusi:** "Limbah satu pabrik = bahan baku pabrik lain." Matching engine (embeddings) mempertemukan aliran material limbah antar-UMKM dalam radius → ekonomi sirkular nyata. Inovatif & jarang dibuat.

**C3. DaurValue — Waste-to-Wealth + AI Sortir Sampah** ⭐⭐⭐ | Wow: 🔥 | Solo: 🟢
- **Solusi:** Marketplace bank sampah + **klasifikasi sampah via kamera (model sendiri)** + estimasi nilai + rute penjemputan. Umum, tapi solid.

**C4. JejakHijau — Material Passport / LCA Produk** ⭐⭐⭐ | Wow: 🔥🔥 | Solo: 🟡
- **Solusi:** Hitung jejak karbon & "paspor material" produk untuk klaim ramah lingkungan terverifikasi (anti-greenwashing) + QR transparansi.

**C5. ReparasiKita — Ekonomi Perbaikan/Reuse** ⭐⭐ | Wow: 🔥 | Solo: 🟢
- **Solusi:** Platform "right to repair": cari tukang reparasi, panduan AI perbaikan, marketplace sparepart bekas. Perpanjang umur barang = green.

**C6. SuryaP2P — Simulator Perdagangan Energi Surya Antar-Tetangga** ⭐⭐⭐ | Wow: 🔥🔥 | Solo: 🟡
- **Solusi:** Komunitas berbagi surplus listrik surya, penyeimbangan beban, billing otomatis (blockchain-lite). Edukatif & futuristik.

> **Ringkasan ranking gabungan (peluang menang):** A1 (BlueLedger) ≈ B1 (NusaTrace) > A2 (Nelayan Pintar) > B6 (TaniScore) ≈ C1 (KarbonUMKM) ≈ C2 (SimbioSis) > sisanya.

---

## 5. Deep Dive — Top 5 yang saya rekomendasikan

### 🥇 5.1 BlueLedger (A1) — kenapa ini play juara
- **Diferensiasi maksimal:** hampir tidak ada peserta D3/D4/S1 yang berani menyentuh "satelit + segmentasi mangrove + pasar karbon". Anda otomatis di luar kerumunan.
- **Multi-subtema:** centang Small Island + Green Economy → aman di kriteria Kesesuaian Tema, dan terlihat ambisius.
- **Narasi juara untuk juri IPB:** Indonesia punya **±20% mangrove dunia** & potensi blue carbon raksasa. Anda menyajikan solusi yang mereka *peduli*.
- **Risiko:** akurasi model & data karbon. **Mitigasi:** posisikan sebagai *decision-support & MRV-assist* (bukan klaim ilmiah final); tampilkan rentang ketidakpastian — justru terlihat dewasa.

### 🥈 5.2 NusaTrace (B1) — paling aman menang
- Paling "lengkap & fungsional" (skor 40% kuat): 3 modul nyata, semuanya demo-able dalam 20 menit.
- Sangat selaras IPB (agro). Risiko teknis paling rendah. Kalau Anda ingin **probabilitas menang tertinggi dengan risiko terendah**, ambil ini.

### 🥉 5.3 Nelayan Pintar (A2) — paling emosional & paling mudah
- Solo-dev friendly (🟢), data semua gratis (Open-Meteo Marine, NASA SST), demo menyentuh hati.
- Kelemahan: "prediksi zona ikan" perlu hati-hati klaimnya. Jual sebagai *advisory + keselamatan + akses pasar*, bukan jaminan.

### 5.4 TaniScore (B6) — inovasi tertinggi (dark horse)
- "Credit scoring petani dari satelit" = sangat jarang & sangat berdampak. Kalau eksekusi rapi, ini bisa mengejutkan & menang lewat 20% kreativitas + cerita inklusi keuangan. Risiko: butuh framing agar tak terlihat "kompleks tanpa fungsi".

### 5.5 KarbonUMKM (C1) — paling cepat jadi, paling fungsional
- OCR + LLM + dashboard = bisa selesai cepat, sangat "berfungsi". Cocok kalau waktu mepet. Wow lebih rendah dari yang lain.

---

## 6. 🏆 SPEK LENGKAP — Pilihan Juara: **BlueLedger** (+ catatan jika ambil NusaTrace)

> Saya beri spek mendalam untuk **BlueLedger** sebagai play juara. Kalau Anda ingin main aman, ganti ke **NusaTrace** (spek ringkas di akhir bagian). Keduanya pakai arsitektur §7 yang sama.

### 6.1 One-liner
> *"BlueLedger mengubah hutan mangrove yang dijaga komunitas pesisir menjadi kredit karbon biru terverifikasi — diukur otomatis dari satelit oleh AI — dan menjualnya ke pasar, sehingga menjaga alam jadi menghasilkan."*

### 6.2 Persona & alur
- **Komunitas/Pokmaswas pesisir (penjual karbon):** daftar lokasi, lihat luas & kesehatan mangrove dari satelit, terbitkan kredit, terima pesanan & dana.
- **Perusahaan/Individu (pembeli offset):** jelajah proyek di peta, lihat bukti satelit & dampak, beli kredit, dapat sertifikat + tracking dampak.
- **Verifikator/Admin:** tinjau klaim, lihat perubahan tutupan lahan time-lapse, setujui.

### 6.3 Fitur (urut prioritas — bangun atas-ke-bawah)
**Inti (wajib, jadikan jalan beneran):**
1. **Peta proyek interaktif** (MapLibre) — marker lokasi mangrove, klik → detail.
2. **Mesin estimasi karbon:** ambil tile Sentinel-2 area → **model segmentasi mangrove sendiri** → luas (ha) × faktor karbon → tCO₂e + estimasi nilai (Rp).
3. **Time-lapse perubahan tutupan** (slider tahun) — visual "wow" yang membuktikan dampak/keaslian.
4. **Penerbitan kredit** + halaman proyek publik (ada QR & ID unik).
5. **Marketplace + checkout** (Midtrans sandbox) → **sertifikat PDF** + ledger transaksi (hash di testnet = anti-double-count).
6. **Dashboard dampak** pembeli & komunitas (tCO₂e, Rp, ha terjaga, tren).

**Pendukung (penambah kelengkapan):**
7. **Asisten AI (Gemini/Groq)** — jelaskan hasil, jawab "berapa karbon di lokasi saya?", bantu isi proposal proyek.
8. **MRV report generator** — PDF laporan terstandar (terlihat profesional & "fungsional").
9. **Auth & peran** (Supabase Auth), notifikasi (email/WA).
10. **Mode lapangan** PWA offline (foto ground-truth + GPS untuk validasi).
11. **Leaderboard & badge** komunitas (gamifikasi pemberdayaan).

### 6.4 Komponen AI (tunjukkan ini saat tanya-jawab)
- **Model sendiri #1 — Segmentasi mangrove** (U-Net/DeepLab atau NDVI+RandomForest) dilatih di Colab pakai Sentinel-2 + label Global Mangrove Watch. Output mask → luas.
- **Model sendiri #2 (opsional) — Klasifikasi kesehatan/kerapatan** (sehat/terdegradasi) dari indeks vegetasi.
- **LLM layer** — narasi & Q&A + bantu menulis MRV.
- **Pamer:** tunjukkan notebook training + metrik (IoU/akurasi) di pitch deck → bukti "model buatan sendiri", bukan API.

### 6.5 Yang membuatnya menang (peta ke rubrik)
- Fungsionalitas 40% → end-to-end nyata: satelit→ukur→terbit→beli→sertifikat.
- UI/UX 25% → map + time-lapse + dashboard = terlihat produk kelas dunia.
- Kreativitas 20% → satelit + 2 model sendiri + ledger.
- Tema 15% → menabrak 3 subtema; sangat "nature + digital".

### 6.6 Kalau memilih **NusaTrace** (main aman) — fitur inti
1. Onboarding produk + **QR per batch** (hash testnet).
2. **AI Grading kamera** (model CV sendiri: mutu/kematangan) → harga acuan adil.
3. Halaman publik scan-QR (asal, panen, jejak suhu, grade) untuk konsumen.
4. **Optimasi rute distribusi** (OR-Tools VRP) di peta + estimasi emisi/biaya.
5. **Prediksi spoilage cold-chain** (model regresi) + alert.
6. Dashboard petani (harga, riwayat, pendapatan) + asisten LLM.

---

## 7. Stack Teknis & Arsitektur (rekomendasi solo-dev, semua gratis)

```
Frontend  : Next.js (App Router) + TypeScript + Tailwind + shadcn/ui
            + MapLibre GL (peta) + Recharts/Visx (grafik) + Framer Motion
            + PWA (next-pwa/Workbox) untuk offline + install
Auth/DB   : Supabase (Postgres + PostGIS + Auth + Storage + Realtime + Edge Fn)
AI infra  : Model sendiri → train di Colab → export ONNX
            → in-browser (onnxruntime-web/transformers.js) ATAU
            → microservice FastAPI di HF Spaces/Render
LLM       : Gemini Flash (utama) + Groq (cadangan cepat) via server route
Geo/Data  : Sentinel-2 (Copernicus), NASA Earthdata, Open-Meteo, OSM
Optim     : OR-Tools (Python microservice) untuk routing (jika logistik)
Pay/Notif : Midtrans sandbox, Resend (email), Fonnte/WA (opsional)
Deploy    : Vercel (web) + HF Spaces/Render (model) + Supabase (data)
Ledger    : hash SHA-256 → anchor opsional ke Base Sepolia testnet
```

**Prinsip arsitektur untuk solo dev:**
- **BaaS dulu (Supabase) — jangan bikin backend dari nol.** Hemat 2 minggu.
- **Model berat → microservice terpisah; model ringan → in-browser.** In-browser = momen demo ajaib + nol biaya.
- **Seed data realistis sejak hari 1.** App harus terlihat "hidup".
- **Design system sejak awal** (shadcn + 1 palet + 1 font pair) → UI/UX konsisten = 25% nilai aman.

### Desain visual (UI/UX = 25%, jangan disepelekan)
- Palet: hijau-laut/teal + netral; mode terang bersih + 1 aksen.
- Font: pasangan display+sans (mis. *Sora/Satoshi* + *Inter*). Ingat: **font & aset wajib dari Anda** (poin 15).
- Pola: dashboard kartu, peta full-bleed, micro-interaction, empty-state yang ramah, skeleton loading. Mobile-first (juri akan buka di HP).

---

## 8. Timeline Solo-Dev 7 Minggu (17 Jun → 5 Agu 2026)

> Submit dulu sebelum mepet. Target **functional MVP minggu ke-4**, sisanya poles + isi konten.

| Minggu | Fokus | Output |
|---|---|---|
| **W1 (17–23 Jun)** | Riset cepat + kunci ide + desain. Bikin wireframe, design system, skema DB, kumpulkan dataset. **Daftar Gelombang 1 (Rp80k, ditutup 15 Jun?)** → cek; kalau lewat, Gelombang 2. | Repo, Figma/wireframe, schema, dataset ter-download |
| **W2 (24–30 Jun)** | **Train model #1** di Colab (parallel) + bangun shell app (auth, layout, peta, navigasi). | Model v1 (ONNX) + app kerangka jalan |
| **W3 (1–7 Jul)** | Fitur inti #1–3 jalan end-to-end (mis. satelit→ukur→peta). Integrasi model. | Alur utama demo-able |
| **W4 (8–14 Jul)** | Fitur inti #4–6 (penerbitan/marketplace/dashboard) + LLM layer. **MVP fungsional.** | MVP lengkap, deploy ke Vercel |
| **W5 (15–21 Jul)** | Poles UI/UX, animasi, empty-state, mobile, seed data kaya, akun demo. Mulai **Proposal + Pitch Deck**. *(Pengumpulan karya dibuka 16 Jul.)* | App rapi + draft proposal |
| **W6 (22–28 Jul)** | Fitur pendukung (sertifikat/QR/notif/PWA offline), bug bash, **rekam video demo cadangan**, finalisasi proposal (7 BAB) + pitch deck. | Proposal PDF + deck + video |
| **W7 (29 Jul–4 Agu)** | Hardening, uji di koneksi jelek, lengkapi syarat submit (URL hosting aktif, link GitHub/Drive, akun demo). **Submit 1–2 hari sebelum deadline.** | **SUBMIT** |
| **5 Agu** | Buffer terakhir + submit final. | ✅ |

**Cadangan jika waktu kritis:** potong fitur pendukung, pertahankan 4–5 fitur inti yang **benar-benar jalan**. Ingat hukum #1: fungsional > banyak.

---

## 9. Menang di Proposal, Pitch & Demo (jangan kalah di sini)

### Proposal (PDF) — map 1:1 ke struktur wajib (§H juknis)
1. **Sampul:** Nama Tim, Nama Aplikasi, Logo (buat logo sendiri!).
2. **Daftar Isi.**
3. **BAB I Pendahuluan:** angka-angka problem (luas mangrove hilang/tahun, susut pascapanen %, nelayan tertekan harga) → bangun urgensi.
4. **BAB II Tim:** solo — tonjolkan peran penuh (PM+dev+designer+ML). Jujur & percaya diri.
5. **BAB III Deskripsi Aplikasi:** ide, fitur utama, teknologi (sebut model sendiri + satelit → kesan teknis tinggi).
6. **BAB IV Manfaat & Dampak:** dampak ke masyarakat/lingkungan + SDG (13 Climate, 14 Life Below Water, 8 Decent Work).
7. **BAB V Implementasi Masa Depan:** roadmap (skala nasional, integrasi pemda, dll).
8. **BAB VI Tahapan Pengembangan:** ceritakan proses (riset→model→MVP→deploy) + screenshot.
9. **BAB VII Kendala:** jujur (akurasi model, data) + cara Anda mengatasinya → terlihat matang.
- **Penamaan file wajib:** `ITFEST26_SoftwareDevelopment_NamaTim.pdf`

### Pitch deck & presentasi final (10 mnt + 10 mnt QnA)
- Struktur: **Problem (emosi) → Solusi (1 layar) → Demo live (inti) → Dampak/angka → Teknologi (pamer model sendiri) → Roadmap → Ask.**
- **Demo live dulu, slide belakangan.** Tapi **selalu** punya video cadangan (venue offline).
- Siapkan jawaban QnA: akurasi model, skalabilitas, bisnis model, keaslian (anti-plagiarisme), keberlanjutan.

### Checklist syarat submit (§G juknis) — jangan ada yang bolong
- [ ] Proposal PDF (nama file sesuai format)
- [ ] Pitch Deck PDF
- [ ] **Link hasil karya** (URL hosting aktif — web)
- [ ] **Link GitHub / Google Drive** produk
- [ ] **Akun demo** untuk juri
- [ ] Logo, font, ikon, aset = **buatan/lisensi sendiri** (poin 15)
- [ ] Karya orisinal & belum pernah dilombakan (poin 13)
- [ ] Twibbon + follow IG @itfestmicroipb + nama asli di WA (syarat administratif)

---

## 10. Keputusan cepat (kalau Anda minta saya pilihkan)

- **Ingin peluang menang TERTINGGI dengan risiko terkendali, dan Anda menikmati geospatial/ML:** → **BlueLedger**. Ini play juara sejati.
- **Ingin paling aman, fungsional, selaras juri agro, risiko teknis rendah:** → **NusaTrace**.
- **Waktu/energi terbatas, ingin yang cepat jadi tapi tetap menyentuh:** → **Nelayan Pintar**.
- **Ingin jadi kuda hitam yang mengejutkan juri:** → **TaniScore**.

Saran pribadi saya sebagai PM: **BlueLedger** untuk menang, dengan disiplin keras pada hukum #1 (fungsional > fancy). Kalau Anda merasa 7 minggu terlalu sempit untuk satelit, jatuh ke **NusaTrace** tanpa ragu — itu tetap podium.

---

### Langkah berikutnya yang bisa saya bantu (tinggal bilang)
1. **Kunci 1 ide** → saya buatkan **PRD lengkap + skema database + arsitektur + breakdown task per hari**.
2. **Scaffold proyek** Next.js + Supabase + design system siap pakai.
3. **Rencana training model** (notebook Colab, dataset, langkah, target metrik).
4. **Draft Proposal 7 BAB** + outline Pitch Deck.

> *"Juri tidak memilih kode terbaik. Mereka memilih solusi yang paling mereka percayai akan menyelamatkan sesuatu yang mereka pedulikan — dan berjalan mulus saat didemokan."*
