"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";
import type { HitungResponse, SensitivitasResponse } from "@/lib/spk-api-types";
import type { SensitivityScenario } from "@/lib/spk/types";
import { Alert } from "@/components/Alert";
import { ExportButtons } from "./ExportButtons";
import { useSpkHitung, useSpkSensitivitas } from "./useSpk";
import { fmt4, fmt6, fmtDelta, fmtPct, fmtPct100 } from "./format";
import { SERIES, VBarChart } from "./VBarChart";
import { Card, LoadState, PageHeader, StatCard, tbl } from "./ui";

type SortKey = "saw" | "topsis" | "d";

export function PerbandinganView() {
  const hitung = useSpkHitung(null);
  const sens = useSpkSensitivitas(true);
  const data = hitung.data;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow="Analisis komparatif"
        title="Perbandingan SAW vs TOPSIS"
        description="Selisih peringkat, Korelasi Rank Spearman ρ, irisan Top-5, dan uji sensitivitas bobot (±10% dan ±20% relatif per kriteria, dinormalisasi ulang)."
        actions={<ExportButtons hasil={data} sensitivitas={sens.data} />}
      />
      <LoadState loading={hitung.loading && !data} error={data ? null : hitung.error} />
      {data && (
        <>
          <Metrik data={data} />
          <Card
            title="Grafik Nilai Preferensi V"
            description="Batang biru = SAW, oranye = TOPSIS, pada satu sumbu 0–1. Arahkan kursor ke batang untuk melihat nilai dan peringkat."
          >
            <ChartSection data={data} />
          </Card>
          <TabelPerbandingan data={data} />
          <SensitivitasPanel state={sens} />
        </>
      )}
    </main>
  );
}

function Metrik({ data }: { data: HitungResponse }) {
  const p = data.perbandingan;
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Korelasi Spearman ρ" value={<span className="font-mono">{fmt4(p.spearmanRho)}</span>} hint={p.interpretasi}>
        <p className="mt-1 text-xs text-slate-500">
          {p.metodeRho === "spearman-klasik"
            ? `ρ = 1 − 6Σd² / (m(m²−1)) = 1 − 6·${p.sumD2} / (${p.m}·${p.m * p.m - 1})`
            : p.metodeRho === "pearson-rank-ties"
              ? "Ada peringkat kembar → Pearson pada peringkat fraksional"
              : "Tidak terdefinisi"}
        </p>
      </StatCard>
      <StatCard label={`Irisan Top-${p.topN}`} value={`${p.irisanTop.jumlah} / ${p.topN}`} hint={`${fmtPct100(p.irisanTop.persen)} sama`}>
        <p className="mt-1 text-xs text-slate-500">{p.irisanTop.kode.join(", ") || "—"}</p>
      </StatCard>
      <StatCard label="Peringkat identik" value={`${p.rankIdentik.jumlah} / ${p.m}`} hint={`${fmtPct100(p.rankIdentik.persen, 1)} destinasi`}>
        <p className="mt-1 text-xs text-slate-500">{p.rankIdentik.kode.join(", ") || "—"}</p>
      </StatCard>
      <StatCard label="Σd²" value={<span className="font-mono">{p.sumD2}</span>} hint={`Top-1: SAW ${data.saw.urutan[0].kode} · TOPSIS ${data.topsis.urutan[0].kode}`}>
        <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-slate-600">
          <TopMini label="Top-5 SAW" color={SERIES.saw} kode={p.topSaw} />
          <TopMini label="Top-5 TOPSIS" color={SERIES.topsis} kode={p.topTopsis} />
        </div>
      </StatCard>
    </div>
  );
}

function TopMini({ label, color, kode }: { label: string; color: string; kode: string[] }) {
  return (
    <div>
      <p className="flex items-center gap-1 font-medium text-slate-700">
        <span className="size-2 rounded-sm" style={{ background: color }} aria-hidden />
        {label}
      </p>
      <p className="font-mono">{kode.join(" ")}</p>
    </div>
  );
}

function ChartSection({ data }: { data: HitungResponse }) {
  const [sortBy, setSortBy] = useState<"saw" | "topsis">("saw");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <span className="text-slate-600">Urutkan menurut:</span>
        {(["saw", "topsis"] as const).map((k) => (
          <button
            key={k}
            onClick={() => setSortBy(k)}
            aria-pressed={sortBy === k}
            className={`rounded-md border px-2.5 py-1 ${sortBy === k ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 text-slate-700 hover:bg-slate-50"}`}
          >
            Peringkat {k === "saw" ? "SAW" : "TOPSIS"}
          </button>
        ))}
      </div>
      <VBarChart rows={data.perbandingan.baris} sortBy={sortBy} />
    </div>
  );
}

function SortBtn({ k, active, onSort, children }: { k: SortKey; active: SortKey; onSort: (k: SortKey) => void; children: string }) {
  return (
    <button onClick={() => onSort(k)} className={`underline-offset-2 hover:underline ${active === k ? "text-slate-900 underline" : ""}`} aria-pressed={active === k}>
      {children}
      {active === k ? " ↓" : ""}
    </button>
  );
}

function TabelPerbandingan({ data }: { data: HitungResponse }) {
  const [sortKey, setSortKey] = useState<SortKey>("saw");
  const p = data.perbandingan;
  const rows = useMemo(
    () =>
      [...p.baris].sort((a, b) =>
        sortKey === "saw"
          ? a.rankSaw - b.rankSaw || a.index - b.index
          : sortKey === "topsis"
            ? a.rankTopsis - b.rankTopsis || a.index - b.index
            : Math.abs(b.d) - Math.abs(a.d) || a.rankSaw - b.rankSaw,
      ),
    [p.baris, sortKey],
  );

  return (
    <Card title="Tabel Perbandingan Peringkat" description="d = Rank SAW − Rank TOPSIS. Klik judul kolom Rank atau |d| untuk mengurutkan.">
      <div className={`${tbl.wrap} max-h-[640px] overflow-y-auto`}>
        <table className={tbl.table}>
          <thead className="sticky top-0 z-10">
            <tr>
              <th className={tbl.th}>Destinasi</th>
              <th className={tbl.th}>Kabupaten/Kota</th>
              <th className={tbl.thNum}>V SAW</th>
              <th className={tbl.thNum}>
                <SortBtn k="saw" active={sortKey} onSort={setSortKey}>Rank SAW</SortBtn>
              </th>
              <th className={tbl.thNum}>V TOPSIS</th>
              <th className={tbl.thNum}>
                <SortBtn k="topsis" active={sortKey} onSort={setSortKey}>Rank TOPSIS</SortBtn>
              </th>
              <th className={tbl.thNum}>
                <SortBtn k="d" active={sortKey} onSort={setSortKey}>d</SortBtn>
              </th>
              <th className={tbl.thNum}>d²</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.kode} className={b.d === 0 ? "bg-emerald-50/40" : "hover:bg-slate-50"}>
                <td className={tbl.td}>
                  <span className="font-mono text-xs text-slate-500">{b.kode}</span> {b.nama}
                  {b.d === 0 && <span className="ml-2 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-medium text-emerald-800">identik</span>}
                </td>
                <td className={`${tbl.td} text-slate-600`}>{data.alternatif[b.index].kabupaten}</td>
                <td className={tbl.tdNum}>{fmt6(b.vSaw)}</td>
                <td className={`${tbl.tdNum} font-semibold`}>{b.rankSaw}</td>
                <td className={tbl.tdNum}>{fmt6(b.vTopsis)}</td>
                <td className={`${tbl.tdNum} font-semibold`}>{b.rankTopsis}</td>
                <td className={tbl.tdNum}>{b.d > 0 ? `+${b.d}` : b.d < 0 ? `−${Math.abs(b.d)}` : "0"}</td>
                <td className={tbl.tdNum}>{b.d2}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="bg-slate-50">
              <td className={`${tbl.td} font-semibold`} colSpan={7}>
                Σd²
              </td>
              <td className={`${tbl.tdNum} font-semibold`}>{p.sumD2}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  );
}

function Berubah({ kode, berubah }: { kode: string; berubah: boolean }) {
  return berubah ? (
    <span className="inline-flex items-center gap-1 font-medium text-amber-800">
      <AlertTriangle className="size-3.5" aria-hidden />
      {kode} <span className="text-[10px] uppercase">berubah</span>
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-slate-700">
      <CheckCircle2 className="size-3.5 text-emerald-600" aria-hidden />
      {kode}
    </span>
  );
}

function SensitivitasPanel({ state }: { state: { data: SensitivitasResponse | null; error: { message: string; details: string[] } | null; loading: boolean } }) {
  const { data, error, loading } = state;
  if (error) return <Alert tone="error" title={`Uji sensitivitas gagal: ${error.message}`} details={error.details} />;
  if (loading || !data) return <LoadState loading error={null} />;

  const sk = data.skenario;
  const berubahSaw = sk.filter((s) => s.top1SawBerubah).length;
  const berubahTopsis = sk.filter((s) => s.top1TopsisBerubah).length;
  const minStabil = (get: (s: SensitivityScenario) => number | null) => Math.min(...sk.map((s) => get(s) ?? 1));
  const rhoRange = sk.map((s) => s.spearmanSawVsTopsis ?? NaN).filter(Number.isFinite);

  return (
    <Card
      title="Uji Sensitivitas Bobot"
      description="Setiap kriteria diubah relatif w′ₖ = wₖ·(1+δ), lalu seluruh bobot dinormalisasi ulang (Σw″ = 1). ρ stabilitas membandingkan peringkat skenario dengan peringkat bobot awal pada metode yang sama."
    >
      <div className="mb-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Skenario diuji" value={sk.length} hint={`${data.kriteria.length} kriteria × ${data.deltas.length} perubahan (${data.deltas.map(fmtDelta).join(", ")})`} />
        <StatCard
          label="Top-1 SAW berubah"
          value={`${berubahSaw} / ${sk.length}`}
          hint={`Dasar: ${data.dasar.top1Saw} · ρ stabilitas min ${fmt4(minStabil((s) => s.spearmanSawVsDasar))}`}
        />
        <StatCard
          label="Top-1 TOPSIS berubah"
          value={`${berubahTopsis} / ${sk.length}`}
          hint={`Dasar: ${data.dasar.top1Topsis} · ρ stabilitas min ${fmt4(minStabil((s) => s.spearmanTopsisVsDasar))}`}
        />
        <StatCard
          label="ρ SAW vs TOPSIS"
          value={<span className="font-mono">{fmt4(data.dasar.spearmanSawVsTopsis)}</span>}
          hint={rhoRange.length ? `Rentang skenario: ${fmt4(Math.min(...rhoRange))} – ${fmt4(Math.max(...rhoRange))}` : undefined}
        />
      </div>
      <div className={`${tbl.wrap} max-h-[640px] overflow-y-auto`}>
        <table className={tbl.table}>
          <thead className="sticky top-0 z-10">
            <tr>
              <th className={tbl.th}>Skenario</th>
              <th className={tbl.thNum}>w″ target</th>
              <th className={tbl.th}>Top-1 SAW</th>
              <th className={tbl.th}>Top-1 TOPSIS</th>
              <th className={tbl.thNum}>ρ SAW–TOPSIS</th>
              <th className={tbl.thNum}>Irisan Top-5</th>
              <th className={tbl.thNum}>ρ stabil SAW</th>
              <th className={tbl.thNum}>ρ stabil TOPSIS</th>
              <th className={tbl.th}>Top-5 SAW</th>
              <th className={tbl.th}>Top-5 TOPSIS</th>
            </tr>
          </thead>
          <tbody>
            {[data.dasar, ...sk].map((s) => {
              const j = s.kriteria ? data.kriteria.findIndex((k) => k.kode === s.kriteria) : -1;
              const isDasar = s.kriteria === null;
              return (
                <tr key={s.nama} className={isDasar ? "bg-slate-50 font-medium" : "hover:bg-slate-50"}>
                  <td className={tbl.td}>{isDasar ? "Bobot awal (dasar)" : `${s.kriteria} ${fmtDelta(s.delta)}`}</td>
                  <td className={tbl.tdNum}>{j >= 0 ? `${fmtPct(s.bobot[j], 2)}` : "—"}</td>
                  <td className={tbl.td}>
                    <Berubah kode={s.top1Saw} berubah={s.top1SawBerubah} />
                  </td>
                  <td className={tbl.td}>
                    <Berubah kode={s.top1Topsis} berubah={s.top1TopsisBerubah} />
                  </td>
                  <td className={tbl.tdNum}>{fmt4(s.spearmanSawVsTopsis)}</td>
                  <td className={tbl.tdNum}>{s.irisanTop5SawVsTopsis} / 5</td>
                  <td className={tbl.tdNum}>{fmt4(s.spearmanSawVsDasar)}</td>
                  <td className={tbl.tdNum}>{fmt4(s.spearmanTopsisVsDasar)}</td>
                  <td className={`${tbl.td} font-mono text-xs`}>{s.top5Saw.join(" ")}</td>
                  <td className={`${tbl.td} font-mono text-xs`}>{s.top5Topsis.join(" ")}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
