"use client";

import { useSyncExternalStore } from "react";
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import type { ComparisonRow } from "@/lib/spk/types";
import { fmt6 } from "./format";

/** Warna kategorikal tervalidasi (validate_palette.js: CVD ΔE 24.7, normal ΔE 33.6, kontras ≥ 3:1). */
export const SERIES = { saw: "#2a78d6", topsis: "#eb6834" } as const;

interface Datum {
  label: string;
  kode: string;
  nama: string;
  saw: number;
  topsis: number;
  rankSaw: number;
  rankTopsis: number;
}

function TooltipBox({ active, payload }: { active?: boolean; payload?: { payload: Datum }[] }) {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs shadow-md">
      <p className="font-semibold text-slate-900">
        {d.kode} · {d.nama}
      </p>
      <dl className="mt-1 grid grid-cols-[auto_auto_auto] items-center gap-x-2 gap-y-0.5 text-slate-700">
        <span className="size-2.5 rounded-sm" style={{ background: SERIES.saw }} aria-hidden />
        <dt>SAW</dt>
        <dd className="text-right font-mono tabular-nums">
          {fmt6(d.saw)} <span className="text-slate-500">(#{d.rankSaw})</span>
        </dd>
        <span className="size-2.5 rounded-sm" style={{ background: SERIES.topsis }} aria-hidden />
        <dt>TOPSIS</dt>
        <dd className="text-right font-mono tabular-nums">
          {fmt6(d.topsis)} <span className="text-slate-500">(#{d.rankTopsis})</span>
        </dd>
      </dl>
    </div>
  );
}

const MQ = "(min-width: 640px)";
function subscribe(cb: () => void) {
  const mql = window.matchMedia(MQ);
  mql.addEventListener("change", cb);
  return () => mql.removeEventListener("change", cb);
}
/** true di layar ≥ 640px (label nama lengkap), false di layar sempit (label kode saja). */
function useWide(): boolean {
  return useSyncExternalStore(subscribe, () => window.matchMedia(MQ).matches, () => true);
}

/**
 * Grafik batang horizontal berkelompok: nilai preferensi V SAW vs V TOPSIS per destinasi (satu sumbu 0–1).
 * Diurutkan berdasarkan `sortBy`. Tabel di halaman yang sama menjadi tampilan tabelnya.
 */
export function VBarChart({ rows, sortBy = "saw" }: { rows: ComparisonRow[]; sortBy?: "saw" | "topsis" }) {
  const data: Datum[] = [...rows]
    .sort((a, b) => (sortBy === "saw" ? a.rankSaw - b.rankSaw : a.rankTopsis - b.rankTopsis) || a.index - b.index)
    .map((r) => ({
      label: `${r.kode} ${r.nama ?? ""}`.trim(),
      kode: r.kode,
      nama: r.nama ?? "",
      saw: r.vSaw,
      topsis: r.vTopsis,
      rankSaw: r.rankSaw,
      rankTopsis: r.rankTopsis,
    }));
  const wide = useWide();
  // 2 batang × 10px + celah 2px + udara antarkategori
  const height = Math.max(240, data.length * 30 + 60);

  return (
    <div style={{ height }} role="img" aria-label={`Grafik batang nilai preferensi V SAW dan TOPSIS untuk ${data.length} destinasi`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 4, left: 4 }} barGap={2} barCategoryGap={6}>
          <CartesianGrid horizontal={false} stroke="#e7e6e2" strokeWidth={1} />
          <XAxis
            type="number"
            domain={[0, 1]}
            ticks={[0, 0.2, 0.4, 0.6, 0.8, 1]}
            tickFormatter={(v: number) => v.toLocaleString("id-ID", { maximumFractionDigits: 1 })}
            tick={{ fill: "#52514e", fontSize: 12 }}
            axisLine={{ stroke: "#d4d3cf" }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey={wide ? "label" : "kode"}
            width={wide ? 240 : 40}
            tick={{ fill: "#3f3e3b", fontSize: 12 }}
            tickFormatter={(s: string) => (s.length > 26 ? `${s.slice(0, 25)}…` : s)}
            axisLine={false}
            tickLine={false}
            interval={0}
          />
          <Tooltip content={<TooltipBox />} cursor={{ fill: "rgba(15, 23, 42, 0.05)" }} />
          <Legend
            verticalAlign="top"
            align="left"
            height={32}
            iconType="square"
            formatter={(value: string) => <span className="text-sm text-slate-700">{value}</span>}
          />
          <Bar dataKey="saw" name="V SAW" fill={SERIES.saw} barSize={10} radius={[0, 4, 4, 0]} isAnimationActive={false} />
          <Bar dataKey="topsis" name="V TOPSIS" fill={SERIES.topsis} barSize={10} radius={[0, 4, 4, 0]} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
