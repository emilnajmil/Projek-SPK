"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { Grid3x3, ListChecks, LogOut, MapPin } from "lucide-react";
import { apiFetch } from "@/lib/client-api";

const LINKS = [
  { href: "/admin/kriteria", label: "Kriteria & Bobot", icon: ListChecks },
  { href: "/admin/alternatif", label: "Destinasi Wisata", icon: MapPin },
  { href: "/admin/matriks", label: "Matriks Penilaian", icon: Grid3x3 },
];

export function AdminNav({ username }: { username: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function logout() {
    setPending(true);
    await apiFetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/login");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-2 sm:flex-row sm:items-center sm:justify-between">
      <nav className="flex flex-wrap gap-1" aria-label="Navigasi admin">
        {LINKS.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium ${
                active ? "bg-emerald-50 text-emerald-800" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          );
        })}
      </nav>
      <div className="flex items-center justify-between gap-3 px-2 text-sm sm:justify-end">
        <span className="text-slate-500">
          Masuk sebagai <span className="font-medium text-slate-800">{username}</span>
        </span>
        <button
          onClick={logout}
          disabled={pending}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        >
          <LogOut className="size-4" aria-hidden />
          Keluar
        </button>
      </div>
    </div>
  );
}
