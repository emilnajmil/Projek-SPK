import { NextResponse } from "next/server";
import { handleError, readJsonOptional, ValidationError } from "@/lib/api";
import { loadSpkInput, resolveBobot } from "@/lib/spk-data";
import { DEFAULT_DELTAS, ujiSensitivitas } from "@/lib/spk";

const MAX_DELTAS = 10;

/**
 * POST /api/spk/sensitivitas — publik.
 * Uji sensitivitas: perubahan bobot RELATIF per kriteria (default ±10%, ±20%) + normalisasi ulang Σw = 1.
 * Body (opsional):
 *   { "deltas": [-0.2, -0.1, 0.1, 0.2],  // perubahan relatif (0.1 = +10%)
 *     "bobot": { "C1": 0.25, ... },      // bobot dasar kustom (tidak disimpan)
 *     "normalisasi": true }
 */
export async function POST(req: Request) {
  try {
    const mulai = performance.now();
    const body = (await readJsonOptional(req)) as {
      deltas?: unknown;
      bobot?: unknown;
      normalisasi?: unknown;
    };

    let deltas: number[] = [...DEFAULT_DELTAS];
    if (body.deltas !== undefined) {
      if (!Array.isArray(body.deltas) || body.deltas.length === 0 || body.deltas.length > MAX_DELTAS) {
        throw new ValidationError(`\`deltas\` harus array berisi 1–${MAX_DELTAS} angka, mis. [-0.2, -0.1, 0.1, 0.2].`);
      }
      deltas = body.deltas.map(Number);
      const salah = deltas.filter((d) => !Number.isFinite(d) || d <= -1 || d > 10 || d === 0);
      if (salah.length) throw new ValidationError("Setiap δ wajib angka ≠ 0, > −1 (−100%), dan ≤ 10 (+1000%).");
    }

    const input = await loadSpkInput();
    const bobot = resolveBobot(input, body.bobot, body.normalisasi);
    const hasil = ujiSensitivitas(input, bobot, deltas);

    return NextResponse.json({
      alternatif: input.alternatif,
      kriteria: input.kriteria.map((k, j) => ({ ...k, bobot: bobot[j] })),
      ...hasil,
      waktuMs: Math.round((performance.now() - mulai) * 100) / 100,
    });
  } catch (err) {
    return handleError(err);
  }
}
