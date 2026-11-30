import "server-only";
import { prisma } from "@/lib/prisma";
import { sortByKode } from "@/lib/sort";
import { normalisasiBobot, SpkError, type SpkInput, type Vector } from "@/lib/spk";

/**
 * Membangun input engine SPK dari database: kriteria (urut), alternatif (urut kode), dan matriks X.
 * Melempar SpkError bila ada sel matriks yang belum terisi.
 */
export async function loadSpkInput(): Promise<SpkInput> {
  const [kriteria, alternatifRaw, nilai] = await Promise.all([
    prisma.kriteria.findMany({ orderBy: [{ urutan: "asc" }, { kode: "asc" }] }),
    prisma.alternatif.findMany(),
    prisma.nilaiMatriks.findMany({ select: { alternatifId: true, kriteriaId: true, nilai: true } }),
  ]);
  const alternatif = sortByKode(alternatifRaw);
  if (kriteria.length === 0) throw new SpkError("Belum ada kriteria di database.");
  if (alternatif.length === 0) throw new SpkError("Belum ada alternatif di database.");

  const map = new Map(nilai.map((v) => [`${v.alternatifId}:${v.kriteriaId}`, v.nilai]));
  const kosong: string[] = [];
  const matriks = alternatif.map((a) =>
    kriteria.map((k) => {
      const v = map.get(`${a.id}:${k.id}`);
      if (v === undefined) kosong.push(`${a.kode} × ${k.kode}`);
      return v ?? Number.NaN;
    }),
  );
  if (kosong.length) {
    throw new SpkError(`Matriks belum lengkap: ${kosong.length} sel kosong. Lengkapi di halaman Matriks Penilaian.`, kosong.slice(0, 100));
  }

  return {
    alternatif: alternatif.map((a) => ({ kode: a.kode, nama: a.nama, kabupaten: a.kabupaten, kategori: a.kategori })),
    kriteria: kriteria.map((k) => ({ kode: k.kode, nama: k.nama, jenis: k.jenis, bobot: k.bobot })),
    matriks,
  };
}

/**
 * Bobot kustom untuk simulasi (tidak disimpan ke database, FR-10).
 * `bobot`: objek { kodeKriteria: nilai } yang wajib memuat seluruh kriteria. Bila `normalisasi` true,
 * bobot dinormalisasi agar Σw = 1; bila false, validasi engine mewajibkan Σw = 1 (toleransi 1e-6).
 */
export function resolveBobot(input: SpkInput, bobot: unknown, normalisasi: unknown): Vector {
  const master = input.kriteria.map((k) => k.bobot);
  if (bobot === undefined || bobot === null) return normalisasi === true ? normalisasiBobot(master) : master;

  if (typeof bobot !== "object" || Array.isArray(bobot)) {
    throw new SpkError("`bobot` harus berupa objek { kodeKriteria: nilai }, mis. { \"C1\": 0.3, ... }.");
  }
  const src = bobot as Record<string, unknown>;
  const errors: string[] = [];
  const kodeValid = new Set(input.kriteria.map((k) => k.kode.toUpperCase()));
  const upper = new Map(Object.entries(src).map(([k, v]) => [k.toUpperCase(), v]));
  for (const k of upper.keys()) if (!kodeValid.has(k)) errors.push(`Kriteria ${k} tidak dikenal.`);

  const w = input.kriteria.map((k) => {
    const raw = upper.get(k.kode.toUpperCase());
    if (raw === undefined) {
      errors.push(`Bobot ${k.kode} belum diisi.`);
      return Number.NaN;
    }
    const n = typeof raw === "number" ? raw : Number(raw);
    if (!Number.isFinite(n) || n < 0) errors.push(`Bobot ${k.kode} harus angka ≥ 0 (diterima ${String(raw)}).`);
    return n;
  });
  if (errors.length) throw new SpkError("Bobot simulasi tidak valid.", errors);
  return normalisasi === true ? normalisasiBobot(w) : w;
}
