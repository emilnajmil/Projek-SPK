/**
 * Tipe data engine SPK (SAW, TOPSIS, Perbandingan, Sensitivitas).
 * Konvensi indeks: i = alternatif (baris, 0..m-1), j = kriteria (kolom, 0..n-1).
 * Seluruh angka memakai `number` (IEEE-754 64-bit), sesuai SDD §4.
 */

export type JenisKriteria = "benefit" | "cost";

/** Matriks m×n (baris = alternatif, kolom = kriteria). */
export type Matrix = number[][];
/** Vektor panjang n (per kriteria) atau m (per alternatif). */
export type Vector = number[];

export interface KriteriaSpk {
  kode: string;
  nama?: string;
  jenis: JenisKriteria;
  /** Bobot w_j. Total seluruh bobot wajib 1.0 (toleransi BOBOT_TOLERANCE). */
  bobot: number;
}

export interface AlternatifSpk {
  kode: string;
  nama?: string;
  kabupaten?: string;
  kategori?: string;
}

/** Input lengkap satu perhitungan. `matriks[i][j]` = x_ij (wajib finite > 0). */
export interface SpkInput {
  alternatif: AlternatifSpk[];
  kriteria: KriteriaSpk[];
  matriks: Matrix;
}

/** Satu baris tabel peringkat (sudah terurut descending berdasarkan nilai V). */
export interface RankingItem {
  /** Indeks alternatif pada input (0-based). */
  index: number;
  kode: string;
  nama?: string;
  /** Nilai preferensi V_i. */
  nilai: number;
  /** Peringkat kompetisi standar (1, 2, 2, 4) — nilai kembar mendapat peringkat yang sama. */
  rank: number;
}

/** Hasil peringkat untuk vektor V. */
export interface RankingResult {
  /** rank[i] — peringkat kompetisi standar alternatif i (1 = terbaik). */
  rank: number[];
  /** rankFraksional[i] — peringkat rata-rata untuk nilai kembar (1, 2.5, 2.5, 4); dipakai Spearman ρ. */
  rankFraksional: number[];
  /** true bila ada ≥ 2 alternatif dengan nilai V kembar. */
  adaTies: boolean;
  /** Daftar alternatif terurut dari V terbesar (Rank 1). */
  urutan: RankingItem[];
}

export interface SawResult extends RankingResult {
  metode: "SAW";
  bobot: Vector;
  jenis: JenisKriteria[];
  /** Matriks keputusan X. */
  X: Matrix;
  /** Pembagi normalisasi per kriteria: max_i(x_ij) untuk benefit, min_i(x_ij) untuk cost (pembilang). */
  max: Vector;
  min: Vector;
  /** Matriks normalisasi R: benefit r = x/max, cost r = min/x. */
  R: Matrix;
  /** Matriks terbobot w_j·r_ij (komponen penjumlah V, untuk transparansi). */
  WR: Matrix;
  /** Nilai preferensi V_i = Σ_j w_j·r_ij. */
  V: Vector;
}

export interface TopsisResult extends RankingResult {
  metode: "TOPSIS";
  bobot: Vector;
  jenis: JenisKriteria[];
  /** Matriks keputusan X. */
  X: Matrix;
  /** Pembagi normalisasi vektor per kriteria: sqrt(Σ_i x_ij²). */
  pembagi: Vector;
  /** Matriks normalisasi vektor R: r = x / sqrt(Σx²). */
  R: Matrix;
  /** Matriks normalisasi terbobot Y: y = w·r. */
  Y: Matrix;
  /** Solusi ideal positif A⁺ (benefit: max y, cost: min y). */
  idealPositif: Vector;
  /** Solusi ideal negatif A⁻ (benefit: min y, cost: max y). */
  idealNegatif: Vector;
  /** Jarak ke solusi ideal positif D⁺_i. */
  dPlus: Vector;
  /** Jarak ke solusi ideal negatif D⁻_i. */
  dMinus: Vector;
  /** Kedekatan relatif V_i = D⁻ / (D⁺ + D⁻); 0 bila penyebut 0. */
  V: Vector;
}

export type MetodeRho = "spearman-klasik" | "pearson-rank-ties" | "tidak-terdefinisi";

export interface ComparisonRow {
  index: number;
  kode: string;
  nama?: string;
  vSaw: number;
  rankSaw: number;
  vTopsis: number;
  rankTopsis: number;
  /** d_i = Rank_SAW − Rank_TOPSIS. */
  d: number;
  d2: number;
}

export interface ComparisonResult {
  baris: ComparisonRow[];
  m: number;
  sumD2: number;
  /** Korelasi rank Spearman ρ; null bila tidak terdefinisi (m < 2 atau seluruh peringkat kembar). */
  spearmanRho: number | null;
  metodeRho: MetodeRho;
  interpretasi: string;
  adaTies: boolean;
  topN: number;
  topSaw: string[];
  topTopsis: string[];
  irisanTop: { jumlah: number; kode: string[]; persen: number };
  rankIdentik: { jumlah: number; kode: string[]; persen: number };
}

export interface SpkHasil {
  bobot: Vector;
  saw: SawResult;
  topsis: TopsisResult;
  perbandingan: ComparisonResult;
}

/** Ringkasan satu skenario uji sensitivitas. */
export interface SensitivityScenario {
  nama: string;
  /** Kode kriteria yang bobotnya diubah (null untuk skenario dasar). */
  kriteria: string | null;
  /** Perubahan relatif δ (mis. 0.1 = +10%); 0 untuk skenario dasar. */
  delta: number;
  /** w'_j setelah perubahan, sebelum normalisasi ulang. */
  bobotSebelumNormalisasi: Vector;
  /** w''_j = w'_j / Σw' (total = 1.0). */
  bobot: Vector;
  top1Saw: string;
  top1Topsis: string;
  top5Saw: string[];
  top5Topsis: string[];
  /** ρ antara peringkat SAW dan TOPSIS pada skenario ini. */
  spearmanSawVsTopsis: number | null;
  irisanTop5SawVsTopsis: number;
  /** Stabilitas terhadap skenario dasar. */
  top1SawBerubah: boolean;
  top1TopsisBerubah: boolean;
  /** Jumlah anggota Top-5 yang sama dengan Top-5 skenario dasar. */
  irisanTop5SawVsDasar: number;
  irisanTop5TopsisVsDasar: number;
  /** ρ peringkat skenario vs peringkat dasar (per metode). */
  spearmanSawVsDasar: number | null;
  spearmanTopsisVsDasar: number | null;
  /** Peringkat lengkap per alternatif (indeks sesuai input). */
  rankSaw: number[];
  rankTopsis: number[];
}

export interface SensitivityResult {
  deltas: number[];
  dasar: SensitivityScenario;
  skenario: SensitivityScenario[];
}
