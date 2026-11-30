/**
 * Validasi input master data (dipakai di server; aman diimpor di client untuk validasi dini).
 * Tidak ada dependensi eksternal: setiap fungsi mengembalikan data bersih atau melempar daftar error.
 */

export type JenisKriteria = "benefit" | "cost";

export interface KriteriaInput {
  kode: string;
  nama: string;
  bobot: number;
  jenis: JenisKriteria;
  satuan: string;
  urutan: number;
}

export interface AlternatifInput {
  kode: string;
  nama: string;
  kabupaten: string;
  kategori: string;
  sumberUrl: string | null;
}

export const KATEGORI_WISATA = ["Alam", "Sejarah", "Pantai", "Buatan"] as const;
export const KABUPATEN_KEDU = [
  "Kab. Magelang",
  "Kota Magelang",
  "Kab. Wonosobo",
  "Kab. Temanggung",
  "Kab. Purworejo",
  "Kab. Kebumen",
] as const;

/** Toleransi pengecekan total bobot = 1.0 (floating point). */
export const BOBOT_TOLERANCE = 1e-6;

export class InputError extends Error {
  constructor(public errors: string[]) {
    super(errors.join(" "));
  }
}

function asObject(input: unknown): Record<string, unknown> {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    throw new InputError(["Data harus berupa objek JSON."]);
  }
  return input as Record<string, unknown>;
}

function str(o: Record<string, unknown>, key: string, label: string, errors: string[], max = 191): string {
  const v = typeof o[key] === "string" ? (o[key] as string).trim() : "";
  if (!v) errors.push(`${label} wajib diisi.`);
  else if (v.length > max) errors.push(`${label} maksimal ${max} karakter.`);
  return v;
}

/** Nilai x_ij / bobot: wajib angka finite > 0. Menerima number atau string numerik (koma desimal diterima). */
export function parsePositiveNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) && value > 0 ? value : null;
  if (typeof value === "string") {
    const t = value.trim().replace(",", ".");
    if (t === "" || !/^[+]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(t)) return null;
    const n = Number(t);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  return null;
}

export function validateKriteria(input: unknown): KriteriaInput {
  const o = asObject(input);
  const errors: string[] = [];
  const kode = str(o, "kode", "Kode", errors, 10).toUpperCase();
  if (kode && !/^C\d+$/.test(kode)) errors.push("Kode kriteria harus berformat C1, C2, dst.");
  const nama = str(o, "nama", "Nama", errors, 100);
  const satuan = str(o, "satuan", "Satuan", errors, 50);

  const bobot = parsePositiveNumber(o.bobot);
  if (bobot === null || bobot > 1) errors.push("Bobot harus angka > 0 dan ≤ 1 (contoh: 0.25).");

  const jenis = o.jenis;
  if (jenis !== "benefit" && jenis !== "cost") errors.push("Jenis harus 'benefit' atau 'cost'.");

  const urutan = Number(o.urutan);
  if (!Number.isInteger(urutan) || urutan < 1) errors.push("Urutan harus bilangan bulat ≥ 1.");

  if (errors.length) throw new InputError(errors);
  return { kode, nama, bobot: bobot!, jenis: jenis as JenisKriteria, satuan, urutan };
}

export function validateAlternatif(input: unknown): AlternatifInput {
  const o = asObject(input);
  const errors: string[] = [];
  const kode = str(o, "kode", "Kode", errors, 10).toUpperCase();
  if (kode && !/^A\d+$/.test(kode)) errors.push("Kode alternatif harus berformat A1, A2, dst.");
  const nama = str(o, "nama", "Nama destinasi", errors, 150);
  const kabupaten = str(o, "kabupaten", "Kabupaten/Kota", errors, 100);
  const kategori = str(o, "kategori", "Kategori", errors, 50);

  let sumberUrl: string | null = null;
  if (typeof o.sumberUrl === "string" && o.sumberUrl.trim()) {
    sumberUrl = o.sumberUrl.trim();
    const urls = sumberUrl.split(/\s*;\s*/).filter(Boolean);
    for (const u of urls) {
      try {
        const parsed = new URL(u);
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error();
      } catch {
        errors.push(`URL sumber tidak valid: ${u.slice(0, 80)}`);
        break;
      }
    }
    if (sumberUrl.length > 5000) errors.push("URL sumber terlalu panjang.");
  }

  if (errors.length) throw new InputError(errors);
  return { kode, nama, kabupaten, kategori, sumberUrl };
}

export function totalBobot(bobot: number[]): number {
  return bobot.reduce((s, w) => s + w, 0);
}

export function isBobotValid(bobot: number[]): boolean {
  return bobot.length > 0 && Math.abs(totalBobot(bobot) - 1) <= BOBOT_TOLERANCE;
}

/** Normalisasi bobot: w''_j = w_j / Σw (SDD §4.4). */
export function normalisasiBobot(bobot: number[]): number[] {
  const total = totalBobot(bobot);
  if (!(total > 0)) throw new InputError(["Total bobot harus > 0 untuk dinormalisasi."]);
  return bobot.map((w) => w / total);
}
