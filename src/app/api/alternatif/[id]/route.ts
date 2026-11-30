import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, parseId, readJson } from "@/lib/api";
import { validateAlternatif } from "@/lib/validation";

/** PUT /api/alternatif/:id — admin: ubah destinasi wisata. */
export async function PUT(req: NextRequest, ctx: RouteContext<"/api/alternatif/[id]">) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const id = parseId((await ctx.params).id);
    const data = validateAlternatif(await readJson(req));
    const updated = await prisma.alternatif.update({ where: { id }, data });
    return NextResponse.json({ data: updated });
  } catch (err) {
    return handleError(err);
  }
}

/** DELETE /api/alternatif/:id — admin: hapus destinasi (nilai matriks terkait ikut terhapus / cascade). */
export async function DELETE(_req: NextRequest, ctx: RouteContext<"/api/alternatif/[id]">) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const id = parseId((await ctx.params).id);
    await prisma.alternatif.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return handleError(err);
  }
}
