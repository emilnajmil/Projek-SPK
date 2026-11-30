import type { SawResult, SpkInput, Vector } from "./types";
import { bobotOf, column, jenisOf, rankDescending, SpkError, sum, validateInput, type ValidateOptions } from "./utils";

/**
 * Simple Additive Weighting (SDD §4.1).
 *  1. Normalisasi linear: benefit r_ij = x_ij / max_i(x_ij); cost r_ij = min_i(x_ij) / x_ij.
 *  2. V_i = Σ_j w_j · r_ij.
 *  3. Peringkat descending berdasarkan V_i (ties ditangani di rankDescending).
 *
 * @param bobot  Bobot override (simulasi). Default: bobot pada input.kriteria.
 */
export function hitungSAW(input: SpkInput, bobot: Vector = bobotOf(input), opts?: ValidateOptions): SawResult {
  validateInput(input, bobot, opts);

  const X = input.matriks;
  const jenis = jenisOf(input);
  const n = jenis.length;
  const max: Vector = [];
  const min: Vector = [];

  for (let j = 0; j < n; j++) {
    const col = column(X, j);
    max[j] = Math.max(...col);
    min[j] = Math.min(...col);
    // Guard (SDD §4.1): tidak boleh membagi dengan 0. validateInput sudah menjamin x > 0,
    // pengecekan ini menjaga engine tetap aman bila dipanggil dengan opsi validasi lain di masa depan.
    if (jenis[j] === "benefit" && !(max[j] > 0)) {
      throw new SpkError(`Kriteria ${input.kriteria[j].kode}: max(x) = 0 pada kriteria benefit, normalisasi SAW tidak terdefinisi.`);
    }
    if (jenis[j] === "cost" && col.some((x) => !(x > 0))) {
      throw new SpkError(`Kriteria ${input.kriteria[j].kode}: terdapat x = 0 pada kriteria cost, normalisasi SAW tidak terdefinisi.`);
    }
  }

  const R = X.map((row) => row.map((x, j) => (jenis[j] === "benefit" ? x / max[j] : min[j] / x)));
  const WR = R.map((row) => row.map((r, j) => bobot[j] * r));
  const V = WR.map((row) => sum(row));

  return { metode: "SAW", bobot: [...bobot], jenis, X, max, min, R, WR, V, ...rankDescending(V, input.alternatif) };
}
