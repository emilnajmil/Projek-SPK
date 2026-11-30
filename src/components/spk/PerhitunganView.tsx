"use client";

import { useState, type ReactNode } from "react";
import type { HitungResponse } from "@/lib/spk-api-types";
import { ExportButtons } from "./ExportButtons";
import { useSpkHitung } from "./useSpk";
import { fmt4, fmt6, fmtRaw } from "./format";
import { Card, JenisBadge, LoadState, PageHeader, tbl } from "./ui";

type Tab = "saw" | "topsis";

export function PerhitunganView() {
  const { data, error, loading } = useSpkHitung(null);
  const [tab, setTab] = useState<Tab>("saw");

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow="Transparansi perhitungan"
        title="Langkah Perhitungan SAW & TOPSIS"
        description="Seluruh matriks antara ditampilkan untuk verifikasi manual (6 angka desimal; perhitungan internal memakai presisi 64-bit). Bobot yang dipakai adalah bobot master di database."
        actions={<ExportButtons hasil={data} />}
      />
      <LoadState loading={loading && !data} error={data ? null : error} />

      {data && (
        <>
          <div role="tablist" aria-label="Metode" className="inline-flex rounded-lg border border-slate-200 bg-white p-1">
            {(["saw", "topsis"] as const).map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                aria-controls={`panel-${t}`}
                id={`tab-${t}`}
                onClick={() => setTab(t)}
                className={`rounded-md px-4 py-1.5 text-sm font-medium ${tab === t ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
              >
                {t === "saw" ? "SAW" : "TOPSIS"}
              </button>
            ))}
          </div>
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="space-y-6">
            <BobotTable data={data} />
            <MatrixTable data={data} step="1" title="Matriks Keputusan X" formula="x_ij = nilai mentah alternatif i pada kriteria j" values={data.saw.X} format={fmtRaw} />
            {tab === "saw" ? <SawSteps data={data} /> : <TopsisSteps data={data} />}
          </div>
        </>
      )}
    </main>
  );
}

function BobotTable({ data }: { data: HitungResponse }) {
  return (
    <Card title="Kriteria & Bobot (W)" description={`Σw = ${fmt4(data.bobot.reduce((s, w) => s + w, 0))}`}>
      <div className={tbl.wrap}>
        <table className={tbl.table}>
          <thead>
            <tr>
              <th className={tbl.th}>Kode</th>
              <th className={tbl.th}>Kriteria</th>
              <th className={tbl.th}>Jenis</th>
              <th className={tbl.thNum}>Bobot w</th>
            </tr>
          </thead>
          <tbody>
            {data.kriteria.map((k, j) => (
              <tr key={k.kode}>
                <td className={`${tbl.td} font-mono`}>{k.kode}</td>
                <td className={tbl.td}>{k.nama}</td>
                <td className={tbl.td}>
                  <JenisBadge jenis={k.jenis} />
                </td>
                <td className={tbl.tdNum}>{fmt4(data.bobot[j])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

interface ExtraCol {
  label: string;
  values: (number | string)[];
  format?: (x: number) => string;
  strong?: boolean;
}

/** Tabel matriks alternatif × kriteria + kolom tambahan opsional + baris ringkasan (footer). */
function MatrixTable({
  data,
  step,
  title,
  formula,
  values,
  format = fmt6,
  extra = [],
  footer = [],
  children,
}: {
  data: HitungResponse;
  step: string;
  title: string;
  formula: ReactNode;
  values?: number[][];
  format?: (x: number) => string;
  extra?: ExtraCol[];
  footer?: { label: string; values: number[]; format?: (x: number) => string }[];
  children?: ReactNode;
}) {
  return (
    <Card title={`Langkah ${step} · ${title}`} description={<span className="font-mono">{formula}</span>}>
      {children}
      <div className={`${tbl.wrap} max-h-[560px] overflow-y-auto`}>
        <table className={tbl.table}>
          <thead className="sticky top-0 z-10">
            <tr>
              <th className={`${tbl.th} sticky left-0 z-20`}>Alternatif</th>
              {values &&
                data.kriteria.map((k) => (
                  <th key={k.kode} className={tbl.thNum}>
                    <div className="font-mono">{k.kode}</div>
                    <div className="mt-0.5">
                      <JenisBadge jenis={k.jenis} />
                    </div>
                  </th>
                ))}
              {extra.map((c) => (
                <th key={c.label} className={tbl.thNum}>
                  {c.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.alternatif.map((a, i) => (
              <tr key={a.kode} className="hover:bg-slate-50">
                <th scope="row" className={`${tbl.td} sticky left-0 bg-white text-left font-normal`}>
                  <span className="font-mono text-xs text-slate-500">{a.kode}</span> <span className="text-slate-800">{a.nama}</span>
                </th>
                {values?.[i].map((x, j) => (
                  <td key={j} className={tbl.tdNum}>
                    {format(x)}
                  </td>
                ))}
                {extra.map((c) => {
                  const v = c.values[i];
                  return (
                    <td key={c.label} className={`${tbl.tdNum} ${c.strong ? "font-semibold text-slate-900" : ""}`}>
                      {typeof v === "number" ? (c.format ?? fmt6)(v) : v}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          {footer.length > 0 && (
            <tfoot>
              {footer.map((f) => (
                <tr key={f.label} className="bg-slate-50">
                  <th scope="row" className={`${tbl.td} sticky left-0 bg-slate-50 text-left font-semibold`}>
                    {f.label}
                  </th>
                  {f.values.map((x, j) => (
                    <td key={j} className={`${tbl.tdNum} font-semibold`}>
                      {(f.format ?? fmt6)(x)}
                    </td>
                  ))}
                  {extra.map((c) => (
                    <td key={c.label} className={tbl.td} />
                  ))}
                </tr>
              ))}
            </tfoot>
          )}
        </table>
      </div>
    </Card>
  );
}

const rankFmt = (x: number) => String(x);

function SawSteps({ data }: { data: HitungResponse }) {
  const s = data.saw;
  return (
    <>
      <MatrixTable
        data={data}
        step="2"
        title="Normalisasi R"
        formula="benefit: r_ij = x_ij / max_i(x_ij)   ·   cost: r_ij = min_i(x_ij) / x_ij"
        values={s.R}
        footer={[
          { label: "max_i(x_ij)", values: s.max, format: fmtRaw },
          { label: "min_i(x_ij)", values: s.min, format: fmtRaw },
        ]}
      />
      <MatrixTable
        data={data}
        step="3"
        title="Nilai Preferensi V & Peringkat"
        formula="V_i = Σ_j w_j · r_ij   (kolom C = w_j · r_ij)  ·  peringkat descending"
        values={s.WR}
        extra={[
          { label: "V_i", values: s.V, strong: true },
          { label: "Rank", values: s.rank, format: rankFmt, strong: true },
        ]}
      />
      <RankingCard title="Hasil Peringkat SAW" items={s.urutan} />
    </>
  );
}

function TopsisSteps({ data }: { data: HitungResponse }) {
  const t = data.topsis;
  return (
    <>
      <MatrixTable
        data={data}
        step="2"
        title="Normalisasi Vektor R"
        formula="r_ij = x_ij / √(Σ_i x_ij²)"
        values={t.R}
        footer={[{ label: "√(Σ x²)", values: t.pembagi }]}
      />
      <MatrixTable
        data={data}
        step="3"
        title="Matriks Terbobot Y & Solusi Ideal"
        formula="y_ij = w_j · r_ij  ·  A⁺: benefit max, cost min  ·  A⁻: benefit min, cost max"
        values={t.Y}
        footer={[
          { label: "A⁺ (ideal positif)", values: t.idealPositif },
          { label: "A⁻ (ideal negatif)", values: t.idealNegatif },
        ]}
      />
      <MatrixTable
        data={data}
        step="4"
        title="Jarak, Nilai Preferensi V & Peringkat"
        formula="D⁺_i = √Σ(y_ij − A⁺_j)²  ·  D⁻_i = √Σ(y_ij − A⁻_j)²  ·  V_i = D⁻_i / (D⁺_i + D⁻_i)"
        extra={[
          { label: "D⁺", values: t.dPlus },
          { label: "D⁻", values: t.dMinus },
          { label: "V_i", values: t.V, strong: true },
          { label: "Rank", values: t.rank, format: rankFmt, strong: true },
        ]}
      />
      <RankingCard title="Hasil Peringkat TOPSIS" items={t.urutan} />
    </>
  );
}

function RankingCard({ title, items }: { title: string; items: HitungResponse["saw"]["urutan"] }) {
  return (
    <Card title={title} description="Diurutkan dari nilai V terbesar. Nilai kembar mendapat peringkat yang sama.">
      <ol className="grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2 lg:grid-cols-3">
        {items.map((u) => (
          <li key={u.kode} className="flex items-baseline justify-between gap-2 border-b border-slate-100 py-1">
            <span className="min-w-0 truncate">
              <span className="inline-block w-6 font-semibold tabular-nums">{u.rank}.</span>
              <span className="font-mono text-xs text-slate-500">{u.kode}</span> {u.nama}
            </span>
            <span className="font-mono tabular-nums text-slate-700">{fmt6(u.nilai)}</span>
          </li>
        ))}
      </ol>
    </Card>
  );
}
