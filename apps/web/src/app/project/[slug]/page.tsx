import Link from "next/link";
import { Icon } from "@/components/icon";

/* Ported from Stitch scr_projectpage — public, shareable project detail.
   ponytail: static mock (Mangrove Berau) regardless of [slug]; wire to a
   public /projects/{slug} endpoint later. */

const HERO_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCPSdE7yi8OwMTqatX--PesAKvtJjMV16QxI4I5BbyzWOvU0SGFzBHFZl2_ECZefOSL9OyM1GGIBXMRHNITH0n5Jk1iPeBbksYspwz4k2mY4kvUAiS1S9hv9Cu_Q6ksGmcdF1IHVawToN_2JLL6WgDVCfnkNO-YcxESyFbH9amoAmwDVKQhU3g44JV7N261esNy5Du_COienSdNYW1HD3UXFLY9PBUrecCHVjSk6kWECbKqXnboRgxRPjWHTY_ZwWU2xhU6HBvAK_Yn";
const COMPARE_IMG =
  "https://lh3.googleusercontent.com/aida-public/AB6AXuA7dM0m5uYRu0zSiGXftvm4N8PtqT0hklAk20v9B3vZmMQbDDJMS2WZ1lwW1tBZA8B_eyeRA84jBYMJpzM9WiGmmXywOVpjtfjTYbPpsIKXJhuuzd7_VRGSxwlPVcjHTdL34CSejw9v121X-q51SD-q9lHGZUPg_yLPMZ7g42OB55Jo5JOqrHjM8pEWpV88O2ThHwpx1CzeL74-n48YUNg5L7Q_sbU0yeJscAnJa6APj8obxs9ELqNW9TzI94x3FDHzIUDLEDqaM6F0";
const GALLERY = [
  "https://lh3.googleusercontent.com/aida-public/AB6AXuCw5BlQ13fCdV0AcfgqvvcyW4Sg_z-TFgR2Y28Gd2fhUBZiJNKd7E-vwiLSYDgAPmoDmcplkHjjYlcWdIbgwh_8q0ZcCkNfB-6xcsNEDJyAU3Hv14iewrB4sps2hHpJd5odEO6DUn4yAPqSgrzkqzUEICuK6CvUp3rf0jXwS3vbQ9CsLg4XDZCHCLiL8DONbFBP1pC9Af2m_9FVtiqtRGGES8dD1-G7Atts3aE4wxtBMJl2pmPF_WxmbfFdyFQFRklNbi8N76EMP66_",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuAjN9uGuFdkxtJkB3OJp3IEfpEOmKXBUOv1GgP7LBjq2T_d97JfzeMhCW0NCXq7ebES0McY3geo94nJHPzhr2O205HLhmh5MoSrfXbH9tRy8BX6a3Og1LXkpSlzzduMxF3-OHwwrLpVT6TIzoxgAllPai739rDoss0K1CRPXqqujObnlNoiuCK0bfvIU03V6H1VhKLuObWYLtxA0qKWdEVjQUFZ4pvv9iHP80JMp2u34p9oF1CfK0qmIofW_fEUHwpbufNKnpeSN-wC",
  "https://lh3.googleusercontent.com/aida-public/AB6AXuA7XsN7T_C8Mng7U4yLtEovrxd0QAFaFTiKXZ8gPJLW6NsT_k_VLPxPDSeo_G7ty7XSLX8VcGSCWjAKBXARm4biMZKIblRP6xRcGEEI6Y92Rz2Sf4Ww7Gkqx5K_yKJbnCn_FZsuVA401GZBwmmWd6a4NKeZubOP2sEO09MP31ncul5cdXPefMRjsj9MSdVjGruz5lNslwvzcw2wspuS16PpnwQIneXUa54wm20qJHf7VZr2VPcO5unTRelV6oHzn1ydSD4q5klhpJgm",
];

const SDGS = [["13", "#3F7E44", "Climate Action"], ["14", "#0A97D9", "Life Below Water"], ["8", "#A21942", "Decent Work"]];

export default function ProjectPage() {
  return (
    <div className="flex min-h-screen flex-col">
      {/* Top nav */}
      <nav className="fixed top-0 z-50 w-full border-b border-white/10 bg-surface/30 backdrop-blur-md">
        <div className="mx-auto flex h-20 w-full max-w-screen-2xl items-center justify-between px-8">
          <Link href="/" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-yellow-200">
              <Icon name="waves" className="text-on-primary" />
            </div>
            <span className="font-headline text-xl font-bold text-primary">BlueLedger</span>
          </Link>
          <div className="hidden items-center gap-8 md:flex">
            <Link href="/explorer" className="border-b-2 border-primary pb-1 font-headline text-sm font-bold text-primary">Explorer</Link>
            <Link href="/login" className="rounded px-3 py-2 font-headline text-sm text-on-surface/70 transition-colors hover:bg-white/5 hover:text-primary">Marketplace</Link>
            <a href="#" className="rounded px-3 py-2 font-headline text-sm text-on-surface/70 transition-colors hover:bg-white/5 hover:text-primary">About</a>
          </div>
          <Link href="/login" className="rounded-full border border-primary/30 bg-primary/10 px-6 py-2.5 font-medium text-primary transition-all hover:bg-primary/20">
            Masuk
          </Link>
        </div>
      </nav>

      <main className="flex-grow pt-20">
        {/* Hero */}
        <div className="relative h-[60vh] min-h-[500px] w-full">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={HERO_IMG} alt="Peta Mangrove Berau" className="h-full w-full object-cover opacity-80 mix-blend-luminosity" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
          <div className="pointer-events-none absolute bottom-0 left-0 mx-auto flex h-full w-full max-w-screen-2xl flex-col justify-end p-8 md:p-12 lg:px-24">
            <div className="pointer-events-auto mb-4 flex flex-wrap gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan/30 bg-cyan/10 px-3 py-1 text-sm font-medium text-cyan">
                <Icon name="satellite_alt" className="text-[16px]" /> Satelit-Verified
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
                <Icon name="verified" className="text-[16px]" /> High Integrity
              </span>
            </div>
            <h1 className="mb-2 font-headline text-5xl font-black tracking-tight text-white md:text-7xl">Mangrove Berau</h1>
            <div className="flex flex-wrap items-center gap-6 text-lg text-on-surface-variant">
              <span className="flex items-center gap-2"><Icon name="location_on" className="text-primary" /> Kalimantan Timur</span>
              <span className="flex items-center gap-2"><Icon name="group" className="text-cyan" /> Guardian: Pokmaswas Segara Hijau</span>
            </div>
          </div>
        </div>

        {/* Two column */}
        <div className="mx-auto flex max-w-screen-2xl flex-col gap-12 px-6 py-12 md:px-12 lg:flex-row lg:px-24">
          {/* Left */}
          <div className="w-full space-y-12 lg:w-2/3">
            {/* Metrics */}
            <section>
              <h2 className="mb-6 flex items-center gap-3 font-headline text-2xl font-bold text-white">
                <Icon name="analytics" className="text-cyan" /> Metrik Proyek
              </h2>
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {[["Luas Mangrove", "142.6", "ha"], ["tCO₂e Tersedia", "48.210", ""], ["NDVI Rata-rata", "0.78", ""]].map(([l, v, u]) => (
                  <div key={l} className="glass-panel group relative overflow-hidden rounded-xl border border-white/5 p-5">
                    <div className="absolute -right-4 -top-4 h-16 w-16 rounded-full bg-cyan/10 blur-xl transition-all group-hover:bg-cyan/20" />
                    <div className="mb-1 text-sm text-on-surface-variant">{l}</div>
                    <div className="font-headline text-2xl font-bold text-white">
                      {v} {u && <span className="text-sm font-normal text-on-surface-variant">{u}</span>}
                    </div>
                  </div>
                ))}
                <div className="glass-panel relative flex flex-col items-center justify-center overflow-hidden rounded-xl p-5 shadow-[inset_0_0_0_1px_rgba(56,189,248,0.3),0_0_15px_rgba(56,189,248,0.1)]">
                  <div className="mb-1 text-xs text-on-surface-variant">Status Kesehatan</div>
                  <div className="flex items-center gap-2 font-headline text-lg font-bold text-cyan">
                    <span className="relative flex h-3 w-3">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-cyan opacity-75" />
                      <span className="relative inline-flex h-3 w-3 rounded-full bg-cyan" />
                    </span>
                    Sehat
                  </div>
                </div>
              </div>
            </section>

            {/* Time-lapse compare */}
            <section className="glass-panel rounded-2xl border border-white/10 p-6">
              <div className="mb-6 flex items-center justify-between">
                <h3 className="font-headline text-xl font-bold text-white">Pertumbuhan Mangrove</h3>
                <div className="flex gap-2 text-sm font-medium">
                  <span className="rounded border border-outline bg-surface px-3 py-1">2019</span>
                  <span className="rounded border border-cyan/30 bg-cyan/20 px-3 py-1 text-cyan">2026</span>
                </div>
              </div>
              <div className="relative h-64 w-full overflow-hidden rounded-xl border border-outline bg-surface-variant">
                <div className="absolute inset-0 bg-cover bg-center opacity-50" style={{ backgroundImage: `url('${COMPARE_IMG}')` }} />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="relative h-full w-1 cursor-ew-resize bg-primary">
                    <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-primary shadow-lg shadow-primary/50">
                      <Icon name="compare_arrows" className="text-sm text-on-primary" />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Historic chart */}
            <section className="glass-panel rounded-2xl border border-white/10 p-6">
              <h3 className="mb-6 font-headline text-xl font-bold text-white">Penyerapan Karbon Historis</h3>
              <div className="flex h-48 items-end gap-2 rounded-lg border border-outline bg-surface px-4 pt-8">
                {[25, 50, 60, 75, 85, 100].map((h, i) => (
                  <div
                    key={i}
                    className={`w-1/6 rounded-t border-t border-cyan transition-colors ${i === 5 ? "bg-cyan shadow-[0_0_15px_rgba(56,189,248,0.5)]" : "bg-cyan/40 hover:bg-cyan/60"}`}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>
            </section>

            {/* Methodology + SDG */}
            <section className="space-y-6 leading-relaxed text-on-surface-variant">
              <div>
                <h3 className="mb-3 font-headline text-xl font-bold text-white">Metodologi &amp; Faktor Karbon</h3>
                <p>
                  Proyek ini menggunakan metodologi Verra VM0033 untuk restorasi ekosistem pesisir.
                  Perhitungan biomassa dilakukan melalui kombinasi citra satelit resolusi tinggi dan
                  verifikasi lapangan berkala oleh tim independen. Faktor karbon divalidasi silang
                  dengan data historis regional Kalimantan Timur.
                </p>
              </div>
              <div className="pt-4">
                <h4 className="mb-3 text-sm font-bold uppercase tracking-wider text-on-surface-variant">
                  Sustainable Development Goals (SDGs)
                </h4>
                <div className="flex flex-wrap gap-3">
                  {SDGS.map(([n, color, label]) => (
                    <span key={n} className="flex items-center gap-2 rounded-lg border border-outline bg-surface px-4 py-2 text-sm">
                      <span className="flex h-6 w-6 items-center justify-center rounded text-xs font-bold text-white" style={{ backgroundColor: color }}>{n}</span>
                      {label}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* Gallery */}
            <section>
              <h3 className="mb-4 font-headline text-xl font-bold text-white">Galeri Foto Lapangan</h3>
              <div className="grid grid-cols-3 gap-4">
                {GALLERY.map((src, i) => (
                  <div key={i} className="aspect-square overflow-hidden rounded-xl bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={src} alt={`Foto lapangan ${i + 1}`} className="h-full w-full object-cover transition-transform duration-500 hover:scale-105" />
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right: purchase card */}
          <div className="relative w-full lg:w-1/3">
            <div className="glass-panel sticky top-28 rounded-2xl border border-primary/20 p-8 shadow-[0_0_30px_rgba(212,175,55,0.05)]">
              <div className="mb-6 flex items-start justify-between">
                <h2 className="font-headline text-2xl font-bold text-white">Beli Offset Karbon</h2>
                <Icon name="verified" className="text-3xl text-primary" />
              </div>
              <div className="mb-8">
                <div className="mb-2 bg-gradient-to-r from-primary to-yellow-100 bg-clip-text font-headline text-4xl font-bold text-transparent">
                  Rp 320.000
                </div>
                <div className="flex items-center gap-2 text-sm text-on-surface-variant">
                  <span>per tCO₂e</span>
                  <span className="h-1 w-1 rounded-full bg-outline" />
                  <span className="font-medium text-cyan">1.2M tCO₂e Tersedia</span>
                </div>
              </div>
              <div className="mb-8 space-y-4">
                {[["Vintage", "2025 - 2026"], ["Sertifikasi", "Verra VCS"], ["Minimum Pembelian", "10 tCO₂e"]].map(([l, v]) => (
                  <div key={l} className="flex items-center justify-between border-b border-white/5 py-3 text-sm">
                    <span className="text-on-surface-variant">{l}</span>
                    <span className="font-medium text-white">{v}</span>
                  </div>
                ))}
              </div>
              <Link
                href="/login"
                className="mb-4 flex w-full items-center justify-center gap-2 rounded-xl bg-primary py-4 font-bold text-on-primary shadow-[0_0_20px_rgba(212,175,55,0.3)] transition-all hover:bg-primary-fixed"
              >
                <Icon name="shopping_cart" /> Beli Offset
              </Link>
              <div className="flex items-center justify-between border-t border-white/10 pt-4">
                <button className="flex items-center gap-2 text-sm text-on-surface-variant transition-colors hover:text-white">
                  <Icon name="share" className="text-[18px]" /> Bagikan Proyek
                </button>
                <div className="flex h-10 w-10 items-center justify-center rounded bg-white">
                  <Icon name="qr_code_2" className="text-2xl text-black" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-12 w-full border-t border-white/5 bg-surface-container-lowest">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-col items-center justify-between px-12 py-12 md:flex-row">
          <div className="mb-8 md:mb-0">
            <span className="font-headline text-lg font-black text-on-surface">BlueLedger</span>
            <p className="mt-2 text-xs text-on-surface-variant">© 2026 BlueLedger. All rights reserved.</p>
          </div>
          <div className="flex flex-wrap gap-8 text-sm">
            {["Methodology", "Verification", "Privacy Policy", "Terms of Service"].map((l) => (
              <a key={l} href="#" className="text-on-surface-variant transition-all hover:text-on-surface hover:underline">{l}</a>
            ))}
          </div>
        </div>
      </footer>
    </div>
  );
}
