import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, readJson } from "@/lib/api";
import { isBobotValid, totalBobot, validateKriteria } from "@/lib/validation";

/** GET /api/kriteria — publik: daftar kriteria + ringkasan total bobot. */
export async function GET() {
  try {
    const kriteria = await prisma.kriteria.findMany({ orderBy: [{ urutan: "asc" }, { kode: "asc" }] });
    const bobot = kriteria.map((k) => k.bobot);
    return NextResponse.json({ data: kriteria, totalBobot: totalBobot(bobot), bobotValid: isBobotValid(bobot) });
  } catch (err) {
    return handleError(err);
  }
}

/** POST /api/kriteria — admin: tambah kriteria. */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const data = validateKriteria(await readJson(req));
    const created = await prisma.kriteria.create({ data });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
