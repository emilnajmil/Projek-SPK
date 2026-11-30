import type { AlternatifSpk, ComparisonResult, MetodeRho, RankingResult, Vector } from "./types";
import { sum } from "./utils";

/**
 * Korelasi rank Spearman ρ dari dua vektor peringkat (gunakan peringkat fraksional bila ada ties).
 *  - Tanpa ties: ρ = 1 − 6Σd² / (m(m² − 1))                       → "spearman-klasik"
 *  - Ada ties  : korelasi Pearson pada vektor peringkat fraksional → "pearson-rank-ties"
 *    (setara rumus Spearman terkoreksi ties, SDD §4.3)
 *  - m < 2 atau salah satu vektor konstan (semua kembar): ρ tidak terdefinisi → null
 */
export function spearmanRho(rankA: readonly number[], rankB: readonly number[]): { rho: number | null; metode: MetodeRho } {
  const m = rankA.length;
  if (m !== rankB.length) throw new Error("Panjang vektor peringkat berbeda.");
  if (m < 2) return { rho: null, metode: "tidak-terdefinisi" };

  const adaTies = new Set(rankA).size < m || new Set(rankB).size < m;
  if (!adaTies) {
    const sumD2 = sum(rankA.map((a, i) => (a - rankB[i]) ** 2));
    return { rho: 1 - (6 * sumD2) / (m * (m * m - 1)), metode: "spearman-klasik" };
  }

  const meanA = sum(rankA) / m;
  const meanB = sum(rankB) / m;
  const cov = sum(rankA.map((a, i) => (a - meanA) * (rankB[i] - meanB)));
  const varA = sum(rankA.map((a) => (a - meanA) ** 2));
  const varB = sum(rankB.map((b) => (b - meanB) ** 2));
  if (varA === 0 || varB === 0) return { rho: null, metode: "tidak-terdefinisi" };
  return { rho: cov / Math.sqrt(varA * varB), metode: "pearson-rank-ties" };
}

/** Interpretasi kekuatan korelasi berdasarkan |ρ| (skala Sugiyono). */
export function interpretasiRho(rho: number | null): string {
  if (rho === null) return "Tidak terdefinisi";
  const a = Math.abs(rho);
  const kekuatan =
    a >= 0.8 ? "Sangat kuat" : a >= 0.6 ? "Kuat" : a >= 0.4 ? "Sedang" : a >= 0.2 ? "Lemah" : "Sangat lemah";
  if (a === 0) return "Tidak ada korelasi";
  return `${kekuatan} (${rho > 0 ? "searah/positif" : "berlawanan/negatif"})`;
}

/** Kode Top-N dari ranking (urutan tampilan; bila ada ties di batas N, urutan input menjadi penentu). */
export function topN(ranking: RankingResult, n: number): string[] {
  return ranking.urutan.slice(0, n).map((r) => r.kode);
}

/**
 * Analisis perbandingan SAW vs TOPSIS (SDD §4.3):
 * d_i = Rank_SAW − Rank_TOPSIS, d_i², Σd², Spearman ρ, irisan Top-N, jumlah peringkat identik.
 */
export function bandingkan(
  saw: RankingResult & { V: Vector },
  topsis: RankingResult & { V: Vector },
  alternatif: AlternatifSpk[],
  n = 5,
): ComparisonResult {
  const m = alternatif.length;
  const baris = alternatif.map((a, i) => {
    const d = saw.rank[i] - topsis.rank[i];
    return {
      index: i,
      kode: a.kode,
      nama: a.nama,
      vSaw: saw.V[i],
      rankSaw: saw.rank[i],
      vTopsis: topsis.V[i],
      rankTopsis: topsis.rank[i],
      d,
      d2: d * d,
    };
  });

  const { rho, metode } = spearmanRho(saw.rankFraksional, topsis.rankFraksional);
  const N = Math.min(n, m);
  const topSaw = topN(saw, N);
  const topTopsis = topN(topsis, N);
  const irisan = topSaw.filter((k) => topTopsis.includes(k));
  const identik = baris.filter((b) => b.d === 0).map((b) => b.kode);

  return {
    baris,
    m,
    sumD2: sum(baris.map((b) => b.d2)),
    spearmanRho: rho,
    metodeRho: metode,
    interpretasi: interpretasiRho(rho),
    adaTies: saw.adaTies || topsis.adaTies,
    topN: N,
    topSaw,
    topTopsis,
    irisanTop: { jumlah: irisan.length, kode: irisan, persen: N ? (irisan.length / N) * 100 : 0 },
    rankIdentik: { jumlah: identik.length, kode: identik, persen: m ? (identik.length / m) * 100 : 0 },
  };
}
