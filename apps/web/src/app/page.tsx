import Link from "next/link";
import { Icon } from "@/components/icon";
import { HomeStats } from "@/components/home-stats";
import { Reveal } from "@/components/motion";

/* Ported from Stitch scr_landing_1. Mostly a Server Component; the stats band
   and scroll reveals are client islands. Images localized to /public/img. */

const FLYWHEEL = [
  ["location_on", "Daftar lokasi", "Komunitas mendaftarkan area perlindungan."],
  ["memory", "Ukur otomatis AI", "Satelit & AI menganalisa biomassa."],
  ["verified_user", "Verifikasi", "Audit pihak ketiga yang independen."],
  ["storefront", "Jual offset", "Diperdagangkan di marketplace transparan."],
  ["payments", "Dana ke komunitas", "Pendapatan langsung untuk pelestari."],
];

const HERO_IMG =
  "/img/s-03f1aa657b.png";
const MANGROVE_IMG =
  "/img/s-21d3b4d358.png";

function Logo({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <div className={`${className} rounded-lg bg-gradient-to-br from-primary to-yellow-200 flex items-center justify-center`}>
      <Icon name="waves" className="text-on-primary text-lg" />
    </div>
  );
}

export default function Landing() {
  return (
    <div className="overflow-x-hidden selection:bg-primary/30 selection:text-primary">
      {/* TopNavBar */}
      <nav className="fixed top-0 z-50 w-full border-b border-surface-variant/20 bg-surface/80 shadow-sm backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6 md:px-12">
          <Link href="/" className="flex items-center gap-3">
            <Logo />
            <span className="font-headline text-xl font-bold tracking-tight text-on-surface">
              BlueLedger
            </span>
          </Link>
          <div className="hidden items-center gap-8 md:flex">
            {[
              ["Explorer", "/explorer"],
              ["Marketplace", "/login"],
              ["Kalkulator", "/calculator"],
              ["Belajar", "#ekosistem"],
            ].map(([l, href]) => (
              <Link
                key={l}
                href={href}
                className="rounded-lg px-3 py-2 font-body text-sm text-on-surface-variant transition-colors hover:bg-surface-variant/10 hover:text-primary"
              >
                {l}
              </Link>
            ))}
          </div>
          <Link
            href="/login"
            className="rounded-full bg-primary px-5 py-2 font-label text-sm font-semibold text-on-primary shadow-lg shadow-primary/20 transition-all duration-200 hover:opacity-90 active:scale-95"
          >
            Masuk
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <header className="hero-gradient relative flex min-h-[100dvh] items-center justify-center overflow-hidden pb-16 pt-24">
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-[10%] -top-[20%] h-[70vw] w-[70vw] rounded-full bg-blue-900/10 blur-[120px]" />
          <div className="absolute -left-[10%] bottom-[10%] h-[50vw] w-[50vw] rounded-full bg-primary/5 blur-[100px]" />
        </div>
        <div className="relative z-10 mx-auto w-full max-w-7xl px-6 md:px-12">
          <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-8">
            <div className="flex flex-col gap-8">
              <div className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1.5">
                <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                  Platform Karbon Biru
                </span>
              </div>
              <h1 className="text-glow font-headline text-5xl font-black leading-tight md:text-6xl lg:text-7xl">
                Jaga alam, <br />
                <span className="bg-gradient-to-r from-primary to-yellow-200 bg-clip-text text-transparent">
                  hasilkan karbon.
                </span>
              </h1>
              <p className="max-w-xl text-lg leading-relaxed text-on-surface-variant md:text-xl">
                BlueLedger mengubah mangrove yang dijaga komunitas menjadi kredit karbon biru
                terverifikasi, diukur otomatis dari satelit Sentinel-2 oleh AI internal kami.
              </p>
              <div className="flex flex-col gap-4 pt-4 sm:flex-row">
                <Link
                  href="/login"
                  className="flex items-center justify-center gap-2 rounded-full bg-primary px-8 py-4 font-label text-base font-semibold text-on-primary shadow-xl shadow-primary/20 transition-all duration-200 hover:opacity-90 active:scale-95"
                >
                  Mulai sebagai Komunitas
                  <Icon name="arrow_forward" className="text-sm" />
                </Link>
                <Link
                  href="/explorer"
                  className="glass-panel flex items-center justify-center gap-2 rounded-full border border-surface-variant px-8 py-4 font-label text-base font-semibold text-on-surface transition-all duration-200 hover:border-primary hover:text-primary active:scale-95"
                >
                  Jelajahi Explorer
                </Link>
              </div>
            </div>
            <div className="glass-panel group relative h-[500px] w-full overflow-hidden rounded-2xl lg:h-[650px]">
              <div className="absolute inset-0 z-10 bg-gradient-to-t from-background via-transparent to-transparent" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                alt="Citra satelit hutan mangrove bertemu laut dalam"
                src={HERO_IMG}
                className="absolute inset-0 h-full w-full transform object-cover transition-transform duration-1000 group-hover:scale-105"
              />
              <div className="glass-panel absolute left-6 top-6 z-20 rounded-lg border border-primary/20 px-4 py-3">
                <div className="mb-1 flex items-center gap-2">
                  <Icon name="satellite_alt" className="text-sm text-primary" />
                  <span className="text-xs font-semibold text-primary">Sentinel-2 Live</span>
                </div>
                <div className="font-headline text-2xl font-bold">12.4K ha</div>
                <div className="text-xs text-on-surface-variant">Terpantau aktif</div>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Stats band — real registry numbers, animated count-up */}
      <section className="relative z-20 mx-auto -mt-12 mb-24 max-w-7xl px-6 md:px-12">
        <HomeStats />
      </section>

      {/* Flywheel */}
      <section id="ekosistem" className="relative overflow-hidden bg-surface/30 py-24">
        <div className="relative z-10 mx-auto max-w-7xl px-6 md:px-12">
          <Reveal className="mb-20 text-center">
            <h2 className="mb-4 font-headline text-3xl font-bold md:text-4xl lg:text-5xl">
              Ekosistem BlueLedger
            </h2>
            <p className="mx-auto max-w-2xl text-lg text-on-surface-variant">
              Siklus transparan dari alam kembali ke masyarakat.
            </p>
          </Reveal>
          <div className="relative py-12">
            <div className="hidden flow-line md:block" />
            <div className="absolute bottom-0 left-1/2 top-0 w-0.5 -translate-x-1/2 bg-gradient-to-b from-transparent via-primary/50 to-transparent md:hidden" />
            <div className="relative z-10 grid gap-8 md:grid-cols-5 md:gap-4">
              {FLYWHEEL.map(([icon, title, desc], i) => {
                const active = i === 2;
                return (
                  <div
                    key={title}
                    className="group flex flex-col items-center text-center [&:not(:first-child)]:mt-8 md:[&:not(:first-child)]:mt-0"
                  >
                    <div
                      className={`relative mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border bg-surface shadow-lg transition-colors duration-300 ${
                        active
                          ? "border-primary/50 shadow-primary/20"
                          : "glass-panel border-surface-variant shadow-black/50 group-hover:border-primary"
                      }`}
                    >
                      <Icon
                        name={icon}
                        className={`text-3xl transition-colors ${
                          active ? "text-primary" : "text-on-surface group-hover:text-primary"
                        }`}
                      />
                      <div className="absolute -right-3 -top-3 flex h-6 w-6 items-center justify-center rounded-full bg-primary text-xs font-bold text-on-primary">
                        {i + 1}
                      </div>
                    </div>
                    <h3 className="mb-2 font-headline text-lg font-bold">{title}</h3>
                    <p className="text-sm text-on-surface-variant">{desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Value proposition — bento grid */}
      <section className="mx-auto max-w-7xl px-6 py-24 md:px-12">
        <Reveal className="grid auto-rows-[300px] grid-cols-1 gap-6 md:grid-cols-3">
          {/* Large card */}
          <div className="glass-panel group relative col-span-1 flex flex-col justify-end overflow-hidden rounded-3xl p-8 md:col-span-2">
            <div className="absolute inset-0 z-10 bg-gradient-to-tr from-surface/80 to-transparent" />
            <div
              className="absolute inset-0 h-full w-full bg-cover bg-center opacity-40 transition-transform duration-700 group-hover:scale-105"
              style={{ backgroundImage: `url('${MANGROVE_IMG}')` }}
            />
            <div className="relative z-20">
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full border border-primary/30 bg-primary/20 backdrop-blur-md">
                <Icon name="eco" className="text-primary" />
              </div>
              <h3 className="mb-3 font-headline text-2xl font-bold md:text-3xl">
                Dampak Nyata, Bukan Klaim
              </h3>
              <p className="max-w-md text-on-surface-variant">
                Kami memastikan setiap ton karbon yang diperdagangkan mewakili pelestarian alam yang
                terbukti secara on-chain.
              </p>
            </div>
          </div>

          {/* Tall card */}
          <div className="glass-panel relative flex flex-col overflow-hidden rounded-3xl p-8 md:row-span-2">
            <div className="absolute inset-0 z-10 bg-gradient-to-b from-surface/40 to-surface" />
            <div className="absolute inset-0 z-0 bg-[radial-gradient(#94A3B8_1px,transparent_1px)] opacity-10 [background-size:16px_16px]" />
            <div className="relative z-20 flex flex-1 flex-col">
              <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-full border border-surface-variant/50 bg-surface-variant">
                <Icon name="account_balance_wallet" className="text-on-surface" />
              </div>
              <h3 className="mb-3 font-headline text-xl font-bold md:text-2xl">
                Transparansi Ledger
              </h3>
              <p className="mb-8 flex-1 text-on-surface-variant">
                Setiap transaksi dapat dilacak ke titik koordinat asalnya. Kepercayaan dibangun di
                atas data publik yang tidak dapat diubah.
              </p>
              <div className="glass-panel mt-auto rounded-xl border border-surface-variant/50 p-4">
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-xs text-on-surface-variant">Tx: 0x8f…3b1a</span>
                  <span className="text-xs font-bold text-primary">Verified</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                  <div className="h-full w-3/4 bg-primary" />
                </div>
              </div>
            </div>
          </div>

          {/* Small card 1 */}
          <div className="glass-panel flex flex-col justify-between rounded-3xl p-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-surface-variant/50 bg-surface-variant">
              <Icon name="groups" className="text-on-surface" />
            </div>
            <div>
              <h3 className="mb-2 font-headline text-xl font-bold">Kekuatan Komunitas</h3>
              <p className="text-sm text-on-surface-variant">
                Pemberdayaan ekonomi lokal melalui insentif konservasi langsung.
              </p>
            </div>
          </div>

          {/* Small card 2 */}
          <div className="glass-panel group relative flex flex-col justify-between overflow-hidden rounded-3xl p-8">
            <div className="absolute inset-0 z-0 bg-gradient-to-br from-primary/10 to-transparent" />
            <div className="relative z-10 flex h-10 w-10 items-center justify-center rounded-full border border-primary/30 bg-primary/20">
              <Icon name="analytics" className="text-primary" />
            </div>
            <div className="relative z-10">
              <h3 className="mb-2 font-headline text-xl font-bold">AI Sentinel-2</h3>
              <p className="text-sm text-on-surface-variant">
                Pemantauan satelit real-time dengan tingkat akurasi tinggi.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      {/* Footer */}
      <footer className="mt-24 w-full border-t border-surface-variant/20 bg-surface py-12">
        <div className="mx-auto max-w-7xl px-6 md:px-12">
          <div className="mb-12 flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <Logo className="w-8 h-8 opacity-70 grayscale" />
                <span className="font-headline text-xl font-black text-on-surface">BlueLedger</span>
              </div>
              <p className="max-w-xs text-sm text-on-surface-variant">
                Jaga alam, hasilkan karbon. Solusi karbon biru terpercaya dari Indonesia untuk
                dunia.
              </p>
            </div>
            <div className="flex flex-col gap-6 sm:flex-row sm:gap-12">
              <div className="flex flex-col gap-3">
                <h4 className="text-sm font-bold uppercase tracking-wider text-on-surface">
                  Platform
                </h4>
                {[
                  ["Explorer", "/explorer"],
                  ["Marketplace", "/login"],
                  ["Kalkulator", "/calculator"],
                ].map(([l, href]) => (
                  <Link key={l} href={href} className="text-xs text-on-surface-variant hover:text-primary">
                    {l}
                  </Link>
                ))}
              </div>
              <div className="flex flex-col gap-3">
                <h4 className="text-sm font-bold uppercase tracking-wider text-on-surface">Legal</h4>
                {["Kebijakan Privasi", "Syarat & Ketentuan", "Hubungi Kami"].map((l) => (
                  <a key={l} href="#" className="text-xs text-on-surface-variant hover:text-primary">
                    {l}
                  </a>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-col-reverse items-center justify-between gap-6 border-t border-surface-variant/10 pt-8 md:flex-row">
            <p className="text-xs text-on-surface-variant">
              © 2026 BlueLedger. All rights reserved.
            </p>
            <div className="flex gap-4">
              {[
                ["8", "SDG 8: Decent Work"],
                ["13", "SDG 13: Climate Action"],
                ["14", "SDG 14: Life Below Water"],
              ].map(([n, t]) => (
                <div
                  key={n}
                  title={t}
                  className="flex h-10 w-10 items-center justify-center rounded-md border border-surface-variant/50 bg-surface-variant text-xs font-bold text-on-surface"
                >
                  {n}
                </div>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
