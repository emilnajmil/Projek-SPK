import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Login Admin" };

/** Hanya izinkan redirect ke path internal /admin (mencegah open redirect). */
function safeNext(next: string | string[] | undefined): string {
  const v = Array.isArray(next) ? next[0] : next;
  return v && v.startsWith("/admin") && !v.startsWith("//") ? v : "/admin";
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Login Admin</h1>
        <p className="mt-1 text-sm text-slate-500">Masuk untuk mengelola kriteria, destinasi, dan matriks penilaian.</p>
        <Suspense fallback={<p className="mt-6 text-sm text-slate-500">Memuat…</p>}>
          <LoginGate searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function LoginGate({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const next = safeNext((await searchParams).next);
  if (await getSession()) redirect(next);
  return <LoginForm next={next} />;
}
