"use client";

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public details: string[] = [],
  ) {
    super(message);
  }
}

/** fetch JSON untuk komponen client. Melempar ApiError berisi pesan & detail dari server. */
export async function apiFetch<T>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  const res = await fetch(url, {
    ...rest,
    headers: { ...(json !== undefined ? { "Content-Type": "application/json" } : {}), ...rest.headers },
    body: json !== undefined ? JSON.stringify(json) : rest.body,
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string; details?: string[] } & T;
  if (res.status === 401 && typeof window !== "undefined" && window.location.pathname.startsWith("/admin")) {
    // Navigasi penuh (bukan router) agar seluruh state client dibuang saat sesi kedaluwarsa.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
  }
  if (!res.ok) throw new ApiError(data.error ?? `Permintaan gagal (${res.status}).`, res.status, data.details ?? []);
  return data;
}

export function errorText(err: unknown): { message: string; details: string[] } {
  if (err instanceof ApiError) return { message: err.message, details: err.details };
  if (err instanceof Error) return { message: err.message, details: [] };
  return { message: "Terjadi kesalahan.", details: [] };
}
