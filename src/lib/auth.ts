import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { SESSION_COOKIE, SESSION_MAX_AGE, verifySessionToken, type SessionPayload } from "./session";

export { SESSION_COOKIE, SESSION_MAX_AGE };

/** Opsi cookie sesi: HTTP-only, SameSite=Lax, Secure di production. */
export function sessionCookieOptions(maxAge = SESSION_MAX_AGE) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  };
}

/** Membaca sesi admin dari cookie (Server Component / Route Handler). */
export async function getSession(): Promise<SessionPayload | null> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

/**
 * Guard untuk Route Handler mutasi. Mengembalikan respons 401 bila belum login,
 * atau `null` bila sesi valid. Pemakaian:
 *   const denied = await requireAdmin(); if (denied) return denied;
 */
export async function requireAdmin(): Promise<NextResponse | null> {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") {
    return NextResponse.json({ error: "Tidak terautentikasi. Silakan login sebagai admin." }, { status: 401 });
  }
  return null;
}
