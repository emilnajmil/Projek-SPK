import type { SpkInput, TopsisResult, Vector } from "./types";
import { bobotOf, column, jenisOf, rankDescending, sum, validateInput, type ValidateOptions } from "./utils";

/**
 * TOPSIS — Hwang & Yoon (1981), SDD §4.2.
 *  1. Normalisasi vektor: r_ij = x_ij / sqrt(Σ_i x_ij²)   (penyebut 0 → r = 0)
 *  2. Matriks terbobot: y_ij = w_j · r_ij
 *  3. A⁺_j = max_i y_ij (benefit) | min_i y_ij (cost);  A⁻_j = min_i y_ij (benefit) | max_i y_ij (cost)
 *  4. D⁺_i = sqrt(Σ_j (y_ij − A⁺_j)²),  D⁻_i = sqrt(Σ_j (y_ij − A⁻_j)²)
 *  5. V_i = D⁻_i / (D⁺_i + D⁻_i)   (penyebut 0 → V = 0)
 *  6. Peringkat descending berdasarkan V_i.
 *
 * @param bobot  Bobot override (simulasi). Default: bobot pada input.kriteria.
 */
export function hitungTOPSIS(input: SpkInput, bobot: Vector = bobotOf(input), opts?: ValidateOptions): TopsisResult {
  validateInput(input, bobot, opts);

  const X = input.matriks;
  const jenis = jenisOf(input);
  const n = jenis.length;

  const pembagi: Vector = [];
  for (let j = 0; j < n; j++) pembagi[j] = Math.sqrt(sum(column(X, j).map((x) => x * x)));

  const R = X.map((row) => row.map((x, j) => (pembagi[j] === 0 ? 0 : x / pembagi[j])));
  const Y = R.map((row) => row.map((r, j) => bobot[j] * r));

  const idealPositif: Vector = [];
  const idealNegatif: Vector = [];
  for (let j = 0; j < n; j++) {
    const col = column(Y, j);
    const hi = Math.max(...col);
    const lo = Math.min(...col);
    idealPositif[j] = jenis[j] === "benefit" ? hi : lo;
    idealNegatif[j] = jenis[j] === "benefit" ? lo : hi;
  }

  const dPlus = Y.map((row) => Math.sqrt(sum(row.map((y, j) => (y - idealPositif[j]) ** 2))));
  const dMinus = Y.map((row) => Math.sqrt(sum(row.map((y, j) => (y - idealNegatif[j]) ** 2))));
  const V = dPlus.map((dp, i) => {
    const denom = dp + dMinus[i];
    return denom === 0 ? 0 : dMinus[i] / denom;
  });

  return {
    metode: "TOPSIS",
    bobot: [...bobot],
    jenis,
    X,
    pembagi,
    R,
    Y,
    idealPositif,
    idealNegatif,
    dPlus,
    dMinus,
    V,
    ...rankDescending(V, input.alternatif),
  };
}
