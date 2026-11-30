import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { MapPinned } from "lucide-react";
import { MainNav } from "@/components/MainNav";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "KeduXplore", template: "%s · KeduXplore" },
  description: "Sistem Pendukung Keputusan pemilihan destinasi wisata Eks-Karesidenan Kedu (SAW vs TOPSIS).",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-slate-50 font-sans text-slate-900">
        <header className="border-b border-slate-200 bg-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-2 font-semibold text-slate-900">
              <MapPinned className="size-5 text-emerald-600" aria-hidden />
              <span>
                Kedu<span className="text-emerald-600">X</span>plore
              </span>
            </Link>
            <nav className="flex flex-wrap items-center justify-end gap-1 text-sm" aria-label="Navigasi utama">
              <MainNav />
            </nav>
          </div>
        </header>
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
          SPK Pemilihan Destinasi Wisata Eks-Karesidenan Kedu · SAW vs TOPSIS
        </footer>
      </body>
    </html>
  );
}
