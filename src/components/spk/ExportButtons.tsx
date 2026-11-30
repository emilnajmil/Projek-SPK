"use client";

import { useState } from "react";
import { FileSpreadsheet, FileText } from "lucide-react";
import type { HitungResponse, SensitivitasResponse } from "@/lib/spk-api-types";
import { btnSecondary } from "@/components/admin/ui";

/** Tombol unduh laporan Excel (.xlsx) & PDF. Sertakan `sensitivitas` agar ikut diekspor bila sudah dimuat. */
export function ExportButtons({ hasil, sensitivitas }: { hasil: HitungResponse | null; sensitivitas?: SensitivitasResponse | null }) {
  const [busy, setBusy] = useState<"xlsx" | "pdf" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(kind: "xlsx" | "pdf") {
    if (!hasil) return;
    setBusy(kind);
    setError(null);
    try {
      const mod = await import("@/lib/export-laporan");
      if (kind === "xlsx") await mod.exportExcel(hasil, sensitivitas);
      else await mod.exportPdf(hasil, sensitivitas);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal membuat file.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col items-start gap-1 sm:items-end">
      <div className="flex flex-wrap gap-2">
        <button className={btnSecondary} onClick={() => run("xlsx")} disabled={!hasil || busy !== null}>
          <FileSpreadsheet className="size-4 text-emerald-700" aria-hidden />
          {busy === "xlsx" ? "Membuat Excel…" : "Download Excel"}
        </button>
        <button className={btnSecondary} onClick={() => run("pdf")} disabled={!hasil || busy !== null}>
          <FileText className="size-4 text-rose-700" aria-hidden />
          {busy === "pdf" ? "Membuat PDF…" : "Download PDF"}
        </button>
      </div>
      {error && <p className="text-xs text-red-700">{error}</p>}
    </div>
  );
}
