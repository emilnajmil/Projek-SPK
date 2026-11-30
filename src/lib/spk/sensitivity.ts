import type { SensitivityResult, SensitivityScenario, SpkInput, Vector } from "./types";
import { bandingkan, spearmanRho, topN } from "./comparison";
import { hitungSAW } from "./saw";
import { hitungTOPSIS } from "./topsis";
import { bobotOf, normalisasiBobot, SpkError, validateInput } from "./utils";

/** Perubahan bobot relatif default: −20%, −10%, +10%, +20% (CONTEXT.md §5.3). */
export const DEFAULT_DELTAS = [-0.2, -0.1, 0.1, 0.2] as const;

/**
 * Bobot skenario sensitivitas untuk kriteria target k dengan perubahan RELATIF δ:
 *   w'_k = w_k · (1 + δ),  w'_j = w_j (j ≠ k),  lalu w''_j = w'_j / Σw'  → Σw'' = 1.0
 */
export function bobotSkenario(bobot: Vector, k: number, delta: number): { sebelum: Vector; sesudah: Vector } {
  if (!(delta > -1) || !Number.isFinite(delta)) throw new SpkError(`Perubahan relatif δ harus > −100% (diterima ${delta}).`);
  if (k < 0 || k >= bobot.length) throw new SpkError(`Indeks kriteria ${k} di luar jangkauan.`);
  const sebelum = bobot.map((w, j) => (j === k ? w * (1 + delta) : w));
  return { sebelum, sesudah: normalisasiBobot(sebelum) };
}

function formatDelta(delta: number): string {
  const p = Math.round(delta * 1000) / 10;
  return `${p > 0 ? "+" : ""}${p}%`;
}

/**
 * Uji sensitivitas: untuk setiap kriteria dan setiap δ, hitung ulang SAW & TOPSIS dengan bobot ternormalisasi ulang,
 * lalu catat Top-1, Top-5, Spearman ρ (SAW vs TOPSIS) serta stabilitas terhadap skenario dasar.
 * Bobot master tidak diubah (FR-10) — fungsi ini murni.
 */
export function ujiSensitivitas(
  input: SpkInput,
  bobotDasar: Vector = bobotOf(input),
  deltas: readonly number[] = DEFAULT_DELTAS,
): SensitivityResult {
  validateInput(input, bobotDasar);
  if (deltas.length === 0) throw new SpkError("Minimal satu nilai perubahan δ diperlukan.");

  const sawDasar = hitungSAW(input, bobotDasar);
  const topsisDasar = hitungTOPSIS(input, bobotDasar);
  const top5SawDasar = topN(sawDasar, 5);
  const top5TopsisDasar = topN(topsisDasar, 5);

  const buat = (nama: string, kriteria: string | null, delta: number, sebelum: Vector, bobot: Vector): SensitivityScenario => {
    const saw = hitungSAW(input, bobot);
    const topsis = hitungTOPSIS(input, bobot);
    const cmp = bandingkan(saw, topsis, input.alternatif, 5);
    return {
      nama,
      kriteria,
      delta,
      bobotSebelumNormalisasi: sebelum,
      bobot,
      top1Saw: saw.urutan[0].kode,
      top1Topsis: topsis.urutan[0].kode,
      top5Saw: cmp.topSaw,
      top5Topsis: cmp.topTopsis,
      spearmanSawVsTopsis: cmp.spearmanRho,
      irisanTop5SawVsTopsis: cmp.irisanTop.jumlah,
      top1SawBerubah: saw.urutan[0].kode !== sawDasar.urutan[0].kode,
      top1TopsisBerubah: topsis.urutan[0].kode !== topsisDasar.urutan[0].kode,
      irisanTop5SawVsDasar: cmp.topSaw.filter((k) => top5SawDasar.includes(k)).length,
      irisanTop5TopsisVsDasar: cmp.topTopsis.filter((k) => top5TopsisDasar.includes(k)).length,
      spearmanSawVsDasar: spearmanRho(saw.rankFraksional, sawDasar.rankFraksional).rho,
      spearmanTopsisVsDasar: spearmanRho(topsis.rankFraksional, topsisDasar.rankFraksional).rho,
      rankSaw: saw.rank,
      rankTopsis: topsis.rank,
    };
  };

  const dasar = buat("Bobot Awal", null, 0, [...bobotDasar], [...bobotDasar]);
  const skenario: SensitivityScenario[] = [];
  input.kriteria.forEach((k, idx) => {
    for (const delta of deltas) {
      const { sebelum, sesudah } = bobotSkenario(bobotDasar, idx, delta);
      skenario.push(buat(`Sensitivitas ${k.kode} ${formatDelta(delta)}`, k.kode, delta, sebelum, sesudah));
    }
  });

  return { deltas: [...deltas], dasar, skenario };
}
