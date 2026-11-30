"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { ExternalLink, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import { Alert } from "@/components/Alert";
import { apiFetch, errorText } from "@/lib/client-api";
import { KABUPATEN_KEDU, KATEGORI_WISATA } from "@/lib/validation";
import { btnIcon, btnPrimary, btnSecondary, inputCls, tdCls, thCls } from "./ui";

interface Alternatif {
  id: number;
  kode: string;
  nama: string;
  kabupaten: string;
  kategori: string;
  sumberUrl: string | null;
}

type FormState = Omit<Alternatif, "id" | "sumberUrl"> & { sumberUrl: string };
type Notice = { tone: "error" | "success"; title: string; details?: string[] } | null;

function nextKode(rows: Alternatif[]): string {
  const nums = rows.map((r) => Number(r.kode.replace(/^A/i, ""))).filter(Number.isFinite);
  return `A${nums.length ? Math.max(...nums) + 1 : 1}`;
}

export function AlternatifManager() {
  const [rows, setRows] = useState<Alternatif[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<Notice>(null);
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<FormState>({ kode: "", nama: "", kabupaten: "", kategori: "", sumberUrl: "" });
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState("");
  const [kab, setKab] = useState("");

  const apply = useCallback((res: { data: Alternatif[] }) => {
    setRows(res.data);
  }, []);

  const fail = useCallback((err: unknown) => {
    const e = errorText(err);
    setNotice({ tone: "error", title: e.message, details: e.details });
  }, []);

  /** Muat ulang data (dipanggil dari event handler setelah mutasi). */
  const load = useCallback(async () => {
    try {
      apply(await apiFetch<{ data: Alternatif[] }>("/api/alternatif"));
    } catch (err) {
      fail(err);
    } finally {
      setLoading(false);
    }
  }, [apply, fail]);

  // Muat awal: setState hanya di callback promise (bukan sinkron di body effect).
  useEffect(() => {
    let active = true;
    apiFetch<{ data: Alternatif[] }>("/api/alternatif")
      .then((res) => active && apply(res))
      .catch((err) => active && fail(err))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [apply, fail]);

  const kabupatenList = useMemo(() => Array.from(new Set([...KABUPATEN_KEDU, ...rows.map((r) => r.kabupaten)])), [rows]);
  const kategoriList = useMemo(() => Array.from(new Set([...KATEGORI_WISATA, ...rows.map((r) => r.kategori)])), [rows]);

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return rows.filter(
      (r) =>
        (!kab || r.kabupaten === kab) &&
        (!term || r.kode.toLowerCase().includes(term) || r.nama.toLowerCase().includes(term) || r.kategori.toLowerCase().includes(term)),
    );
  }, [rows, q, kab]);

  function startNew() {
    setEditingId("new");
    setForm({ kode: nextKode(rows), nama: "", kabupaten: "", kategori: "", sumberUrl: "" });
    setNotice(null);
  }

  function startEdit(a: Alternatif) {
    setEditingId(a.id);
    setForm({ kode: a.kode, nama: a.nama, kabupaten: a.kabupaten, kategori: a.kategori, sumberUrl: a.sumberUrl ?? "" });
    setNotice(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      if (editingId === "new") await apiFetch("/api/alternatif", { method: "POST", json: form });
      else await apiFetch(`/api/alternatif/${editingId}`, { method: "PUT", json: form });
      setNotice({
        tone: "success",
        title:
          editingId === "new"
            ? `Destinasi ${form.kode.toUpperCase()} ditambahkan. Lengkapi nilainya di halaman Matriks Penilaian.`
            : `Destinasi ${form.kode.toUpperCase()} diperbarui.`,
      });
      setEditingId(null);
      await load();
    } catch (err) {
      const e2 = errorText(err);
      setNotice({ tone: "error", title: e2.message, details: e2.details });
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(a: Alternatif) {
    if (!window.confirm(`Hapus destinasi ${a.kode} – ${a.nama}? Seluruh nilai matriksnya ikut terhapus.`)) return;
    setBusy(true);
    try {
      await apiFetch(`/api/alternatif/${a.id}`, { method: "DELETE" });
      setNotice({ tone: "success", title: `Destinasi ${a.kode} dihapus.` });
      if (editingId === a.id) setEditingId(null);
      await load();
    } catch (err) {
      const e = errorText(err);
      setNotice({ tone: "error", title: e.message, details: e.details });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="space-y-5">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Destinasi Wisata</h1>
          <p className="text-sm text-slate-500">
            {loading ? "Memuat…" : `${rows.length} alternatif destinasi di Eks-Karesidenan Kedu.`}
          </p>
        </div>
        <button className={btnPrimary} onClick={startNew} disabled={busy}>
          <Plus className="size-4" aria-hidden /> Tambah Destinasi
        </button>
      </header>

      {notice && <Alert tone={notice.tone} title={notice.title} details={notice.details} />}

      {editingId !== null && (
        <form onSubmit={onSubmit} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">{editingId === "new" ? "Tambah Destinasi" : `Ubah Destinasi ${form.kode}`}</h2>
            <button type="button" className={btnIcon} onClick={() => setEditingId(null)} aria-label="Tutup form">
              <X className="size-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <label className="text-sm">
              <span className="font-medium text-slate-700">Kode</span>
              <input className={`${inputCls} mt-1`} value={form.kode} onChange={(e) => setForm({ ...form, kode: e.target.value })} required pattern="[Aa][0-9]+" title="Format A1, A2, …" />
            </label>
            <label className="text-sm lg:col-span-3">
              <span className="font-medium text-slate-700">Nama Destinasi</span>
              <input className={`${inputCls} mt-1`} value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} required maxLength={150} />
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Kabupaten/Kota</span>
              <input className={`${inputCls} mt-1`} list="kabupaten-list" value={form.kabupaten} onChange={(e) => setForm({ ...form, kabupaten: e.target.value })} required maxLength={100} />
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Kategori</span>
              <input className={`${inputCls} mt-1`} list="kategori-list" value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })} required maxLength={50} />
            </label>
            <label className="text-sm sm:col-span-2 lg:col-span-6">
              <span className="font-medium text-slate-700">URL Sumber Referensi</span>
              <span className="ml-1 text-xs text-slate-400">(opsional; pisahkan beberapa URL dengan &quot; ; &quot;)</span>
              <textarea className={`${inputCls} mt-1 font-mono text-xs`} rows={2} value={form.sumberUrl} onChange={(e) => setForm({ ...form, sumberUrl: e.target.value })} />
            </label>
          </div>
          <datalist id="kabupaten-list">
            {kabupatenList.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
          <datalist id="kategori-list">
            {kategoriList.map((k) => (
              <option key={k} value={k} />
            ))}
          </datalist>
          <div className="mt-4 flex gap-2">
            <button type="submit" className={btnPrimary} disabled={busy}>
              {busy ? "Menyimpan…" : "Simpan"}
            </button>
            <button type="button" className={btnSecondary} onClick={() => setEditingId(null)} disabled={busy}>
              Batal
            </button>
          </div>
        </form>
      )}

      <div className="flex flex-col gap-2 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Cari destinasi</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" aria-hidden />
          <input className={`${inputCls} pl-9`} placeholder="Cari kode, nama, atau kategori…" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        <label className="sm:w-56">
          <span className="sr-only">Filter kabupaten/kota</span>
          <select className={inputCls} value={kab} onChange={(e) => setKab(e.target.value)}>
            <option value="">Semua Kabupaten/Kota</option>
            {kabupatenList.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className={thCls}>Kode</th>
              <th className={thCls}>Nama Destinasi</th>
              <th className={thCls}>Kabupaten/Kota</th>
              <th className={thCls}>Kategori</th>
              <th className={thCls}>Sumber</th>
              <th className={`${thCls} text-right`}>Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td className={`${tdCls} text-slate-500`} colSpan={6}>Memuat data…</td>
              </tr>
            )}
            {!loading && filtered.length === 0 && (
              <tr>
                <td className={`${tdCls} text-slate-500`} colSpan={6}>Tidak ada destinasi yang cocok.</td>
              </tr>
            )}
            {filtered.map((a) => {
              const urls = (a.sumberUrl ?? "").split(/\s*;\s*/).filter(Boolean);
              return (
                <tr key={a.id} className={editingId === a.id ? "bg-emerald-50/50" : undefined}>
                  <td className={`${tdCls} font-mono font-medium`}>{a.kode}</td>
                  <td className={tdCls}>{a.nama}</td>
                  <td className={`${tdCls} text-slate-600`}>{a.kabupaten}</td>
                  <td className={tdCls}>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">{a.kategori}</span>
                  </td>
                  <td className={tdCls}>
                    <div className="flex flex-wrap gap-1">
                      {urls.length === 0 && <span className="text-slate-400">—</span>}
                      {urls.map((u, i) => {
                        let host = u;
                        try {
                          host = new URL(u).hostname.replace(/^www\./, "");
                        } catch {}
                        return (
                          <a key={i} href={u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded bg-slate-50 px-1.5 py-0.5 text-xs text-sky-700 hover:underline" title={u}>
                            {host}
                            <ExternalLink className="size-3" aria-hidden />
                          </a>
                        );
                      })}
                    </div>
                  </td>
                  <td className={`${tdCls} text-right`}>
                    <div className="flex justify-end gap-1">
                      <button className={btnIcon} onClick={() => startEdit(a)} disabled={busy} aria-label={`Ubah ${a.kode}`}>
                        <Pencil className="size-4" />
                      </button>
                      <button className={`${btnIcon} hover:text-red-600`} onClick={() => onDelete(a)} disabled={busy} aria-label={`Hapus ${a.kode}`}>
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
