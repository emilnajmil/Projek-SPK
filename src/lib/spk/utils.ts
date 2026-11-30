import type { AlternatifSpk, JenisKriteria, Matrix, RankingResult, SpkInput, Vector } from "./types";

/** Toleransi total bobot = 1.0 (FR-03). */
export const BOBOT_TOLERANCE = 1e-6;
/**
 * Toleransi relatif untuk menganggap dua nilai V "kembar" (ties).
 * Dibutuhkan karena dua nilai yang secara matematis sama bisa berbeda ~1e-16 akibat urutan operasi floating point.
 */
export const TIE_EPSILON = 1e-12;

/** Error validasi input engine SPK (dipetakan ke HTTP 422 oleh API). */
export class SpkError extends Error {
  constructor(
    message: string,
    public details: string[] = [],
  ) {
    super(message);
    this.name = "SpkError";
  }
}

export interface ValidateOptions {
  /** Wajibkan Σw = 1.0 (default true). */
  wajibTotalBobotSatu?: boolean;
}

/**
 * Validasi input sebelum perhitungan (SDD §4.1 guard & NFR-05):
 * dimensi konsisten, x_ij finite > 0, bobot finite ≥ 0 dengan Σw = 1.0.
 * Melempar SpkError berisi seluruh masalah yang ditemukan — tidak pernah menghasilkan NaN/Infinity.
 */
export function validateInput(input: SpkInput, bobot: Vector, opts: ValidateOptions = {}): void {
  const { alternatif, kriteria, matriks } = input;
  const errors: string[] = [];
  const m = alternatif.length;
  const n = kriteria.length;

  if (m < 1) errors.push("Minimal 1 alternatif diperlukan.");
  if (n < 1) errors.push("Minimal 1 kriteria diperlukan.");
  if (matriks.length !== m) errors.push(`Jumlah baris matriks (${matriks.length}) ≠ jumlah alternatif (${m}).`);
  if (bobot.length !== n) errors.push(`Jumlah bobot (${bobot.length}) ≠ jumlah kriteria (${n}).`);

  kriteria.forEach((k, j) => {
    if (k.jenis !== "benefit" && k.jenis !== "cost") errors.push(`Kriteria ${k.kode}: jenis harus benefit/cost.`);
    const w = bobot[j];
    if (w !== undefined && (!Number.isFinite(w) || w < 0)) errors.push(`Kriteria ${k.kode}: bobot harus angka ≥ 0 (diterima ${w}).`);
  });

  matriks.forEach((row, i) => {
    const kode = alternatif[i]?.kode ?? `#${i + 1}`;
    if (row.length !== n) {
      errors.push(`Alternatif ${kode}: jumlah nilai (${row.length}) ≠ jumlah kriteria (${n}).`);
      return;
    }
    row.forEach((x, j) => {
      if (typeof x !== "number" || !Number.isFinite(x) || x <= 0) {
        errors.push(`Nilai ${kode} × ${kriteria[j]?.kode ?? j + 1} harus angka positif (> 0), diterima ${String(x)}.`);
      }
    });
  });

  if (opts.wajibTotalBobotSatu !== false && bobot.length === n && bobot.every(Number.isFinite)) {
    const total = sum(bobot);
    if (Math.abs(total - 1) > BOBOT_TOLERANCE) {
      errors.push(`Total bobot = ${total}, wajib 1.0 (toleransi ${BOBOT_TOLERANCE}). Lakukan normalisasi bobot.`);
    }
  }

  if (errors.length) {
    const lainnya = errors.length > 1 ? ` (+${errors.length - 1} masalah lain)` : "";
    throw new SpkError(`Input perhitungan SPK tidak valid: ${errors[0]}${lainnya}`, errors);
  }
}

export function sum(v: readonly number[]): number {
  // Penjumlahan Kahan-Babuška (Neumaier) untuk meminimalkan galat pembulatan.
  let s = 0;
  let c = 0;
  for (const x of v) {
    const t = s + x;
    c += Math.abs(s) >= Math.abs(x) ? s - t + x : x - t + s;
    s = t;
  }
  return s + c;
}

export function column(X: Matrix, j: number): number[] {
  return X.map((row) => row[j]);
}

export function jenisOf(input: SpkInput): JenisKriteria[] {
  return input.kriteria.map((k) => k.jenis);
}

export function bobotOf(input: SpkInput): Vector {
  return input.kriteria.map((k) => k.bobot);
}

/** Normalisasi bobot: w''_j = w'_j / Σw' (SDD §4.4). */
export function normalisasiBobot(bobot: Vector): Vector {
  const total = sum(bobot);
  if (!(total > 0) || !Number.isFinite(total)) throw new SpkError("Total bobot harus > 0 untuk dinormalisasi.");
  return bobot.map((w) => w / total);
}

function isTie(a: number, b: number): boolean {
  return Math.abs(a - b) <= TIE_EPSILON * Math.max(1, Math.abs(a), Math.abs(b));
}

/**
 * Peringkat descending (V terbesar = Rank 1) dengan penanganan ties:
 * - `rank`: peringkat kompetisi standar (nilai kembar mendapat peringkat terkecil kelompoknya: 1, 2, 2, 4).
 * - `rankFraksional`: rata-rata posisi kelompok kembar (1, 2.5, 2.5, 4), dipakai untuk Spearman ρ terkoreksi.
 * Urutan tampilan di dalam kelompok kembar mengikuti urutan input (stabil).
 */
export function rankDescending(V: Vector, alternatif: AlternatifSpk[]): RankingResult {
  const m = V.length;
  const order = V.map((_, i) => i).sort((a, b) => (isTie(V[a], V[b]) ? a - b : V[b] - V[a]));
  const rank = new Array<number>(m);
  const rankFraksional = new Array<number>(m);
  let adaTies = false;

  let start = 0;
  while (start < m) {
    let end = start;
    while (end + 1 < m && isTie(V[order[start]], V[order[end + 1]])) end++;
    if (end > start) adaTies = true;
    const avg = (start + 1 + end + 1) / 2;
    for (let p = start; p <= end; p++) {
      rank[order[p]] = start + 1;
      rankFraksional[order[p]] = avg;
    }
    start = end + 1;
  }

  const urutan = order.map((i) => ({
    index: i,
    kode: alternatif[i]?.kode ?? `#${i + 1}`,
    nama: alternatif[i]?.nama,
    nilai: V[i],
    rank: rank[i],
  }));
  return { rank, rankFraksional, adaTies, urutan };
}
