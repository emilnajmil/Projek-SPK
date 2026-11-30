import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, readJson, ValidationError } from "@/lib/api";
import { parsePositiveNumber } from "@/lib/validation";
import { sortByKode } from "@/lib/sort";

/** GET /api/matriks — publik: kriteria, alternatif, dan seluruh nilai x_ij. */
export async function GET() {
  try {
    const [kriteria, alternatif, nilai] = await Promise.all([
      prisma.kriteria.findMany({ orderBy: [{ urutan: "asc" }, { kode: "asc" }] }),
      prisma.alternatif.findMany(),
      prisma.nilaiMatriks.findMany({ select: { alternatifId: true, kriteriaId: true, nilai: true } }),
    ]);
    return NextResponse.json({ kriteria, alternatif: sortByKode(alternatif), nilai });
  } catch (err) {
    return handleError(err);
  }
}

const MAX_UPDATES = 10_000;

/**
 * PUT /api/matriks — admin: simpan/perbarui nilai secara massal.
 * Body: { updates: [{ alternatifId, kriteriaId, nilai }] }. Semua-atau-tidak-sama-sekali (transaksi).
 */
export async function PUT(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = (await readJson(req)) as { updates?: unknown };
    if (!Array.isArray(body.updates) || body.updates.length === 0) {
      throw new ValidationError("Tidak ada perubahan untuk disimpan.");
    }
    if (body.updates.length > MAX_UPDATES) throw new ValidationError(`Maksimal ${MAX_UPDATES} sel per permintaan.`);

    const [altIds, kriIds] = await Promise.all([
      prisma.alternatif.findMany({ select: { id: true, kode: true } }),
      prisma.kriteria.findMany({ select: { id: true, kode: true } }),
    ]);
    const altKode = new Map(altIds.map((a) => [a.id, a.kode]));
    const kriKode = new Map(kriIds.map((k) => [k.id, k.kode]));

    const errors: string[] = [];
    const clean = body.updates.map((u, idx) => {
      const o = (u ?? {}) as Record<string, unknown>;
      const alternatifId = Number(o.alternatifId);
      const kriteriaId = Number(o.kriteriaId);
      const nilai = parsePositiveNumber(o.nilai);
      const label = `${altKode.get(alternatifId) ?? `#${idx + 1}`}×${kriKode.get(kriteriaId) ?? "?"}`;
      if (!altKode.has(alternatifId)) errors.push(`Baris ${idx + 1}: alternatif tidak ditemukan.`);
      if (!kriKode.has(kriteriaId)) errors.push(`Baris ${idx + 1}: kriteria tidak ditemukan.`);
      if (nilai === null) errors.push(`${label}: nilai harus angka positif (> 0), diterima "${String(o.nilai)}".`);
      return { alternatifId, kriteriaId, nilai: nilai ?? 0 };
    });
    if (errors.length) throw new ValidationError("Sebagian nilai tidak valid. Tidak ada data yang disimpan.", errors.slice(0, 50));

    await prisma.$transaction(
      clean.map((c) =>
        prisma.nilaiMatriks.upsert({
          where: { alternatifId_kriteriaId: { alternatifId: c.alternatifId, kriteriaId: c.kriteriaId } },
          update: { nilai: c.nilai },
          create: c,
        }),
      ),
    );
    return NextResponse.json({ ok: true, disimpan: clean.length });
  } catch (err) {
    return handleError(err);
  }
}
