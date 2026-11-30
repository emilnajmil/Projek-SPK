import "server-only";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { InputError } from "./validation";
import { SpkError } from "./spk/utils";

export class ValidationError extends Error {
  constructor(
    message: string,
    public details?: string[],
  ) {
    super(message);
  }
}

export function jsonError(message: string, status: number, details?: string[]) {
  return NextResponse.json({ error: message, ...(details?.length ? { details } : {}) }, { status });
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ValidationError("Body request bukan JSON yang valid.");
  }
}

/** Seperti readJson, tetapi body kosong dianggap objek kosong (untuk endpoint dengan body opsional). */
export async function readJsonOptional(req: Request): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (!text.trim()) return {};
  try {
    const data: unknown = JSON.parse(text);
    if (typeof data !== "object" || data === null || Array.isArray(data)) throw new Error();
    return data as Record<string, unknown>;
  } catch {
    throw new ValidationError("Body request harus objek JSON yang valid.");
  }
}

export function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) throw new ValidationError("ID tidak valid.");
  return id;
}

/** Mengubah error (validasi / Prisma / koneksi) menjadi respons JSON yang jelas, bukan crash (NFR-05). */
export function handleError(err: unknown) {
  if (err instanceof ValidationError) return jsonError(err.message, 400, err.details);
  if (err instanceof InputError) return jsonError("Input tidak valid.", 400, err.errors);
  // Data/bobot tidak memenuhi syarat perhitungan (mis. sel kosong, Σw ≠ 1, x ≤ 0) → 422 dengan rincian.
  if (err instanceof SpkError) return jsonError(err.message, 422, err.details);
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      const target = (err.meta?.target as string[] | string | undefined) ?? "";
      return jsonError(`Data dengan nilai unik yang sama sudah ada (${String(target)}).`, 409);
    }
    if (err.code === "P2025") return jsonError("Data tidak ditemukan.", 404);
    if (err.code === "P2003") return jsonError("Data masih direferensikan oleh tabel lain.", 409);
  }
  if (err instanceof Prisma.PrismaClientInitializationError) {
    return jsonError("Tidak dapat terhubung ke database MySQL. Periksa DATABASE_URL dan pastikan MySQL berjalan.", 503);
  }
  console.error(err);
  return jsonError("Terjadi kesalahan pada server.", 500);
}
