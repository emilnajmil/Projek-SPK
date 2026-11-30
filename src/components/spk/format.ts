/** Format angka gaya Indonesia (koma desimal, titik ribuan). */
const cache = new Map<string, Intl.NumberFormat>();
function nf(min: number, max: number): Intl.NumberFormat {
  const key = `${min}:${max}`;
  let f = cache.get(key);
  if (!f) {
    f = new Intl.NumberFormat("id-ID", { minimumFractionDigits: min, maximumFractionDigits: max });
    cache.set(key, f);
  }
  return f;
}

/** Nilai hasil perhitungan (r, y, D, V): 6 desimal tetap. */
export const fmt6 = (x: number | null | undefined) => (x === null || x === undefined || !Number.isFinite(x) ? "—" : nf(6, 6).format(x));
/** Nilai 4 desimal tetap (ρ, bobot). */
export const fmt4 = (x: number | null | undefined) => (x === null || x === undefined || !Number.isFinite(x) ? "—" : nf(4, 4).format(x));
/** Nilai mentah x_ij: tampil apa adanya (maks. 4 desimal) dengan pemisah ribuan. */
export const fmtRaw = (x: number) => nf(0, 4).format(x);
/** Persen dari pecahan 0–1. */
export const fmtPct = (x: number, digits = 1) => `${nf(0, digits).format(x * 100)}%`;
/** Persen dari angka 0–100. */
export const fmtPct100 = (x: number, digits = 0) => `${nf(0, digits).format(x)}%`;
/** Perubahan relatif δ: +10%, −20%. */
export const fmtDelta = (d: number) => `${d > 0 ? "+" : "−"}${nf(0, 1).format(Math.abs(d) * 100)}%`;
