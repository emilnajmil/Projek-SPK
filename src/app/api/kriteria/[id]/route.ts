import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, parseId, readJson } from "@/lib/api";
import { validateKriteria } from "@/lib/validation";

/** PUT /api/kriteria/:id — admin: ubah kriteria. */
export async function PUT(req: NextRequest, ctx: RouteContext<"/api/kriteria/[id]">) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const id = parseId((await ctx.params).id);
    const data = validateKriteria(await readJson(req));
    const updated = await prisma.kriteria.update({ where: { id }, data });
    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleError(err);
  }
}

/** DELETE /api/kriteria/:id — admin: hapus kriteria (nilai matriks terkait ikut terhapus / cascade). */
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/kriteria/[id]">) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const id = parseId((await ctx.params).id);
    await prisma.kriteria.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
