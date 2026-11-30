import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session";

/**
 * Lapis pertama proteksi (optimistic check):
 * - /admin/*         → redirect ke /login bila belum login.
 * - /api/* mutasi    → 401 bila belum login (kecuali /api/auth/login), 403 bila Origin lintas situs.
 * Setiap Route Handler mutasi tetap memanggil `requireAdmin()` sebagai lapis kedua.
 */
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
const PUBLIC_MUTATIONS = new Set(["/api/auth/login", "/api/auth/logout"]);
// Endpoint perhitungan bersifat publik (SDD §5): POST hanya menghitung, tidak menulis ke database.
const PUBLIC_COMPUTE = ["/api/spk/hitung", "/api/spk/sensitivitas"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");
  const isMutation = !SAFE_METHODS.has(request.method);

  if (isApi && isMutation) {
    // Tolak permintaan lintas situs (CSRF) yang membawa header Origin berbeda host.
    const origin = request.headers.get("origin");
    if (origin && new URL(origin).host !== request.nextUrl.host) {
      return NextResponse.json({ error: "Origin tidak diizinkan." }, { status: 403 });
    }
    if (PUBLIC_MUTATIONS.has(pathname) || PUBLIC_COMPUTE.some((p) => pathname === p)) return NextResponse.next();
  } else if (isApi) {
    return NextResponse.next(); // GET API bersifat publik (SDD §5)
  }

  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  if (session) return NextResponse.next();

  if (isApi) {
    return NextResponse.json({ error: "Tidak terautentikasi. Silakan login sebagai admin." }, { status: 401 });
  }
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/admin/:path*", "/api/:path*"],
};
