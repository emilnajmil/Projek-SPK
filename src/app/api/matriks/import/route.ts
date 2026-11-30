import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { handleError, readJson, ValidationError } from "@/lib/api";
import { InputError, parsePositiveNumber, validateAlternatif, type AlternatifInput } from "@/lib/validation";

interface ImportRow {
  kode?: unknown;
  nama?: unknown;
  kabupaten?: unknown;
  kategori?: unknown;
  sumberUrl?: unknown;
  nilai?: Record<string, unknown>;
}

const MAX_ROWS = 1000;

/**
 * POST /api/matriks/import — admin: impor massal hasil parsing CSV/Excel di browser.
 * Body: { rows: ImportRow[] }
 *  - Alternatif dicocokkan lewat `kode`. Bila belum ada dan metadata lengkap (nama, kabupaten, kategori),
 *    alternatif baru dibuat; bila sudah ada dan metadata lengkap, metadatanya diperbarui.
 *  - `nilai` berisi pasangan kode kriteria → x_ij (wajib > 0).
 * Seluruh baris divalidasi lebih dulu; bila ada satu error, tidak ada data yang ditulis.
 */
export async function POST(req: Request) {
  const denied = await requireAdmin();
  if (denied) return denied;
  try {
    const body = (await readJson(req)) as { rows?: unknown };
    if (!Array.isArray(body.rows) || body.rows.length === 0) throw new ValidationError("File tidak berisi baris data.");
    if (body.rows.length > MAX_ROWS) throw new ValidationError(`Maksimal ${MAX_ROWS} baris per impor.`);

    const [kriteria, existing] = await Promise.all([
      prisma.kriteria.findMany({ select: { id: true, kode: true } }),
      prisma.alternatif.findMany({ select: { id: true, kode: true } }),
    ]);
    if (kriteria.length === 0) throw new ValidationError("Belum ada kriteria. Tambahkan kriteria sebelum impor matriks.");
    const kriteriaByKode = new Map(kriteria.map((k) => [k.kode.toUpperCase(), k.id]));
    const altByKode = new Map(existing.map((a) => [a.kode.toUpperCase(), a.id]));

    const errors: string[] = [];
    const seen = new Set<string>();
    const plan: { kode: string; meta: AlternatifInput | null; nilai: { kriteriaId: number; nilai: number }[] }[] = [];

    (body.rows as ImportRow[]).forEach((row, idx) => {
      const line = `Baris ${idx + 2}`; // +2: baris 1 = header
      const kode = typeof row.kode === "string" ? row.kode.trim().toUpperCase() : String(row.kode ?? "").trim().toUpperCase();
      if (!kode) return errors.push(`${line}: kolom 'kode' kosong.`);
      if (seen.has(kode)) return errors.push(`${line}: kode ${kode} duplikat di file.`);
      seen.add(kode);

      let meta: AlternatifInput | null = null;
      const hasMeta = [row.nama, row.kabupaten, row.kategori].every((v) => typeof v === "string" && v.trim());
      if (hasMeta) {
        try {
          meta = validateAlternatif({ ...row, kode, sumberUrl: typeof row.sumberUrl === "string" ? row.sumberUrl : null });
        } catch (e) {
          if (e instanceof InputError) e.errors.forEach((m) => errors.push(`${line} (${kode}): ${m}`));
          else throw e;
        }
      } else if (!altByKode.has(kode)) {
        errors.push(`${line}: alternatif ${kode} belum ada; sertakan kolom nama, kabupaten, kategori untuk membuatnya.`);
      }

      const nilai: { kriteriaId: number; nilai: number }[] = [];
      for (const [kKode, raw] of Object.entries(row.nilai ?? {})) {
        const kriteriaId = kriteriaByKode.get(kKode.toUpperCase());
        if (!kriteriaId) {
          errors.push(`${line}: kriteria ${kKode} tidak dikenal.`);
          continue;
        }
        const n = parsePositiveNumber(raw);
        if (n === null) errors.push(`${line} (${kode}×${kKode}): nilai harus angka positif (> 0), diterima "${String(raw ?? "")}".`);
        else nilai.push({ kriteriaId, nilai: n });
      }
      if (nilai.length === 0 && !meta) errors.push(`${line} (${kode}): tidak ada nilai kriteria maupun metadata untuk diimpor.`);
      plan.push({ kode, meta, nilai });
    });

    if (errors.length) {
      throw new ValidationError(`Impor dibatalkan: ${errors.length} masalah ditemukan. Tidak ada data yang disimpan.`, errors.slice(0, 100));
    }

    let dibuat = 0;
    let diperbarui = 0;
    let nilaiDisimpan = 0;
    await prisma.$transaction(async (tx) => {
      for (const p of plan) {
        let altId = altByKode.get(p.kode);
        if (p.meta) {
          if (altId) {
            await tx.alternatif.update({ where: { id: altId }, data: p.meta });
            diperbarui++;
          } else {
            altId = (await tx.alternatif.create({ data: p.meta })).id;
            dibuat++;
          }
        }
        for (const v of p.nilai) {
          await tx.nilaiMatriks.upsert({
            where: { alternatifId_kriteriaId: { alternatifId: altId!, kriteriaId: v.kriteriaId } },
            update: { nilai: v.nilai },
            create: { alternatifId: altId!, kriteriaId: v.kriteriaId, nilai: v.nilai },
          });
          nilaiDisimpan++;
        }
      }
    }, { timeout: 60_000 });

    return NextResponse.json({ ok: true, baris: plan.length, alternatifDibuat: dibuat, alternatifDiperbarui: diperbarui, nilaiDisimpan });
  } catch (err) {
    return handleError(err);
  }
}
