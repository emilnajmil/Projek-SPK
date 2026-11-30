import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError } from "@/lib/api";
import { normalisasiBobot, totalBobot } from "@/lib/validation";

/** POST /api/kriteria/normalisasi — admin: w_j ← w_j / Σw sehingga total bobot = 1.0. */
export async function POST() {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const kriteria = await prisma.kriteria.findMany({ orderBy: [{ urutan: "asc" }, { kode: "asc" }] });
    if (kriteria.length === 0) return NextResponse.json({ error: "Belum ada kriteria." }, { status: 400 });

    const before = totalBobot(kriteria.map((k) => k.bobot));
    const baru = normalisasiBobot(kriteria.map((k) => k.bobot));
    const data = await prisma.$transaction(
      kriteria.map((k, i) => prisma.kriteria.update({ where: { id: k.id }, data: { bobot: baru[i] } })),
    );
    return NextResponse.json({ data, totalSebelum: before, totalSesudah: totalBobot(baru) });
  } catch (err) {
    return handleError(err);
  }
}
