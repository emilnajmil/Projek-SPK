/**
 * Pemetaan baris hasil parsing CSV/Excel (array objek header → nilai) menjadi payload impor matriks.
 * Header yang dikenali (tidak peka huruf besar/kecil):
 *  - kode | kode_alternatif                      → kode alternatif (wajib)
 *  - nama | nama_destinasi, kabupaten, kategori  → metadata alternatif (opsional)
 *  - sumber_url | sumberUrl | sumber             → URL sumber (opsional)
 *  - <KODE_KRITERIA> atau <KODE_KRITERIA>_…      → nilai x_ij, mis. "C1" atau "C1_harga_tiket"
 * Kolom lain (mis. tanggal_ambil, catatan) diabaikan.
 */

export interface ImportRowPayload {
  kode: string;
  nama?: string;
  kabupaten?: string;
  kategori?: string;
  sumberUrl?: string;
  nilai: Record<string, string | number>;
}

export interface ImportMapping {
  kode: string | null;
  meta: Partial<Record<"nama" | "kabupaten" | "kategori" | "sumberUrl", string>>;
  kriteria: Record<string, string>; // kode kriteria → nama header
  diabaikan: string[];
}

const META_ALIASES: Record<keyof ImportMapping["meta"], string[]> = {
  nama: ["nama", "nama_destinasi", "nama destinasi", "destinasi"],
  kabupaten: ["kabupaten", "kabupaten/kota", "kabupaten_kota", "kab/kota"],
  kategori: ["kategori", "kategori_wisata"],
  sumberUrl: ["sumber_url", "sumberurl", "sumber", "url"],
};

export function buildMapping(headers: string[], kodeKriteria: string[]): ImportMapping {
  const mapping: ImportMapping = { kode: null, meta: {}, kriteria: {}, diabaikan: [] };
  const kriteriaUpper = kodeKriteria.map((k) => k.toUpperCase());

  for (const h of headers) {
    const norm = h.trim().toLowerCase();
    if (!mapping.kode && (norm === "kode" || norm === "kode_alternatif" || norm === "kode alternatif")) {
      mapping.kode = h;
      continue;
    }
    const metaKey = (Object.keys(META_ALIASES) as (keyof ImportMapping["meta"])[]).find(
      (k) => !mapping.meta[k] && META_ALIASES[k].includes(norm),
    );
    if (metaKey) {
      mapping.meta[metaKey] = h;
      continue;
    }
    const upper = h.trim().toUpperCase();
    const kKode = kriteriaUpper.find((k) => upper === k || upper.startsWith(`${k}_`) || upper.startsWith(`${k} `));
    if (kKode && !mapping.kriteria[kKode]) {
      mapping.kriteria[kKode] = h;
      continue;
    }
    mapping.diabaikan.push(h);
  }
  return mapping;
}

const cell = (v: unknown): string => (v === null || v === undefined ? "" : String(v).trim());

export function toPayload(
  rows: Record<string, unknown>[],
  mapping: ImportMapping,
  sertakanMetadata: boolean,
): ImportRowPayload[] {
  if (!mapping.kode) return [];
  return rows
    .filter((r) => cell(r[mapping.kode!]) !== "")
    .map((r) => {
      const p: ImportRowPayload = { kode: cell(r[mapping.kode!]).toUpperCase(), nilai: {} };
      if (sertakanMetadata) {
        for (const [key, header] of Object.entries(mapping.meta)) {
          const v = cell(r[header!]);
          if (v) p[key as keyof ImportMapping["meta"]] = v;
        }
      }
      for (const [kKode, header] of Object.entries(mapping.kriteria)) {
        const raw = r[header];
        p.nilai[kKode] = typeof raw === "number" ? raw : cell(raw);
      }
      return p;
    });
}
