import { NextResponse } from "next/server";
import { handleError, readJsonOptional, ValidationError } from "@/lib/api";
import { loadSpkInput, resolveBobot } from "@/lib/spk-data";
import { hitungSPK } from "@/lib/spk";

/**
 * POST /api/spk/hitung — publik.
 * Menghitung SAW, TOPSIS, dan perbandingan dari data di database.
 * Body (opsional):
 *   { "bobot": { "C1": 0.3, ... },  // bobot simulasi; tidak disimpan (FR-10)
 *     "normalisasi": true,          // normalisasi bobot otomatis agar Σw = 1
 *     "topN": 5 }
 */
export async function POST(req: Request) {
  try {
    const mulai = performance.now();
    const body = (await readJsonOptional(req)) as {
      bobot?: unknown;
      normalisasi?: unknown;
      topN?: unknown;
    };
    const topN = body.topN === undefined ? 5 : Number(body.topN);
    if (!Number.isInteger(topN) || topN < 1 || topN > 100) throw new ValidationError("`topN` harus bilangan bulat 1–100.");

    const input = await loadSpkInput();
    const bobot = resolveBobot(input, body.bobot, body.normalisasi);
    const hasil = hitungSPK(input, bobot, topN);

    return NextResponse.json({
      alternatif: input.alternatif,
      kriteria: input.kriteria.map((k, j) => ({ ...k, bobotMaster: k.bobot, bobot: bobot[j] })),
      bobotKustom: body.bobot !== undefined && body.bobot !== null,
      ...hasil,
      waktuMs: Math.round((performance.now() - mulai) * 100) / 100,
    });
  } catch (err) {
    return handleError(err);
  }
}
