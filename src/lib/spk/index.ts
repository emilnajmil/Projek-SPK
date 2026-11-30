import type { SpkHasil, SpkInput, Vector } from "./types";
import { bandingkan } from "./comparison";
import { hitungSAW } from "./saw";
import { hitungTOPSIS } from "./topsis";
import { bobotOf } from "./utils";

export * from "./types";
export { hitungSAW } from "./saw";
export { hitungTOPSIS } from "./topsis";
export { bandingkan, spearmanRho, interpretasiRho, topN } from "./comparison";
export { ujiSensitivitas, bobotSkenario, DEFAULT_DELTAS } from "./sensitivity";
export { SpkError, validateInput, normalisasiBobot, rankDescending, BOBOT_TOLERANCE, TIE_EPSILON } from "./utils";

/** Menjalankan SAW, TOPSIS, dan perbandingan sekaligus dengan bobot yang sama. */
export function hitungSPK(input: SpkInput, bobot: Vector = bobotOf(input), topN = 5): SpkHasil {
  const saw = hitungSAW(input, bobot);
  const topsis = hitungTOPSIS(input, bobot);
  return { bobot: [...bobot], saw, topsis, perbandingan: bandingkan(saw, topsis, input.alternatif, topN) };
}
