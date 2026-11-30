import type { ReactNode } from "react";
import { Alert } from "@/components/Alert";

export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: string; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="text-sm font-medium text-emerald-700">{eyebrow}</p>}
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {description && <p className="mt-1 max-w-3xl text-sm text-slate-600">{description}</p>}
      </div>
      {actions}
    </header>
  );
}

/** Tampilan status muat/gagal standar untuk data SPK. */
export function LoadState({ loading, error }: { loading: boolean; error: { message: string; details: string[] } | null }) {
  if (error) {
    return (
      <div className="space-y-2">
        <Alert tone="error" title={error.message} details={error.details} />
        <p className="text-xs text-slate-500">
          Pastikan MySQL berjalan, total bobot kriteria = 1,0, dan seluruh sel matriks sudah terisi (panel Admin).
        </p>
      </div>
    );
  }
  if (loading) {
    return (
      <div className="animate-pulse space-y-3" aria-busy="true" aria-label="Memuat data">
        <div className="h-24 rounded-xl bg-slate-200/70" />
        <div className="h-64 rounded-xl bg-slate-200/70" />
      </div>
    );
  }
  return null;
}

export function StatCard({ label, value, hint, children }: { label: string; value: ReactNode; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold text-slate-900">{value}</p>
      {hint && <p className="mt-0.5 text-sm text-slate-600">{hint}</p>}
      {children}
    </div>
  );
}

export function JenisBadge({ jenis }: { jenis: "benefit" | "cost" }) {
  return (
    <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${jenis === "benefit" ? "bg-sky-100 text-sky-800" : "bg-rose-100 text-rose-800"}`}>
      {jenis}
    </span>
  );
}

export function Card({ title, description, children, actions }: { title?: string; description?: ReactNode; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white">
      {(title || actions) && (
        <div className="flex flex-col gap-2 border-b border-slate-100 px-4 py-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            {title && <h2 className="font-semibold text-slate-900">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-slate-500">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

/** Kelas tabel data angka. */
export const tbl = {
  wrap: "overflow-x-auto rounded-lg border border-slate-200",
  table: "w-full border-collapse text-sm",
  th: "whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3 py-2 text-left text-xs font-semibold text-slate-600",
  thNum: "whitespace-nowrap border-b border-slate-200 bg-slate-50 px-3 py-2 text-right text-xs font-semibold text-slate-600",
  td: "whitespace-nowrap border-b border-slate-100 px-3 py-1.5",
  tdNum: "whitespace-nowrap border-b border-slate-100 px-3 py-1.5 text-right font-mono tabular-nums",
};
