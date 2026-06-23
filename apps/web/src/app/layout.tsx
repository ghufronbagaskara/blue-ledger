import type { Metadata } from "next";
import { Space_Grotesk, Inter } from "next/font/google";
import "./globals.css";

const display = Space_Grotesk({ variable: "--font-space-grotesk", subsets: ["latin"] });
const sans = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "BlueLedger — Blue Carbon MRV & Marketplace",
  description:
    "Jaga alam, hasilkan karbon. MRV karbon biru otomatis dari satelit + marketplace kredit untuk komunitas pesisir.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={`${display.variable} ${sans.variable} dark h-full antialiased`}>
      <head>
        {/* Material Symbols — used across Stitch screens for iconography */}
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=swap"
        />
      </head>
      <body className="flex min-h-full flex-col bg-background text-on-surface font-body antialiased">
        {children}
      </body>
    </html>
  );
}
