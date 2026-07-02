import type { Metadata, Viewport } from "next";
import { PwaRegister } from "@/components/pwa-register";
import "./globals.css";

export const metadata: Metadata = {
  title: "BlueLedger — Blue Carbon MRV & Marketplace",
  description:
    "Jaga alam, hasilkan karbon. MRV karbon biru otomatis dari satelit + marketplace kredit untuk komunitas pesisir.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#020617",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className="dark h-full antialiased">
      <head>
        {/* Material Symbols — used across Stitch screens for iconography */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body className="flex min-h-full flex-col bg-background text-on-surface font-body antialiased">
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
