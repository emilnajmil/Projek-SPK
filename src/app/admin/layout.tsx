import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";

/**
 * Lapis kedua proteksi (selain proxy.ts): sesi diverifikasi di server sebelum konten admin dikirim.
 * Dengan Cache Components, pembacaan cookie wajib berada di balik <Suspense>.
 */
export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 sm:px-6">
      <Suspense fallback={<p className="text-sm text-slate-500">Memeriksa sesi…</p>}>
        <AdminSessionGate>{children}</AdminSessionGate>
      </Suspense>
    </div>
  );
}

async function AdminSessionGate({ children }: { children: ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== "ADMIN") redirect("/login?next=/admin");

  return (
    <>
      <AdminNav username={session.username} />
      <main className="min-w-0 flex-1">{children}</main>
    </>
  );
}
