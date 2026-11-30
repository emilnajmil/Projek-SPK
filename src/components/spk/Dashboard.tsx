"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Calculator, RotateCcw, SlidersHorizontal, Trophy } from "lucide-react";
import type { HitungResponse } from "@/lib/spk-api-types";
import type { RankingItem } from "@/lib/spk/types";
import { Alert } from "@/components/Alert";
import { btnSecondary, inputCls } from "@/components/admin/ui";
import { useSpkHitung } from "./useSpk";
import { fmt4, fmt6, fmtPct } from "./format";
import { SERIES } from "./VBarChart";
import { Card, JenisBadge, LoadState, PageHeader, StatCard, tbl } from "./ui";

type Sliders = Record<string, number>;

export function Dashboard() {
  // null = bobot master; objek = bobot simulasi (nilai relatif 0–100, dinormalisasi server)
  const [sliders, setSliders] = useState<Sliders | null>(null);
  const totalSlider = sliders ? Object.values(sliders).reduce((s, v) => s + v, 0) : 1;
  const bobotDikirim = sliders && totalSlider > 0 ? sliders : null;
  const { data, error, loading } = useSpkHitung(bobotDikirim, 300);

  const [kab, setKab] = useState("");
  const [kat, setKat] = useState("");

  const master = useMemo(
    () => (data ? Object.fromEntries(data.kriteria.map((k) => [k.kode, Math.round(k.bobotMaster * 100)])) : {}),
    [data],
  );
  const nilaiSlider = sliders ?? master;
  const totalTampil = Object.values(nilaiSlider).reduce((s, v) => s + v, 0);

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <PageHeader
        eyebrow="Eks-Karesidenan Kedu · SAW vs TOPSIS"
        title="Rekomendasi Destinasi Wisata"
        description="Peringkat 30 destinasi unggulan di Kab. Magelang, Kota Magelang, Wonosobo, Temanggung, Purworejo, dan Kebumen berdasarkan harga tiket, rating, popularitas, fasilitas, dan jarak dari Alun-Alun Kota Magelang."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link href="/perhitungan" className={btnSecondary}>
              <Calculator className="size-4" aria-hidden /> Langkah Perhitungan
            </Link>
            <Link href="/perbandingan" className={btnSecondary}>
              Perbandingan & Sensitivitas <ArrowRight className="size-4" aria-hidden />
            </Link>
          </div>
        }
      />

      {!data && <LoadState loading={loading} error={error} />}
      {data && error && <Alert tone="error" title={error.message} details={error.details} />}

      {data && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Panel simulasi bobot */}
          <aside className="space-y-4 lg:sticky lg:top-4 lg:self-start">
            <Card
              title="Simulasi Bobot"
              description="Geser untuk mengubah prioritas. Bobot dinormalisasi otomatis (total 100%) dan tidak mengubah data master."
            >
              <div className="space-y-4">
                {data.kriteria.map((k) => {
                  const v = nilaiSlider[k.kode] ?? 0;
                  const persen = totalTampil > 0 ? v / totalTampil : 0;
                  return (
                    <label key={k.kode} className="block">
                      <div className="flex items-center justify-between gap-2 text-sm">
                        <span className="flex min-w-0 items-center gap-1.5">
                          <span className="font-mono text-xs text-slate-500">{k.kode}</span>
                          <span className="truncate font-medium text-slate-800">{k.nama}</span>
                          <JenisBadge jenis={k.jenis} />
                        </span>
                        <span className="font-mono text-sm tabular-nums text-slate-900">{fmtPct(persen)}</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={v}
                        onChange={(e) => setSliders({ ...nilaiSlider, [k.kode]: Number(e.target.value) })}
                        className="mt-1 w-full accent-emerald-600"
                        aria-valuetext={`${k.nama}: ${fmtPct(persen)}`}
                      />
                    </label>
                  );
                })}
                {totalTampil === 0 && <Alert tone="warning" title="Minimal satu kriteria harus memiliki bobot > 0." />}
                <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <span className={`text-xs font-medium ${data.bobotKustom ? "text-amber-700" : "text-emerald-700"}`}>
                    <SlidersHorizontal className="mr-1 inline size-3.5" aria-hidden />
                    {data.bobotKustom ? "Mode simulasi (tidak disimpan)" : "Bobot master"}
                  </span>
                  <button className={btnSecondary} onClick={() => setSliders(null)} disabled={!sliders}>
                    <RotateCcw className="size-4" aria-hidden /> Reset
                  </button>
                </div>
              </div>
            </Card>

            <Card title="Filter Destinasi">
              <div className="space-y-3">
                <label className="block text-sm">
                  <span className="font-medium text-slate-700">Kabupaten/Kota</span>
                  <select className={`${inputCls} mt-1`} value={kab} onChange={(e) => setKab(e.target.value)}>
                    <option value="">Semua Kabupaten/Kota</option>
                    {unique(data.alternatif.map((a) => a.kabupaten ?? "")).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <label className="block text-sm">
                  <span className="font-medium text-slate-700">Kategori</span>
                  <select className={`${inputCls} mt-1`} value={kat} onChange={(e) => setKat(e.target.value)}>
                    <option value="">Semua Kategori</option>
                    {unique(data.alternatif.map((a) => a.kategori ?? "")).map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
                <p className="text-xs text-slate-500">Filter hanya menyaring tampilan; peringkat tetap dihitung dari seluruh destinasi.</p>
              </div>
            </Card>
          </aside>

          <Hasil data={data} kab={kab} kat={kat} />
        </div>
      )}
    </main>
  );
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.filter(Boolean))).sort((a, b) => a.localeCompare(b, "id"));
}

function Hasil({ data, kab, kat }: { data: HitungResponse; kab: string; kat: string }) {
  const lolos = (i: number) => (!kab || data.alternatif[i].kabupaten === kab) && (!kat || data.alternatif[i].kategori === kat);
  const topSaw = data.saw.urutan.filter((u) => lolos(u.index)).slice(0, 5);
  const topTopsis = data.topsis.urutan.filter((u) => lolos(u.index)).slice(0, 5);
  const jumlah = data.alternatif.filter((_, i) => lolos(i)).length;
  const p = data.perbandingan;
  const filterAktif = Boolean(kab || kat);

  return (
    <div className="min-w-0 space-y-6">
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Destinasi ditampilkan" value={`${jumlah} / ${data.alternatif.length}`} hint={filterAktif ? [kab, kat].filter(Boolean).join(" · ") : "Semua wilayah"} />
        <StatCard label="Top-1 SAW" value={data.saw.urutan[0].kode} hint={data.saw.urutan[0].nama} />
        <StatCard label="Top-1 TOPSIS" value={data.topsis.urutan[0].kode} hint={data.topsis.urutan[0].nama} />
        <StatCard label="Spearman ρ" value={fmt4(p.spearmanRho)} hint={`${p.interpretasi} · irisan Top-5: ${p.irisanTop.jumlah}/5`} />
      </div>

      {jumlah === 0 ? (
        <Alert tone="warning" title="Tidak ada destinasi yang cocok dengan filter." />
      ) : (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
          <TopList metode="SAW" color={SERIES.saw} items={topSaw} data={data} />
          <TopList metode="TOPSIS" color={SERIES.topsis} items={topTopsis} data={data} />
        </div>
      )}

      <Card title="Peringkat Lengkap" description={`Diurutkan berdasarkan peringkat SAW. Kolom Rank menunjukkan posisi di antara seluruh ${data.alternatif.length} destinasi.`}>
        <div className={tbl.wrap}>
          <table className={tbl.table}>
            <thead>
              <tr>
                <th className={tbl.thNum}>Rank SAW</th>
                <th className={tbl.th}>Destinasi</th>
                <th className={tbl.th}>Kabupaten/Kota</th>
                <th className={tbl.th}>Kategori</th>
                <th className={tbl.thNum}>V SAW</th>
                <th className={tbl.thNum}>V TOPSIS</th>
                <th className={tbl.thNum}>Rank TOPSIS</th>
              </tr>
            </thead>
            <tbody>
              {data.saw.urutan
                .filter((u) => lolos(u.index))
                .map((u) => {
                  const a = data.alternatif[u.index];
                  return (
                    <tr key={u.kode} className="hover:bg-slate-50">
                      <td className={`${tbl.tdNum} font-semibold`}>{u.rank}</td>
                      <td className={tbl.td}>
                        <span className="font-mono text-xs text-slate-500">{u.kode}</span> {a.nama}
                      </td>
                      <td className={`${tbl.td} text-slate-600`}>{a.kabupaten}</td>
                      <td className={`${tbl.td} text-slate-600`}>{a.kategori}</td>
                      <td className={tbl.tdNum}>{fmt6(u.nilai)}</td>
                      <td className={tbl.tdNum}>{fmt6(data.topsis.V[u.index])}</td>
                      <td className={`${tbl.tdNum} font-semibold`}>{data.topsis.rank[u.index]}</td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </Card>
      <p className="text-xs text-slate-500">
        Data: harga tiket (Perda/pengelola), rating & ulasan Google Maps, skor fasilitas 1–5, jarak berkendara dari Alun-Alun Kota Magelang. Rating dan
        ulasan Google Maps merupakan konten buatan pengguna sehingga dapat bias.
      </p>
    </div>
  );
}

/** Dua kriteria dengan kontribusi w·r terbesar pada SAW (penjelasan singkat mengapa terpilih). */
function alasanSaw(data: HitungResponse, index: number): string {
  const kontribusi = data.saw.WR[index]
    .map((v, j) => ({ v, nama: data.kriteria[j].nama ?? data.kriteria[j].kode }))
    .sort((a, b) => b.v - a.v)
    .slice(0, 2);
  return `Kontribusi terbesar: ${kontribusi.map((k) => `${k.nama} (${fmt4(k.v)})`).join(", ")}`;
}

function alasanTopsis(data: HitungResponse, index: number): string {
  return `Jarak ke solusi ideal D⁺ = ${fmt4(data.topsis.dPlus[index])}, ke solusi terburuk D⁻ = ${fmt4(data.topsis.dMinus[index])}`;
}

function TopList({ metode, color, items, data }: { metode: "SAW" | "TOPSIS"; color: string; items: RankingItem[]; data: HitungResponse }) {
  return (
    <Card
      title={`Top-5 ${metode}`}
      description={metode === "SAW" ? "Simple Additive Weighting — penjumlahan terbobot nilai ternormalisasi." : "TOPSIS — kedekatan relatif terhadap solusi ideal."}
      actions={<span className="mt-1 h-1.5 w-10 rounded-full" style={{ background: color }} aria-hidden />}
    >
      <ol className="space-y-2">
        {items.map((u) => {
          const a = data.alternatif[u.index];
          return (
            <li key={u.kode} className="flex gap-3 rounded-lg border border-slate-100 p-3">
              <span
                className={`flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${u.rank === 1 ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-700"}`}
                aria-label={`Peringkat ${u.rank}`}
              >
                {u.rank === 1 ? <Trophy className="size-4" aria-hidden /> : u.rank}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-medium text-slate-900">
                    {a.nama} <span className="font-mono text-xs font-normal text-slate-400">{u.kode}</span>
                  </p>
                  <p className="shrink-0 font-mono text-sm tabular-nums text-slate-900">V = {fmt4(u.nilai)}</p>
                </div>
                <p className="text-xs text-slate-500">
                  {a.kabupaten} · {a.kategori}
                  {u.rank !== 1 && ` · peringkat ${u.rank}`}
                </p>
                <p className="mt-1 text-xs text-slate-600">{metode === "SAW" ? alasanSaw(data, u.index) : alasanTopsis(data, u.index)}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
