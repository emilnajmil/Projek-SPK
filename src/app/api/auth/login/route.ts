import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth";
import { createSessionToken } from "@/lib/session";
import { handleError, jsonError, readJson } from "@/lib/api";

// Hash dummy agar waktu respons sama saat username tidak ditemukan (mencegah enumerasi user).
const DUMMY_HASH = bcrypt.hashSync("dummy-password-tidak-dipakai", 10);

export async function POST(req: Request) {
  try {
    const body = (await readJson(req)) as { username?: unknown; password?: unknown };
    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";
    if (!username || !password) return jsonError("Username dan password wajib diisi.", 400);

    const user = await prisma.user.findUnique({ where: { username } });
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) return jsonError("Username atau password salah.", 401);

    const token = await createSessionToken({ uid: user.id, username: user.username, role: user.role });
    const res = NextResponse.json({ ok: true, user: { username: user.username, namaLengkap: user.namaLengkap } });
    res.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
    return res;
  } catch (err) {
    return handleError(err);
  }
}
