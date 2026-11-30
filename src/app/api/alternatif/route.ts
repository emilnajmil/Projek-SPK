import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, readJson } from "@/lib/api";
import { validateAlternatif } from "@/lib/validation";
import { sortByKode } from "@/lib/sort";

/** GET /api/alternatif — publik: daftar destinasi wisata. */
export async function GET() {
  try {
    const data = sortByKode(await prisma.alternatif.findMany());
    return NextResponse.json({ data });
  } catch (err) {
    return handleError(err);
  }
}

/** POST /api/alternatif — admin: tambah destinasi wisata. */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const data = validateAlternatif(await readJson(req));
    const created = await prisma.alternatif.create({ data });
    return NextResponse.json({ data: created }, { status: 201 });
  } catch (err) {
    return handleError(err);
  }
}
