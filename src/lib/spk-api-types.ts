import type { AlternatifSpk, KriteriaSpk, SensitivityResult, SpkHasil } from "@/lib/spk/types";

/** Respons POST /api/spk/hitung. */
export interface HitungResponse extends SpkHasil {
  alternatif: AlternatifSpk[];
  kriteria: (KriteriaSpk & { bobotMaster: number })[];
  bobotKustom: boolean;
  waktuMs: number;
}

/** Respons POST /api/spk/sensitivitas. */
export interface SensitivitasResponse extends SensitivityResult {
  alternatif: AlternatifSpk[];
  kriteria: KriteriaSpk[];
  waktuMs: number;
}
