"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Scale, Trash2, X } from "lucide-react";
import { Alert } from "@/components/Alert";
import { apiFetch, errorText } from "@/lib/client-api";
import { BOBOT_TOLERANCE, normalisasiBobot, parsePositiveNumber, totalBobot } from "@/lib/validation";
import { btnIcon, btnPrimary, btnSecondary, inputCls, tdCls, thCls } from "./ui";

interface Kriteria {
  id: number;
  kode: string;
  nama: string;
  bobot: number;
  jenis: "benefit" | "cost";
  satuan: string;
  urutan: number;
}

interface FormState {
  kode: string;
  nama: string;
  bobot: string;
  jenis: "benefit" | "cost";
  satuan: string;
  urutan: string;
}

type Notice = { tone: "error" | "success"; title: string; details?: string[] } | null;

const emptyForm = (urutan: number): FormState => ({
  kode: `C${urutan}`,
  nama: "",
  bobot: "",
  jenis: "benefit",
  satuan: "",
  urutan: String(urutan),
});

const pct = (w: number) => `${(w * 100).toLocaleString("id-ID", { maximumFractionDigits: 4 })}%`;

export function KriteriaManager() {
  const [rows, setRows] = useState<Kriteria[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<Notice>(null);
  const [editingId, setEditingId] = useState<number | "new" | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm(1));
  const [busy, setBusy] = useState(false);

  const apply = useCallback((res: { data: Kriteria[] }) => {
    setRows(res.data);
  }, []);

  const fail = useCallback((err: unknown) => {
    const e = errorText(err);
    setNotice({ tone: "error", title: e.message, details: e.details });
  }, []);

  /** Muat ulang data (dipanggil dari event handler setelah mutasi). */
  const load = useCallback(async () => {
    try {
      apply(await apiFetch<{ data: Kriteria[] }>("/api/kriteria"));
    } catch (err) {
      fail(err);
    } finally {
      setLoading(false);
    }
  }, [apply, fail]);

  // Muat awal: setState hanya di callback promise (bukan sinkron di body effect).
  useEffect(() => {
    let active = true;
    apiFetch<{ data: Kriteria[] }>("/api/kriteria")
      .then((res) => active && apply(res))
      .catch((err) => active && fail(err))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [apply, fail]);

  const total = totalBobot(rows.map((r) => r.bobot));
  const valid = rows.length > 0 && Math.abs(total - 1) <= BOBOT_TOLERANCE;
  const preview = rows.length > 0 && total > 0 ? normalisasiBobot(rows.map((r) => r.bobot)) : [];

  function startNew() {
    setEditingId("new");
    setForm(emptyForm(rows.length ? Math.max(...rows.map((r) => r.urutan)) + 1 : 1));
    setNotice(null);
  }

  function startEdit(k: Kriteria) {
    setEditingId(k.id);
    setForm({ kode: k.kode, nama: k.nama, bobot: String(k.bobot), jenis: k.jenis, satuan: k.satuan, urutan: String(k.urutan) });
    setNotice(null);
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const bobot = parsePositiveNumber(form.bobot);
    if (bobot === null || bobot > 1) {
      setNotice({ tone: "error", title: "Bobot harus angka > 0 dan ≤ 1 (contoh: 0.25)." });
      return;
    }
    setBusy(true);
    try {
      const payload = { ...form, bobot, urutan: Number(form.urutan) };
      if (editingId === "new") await apiFetch("/api/kriteria", { method: "POST", json: payload });
      else await apiFetch(`/api/kriteria/${editingId}`, { method: "PUT", json: payload });
      setNotice({ tone: "success", title: `Kriteria ${payload.kode.toUpperCase()} disimpan.` });
      setEditingId(null);
      await load();
    } catch (err) {
      const e2 = errorText(err);
      setNotice({ tone: "error", title: e2.message, details: e2.details });
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(k: Kriteria) {
    if (!window.confirm(`Hapus kriteria ${k.kode} – ${k.nama}? Seluruh nilai matriks pada kriteria ini ikut terhapus.`)) return;
    setBusy(true);
    try {
      await apiFetch(`/api/kriteria/${k.id}`, { method: "DELETE" });
      setNotice({ tone: "success", title: `Kriteria ${k.kode} dihapus. Periksa kembali total bobot.` });
      if (editingId === k.id) setEditingId(null);
      await load();
    } catch (err) {
      const e = errorText(err);
      setNotice({ tone: "error", title: e.message, details: e.details });
    } finally {
      setBusy(false);
    }
  }

  async function onNormalize() {
    setBusy(true);
    try {
      const res = await apiFetch<{ totalSebelum: number }>("/api/kriteria/normalisasi", { method: "POST" });
      setNotice({ tone: "success", title: `Bobot dinormalisasi: total ${pct(res.totalSebelum)} → 100%.` });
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
          <h1 className="text-2xl font-semibold tracking-tight">Kriteria &amp; Bobot</h1>
          <p className="text-sm text-slate-500">Kelola kriteria penilaian. Total bobot wajib tepat 1,0 (100%) sebelum perhitungan.</p>
        </div>
        <button className={btnPrimary} onClick={startNew} disabled={busy}>
          <Plus className="size-4" aria-hidden /> Tambah Kriteria
        </button>
      </header>

      {/* Indikator total bobot */}
      <div className={`rounded-xl border p-4 ${valid ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"}`}>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-slate-700">Total bobot</p>
            <p className={`text-2xl font-semibold tabular-nums ${valid ? "text-emerald-700" : "text-amber-700"}`}>
              {loading ? "…" : pct(total)}
            </p>
            <p className="text-xs text-slate-600">
              {loading
                ? "Memuat…"
                : valid
                  ? "Valid — total bobot = 1,0."
                  : rows.length === 0
                    ? "Belum ada kriteria."
                    : `Tidak valid — selisih ${pct(total - 1)} dari 100%. Perhitungan SPK akan ditolak.`}
            </p>
          </div>
          <button className={btnSecondary} onClick={onNormalize} disabled={busy || loading || valid || rows.length === 0}>
            <Scale className="size-4" aria-hidden /> Normalisasi Bobot Otomatis
          </button>
        </div>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-white" aria-hidden>
          <div
            className={`h-full ${valid ? "bg-emerald-500" : total > 1 ? "bg-red-500" : "bg-amber-500"}`}
            style={{ width: `${Math.min(total, 1) * 100}%` }}
          />
        </div>
      </div>

      {notice && <Alert tone={notice.tone} title={notice.title} details={notice.details} />}

      {editingId !== null && (
        <form onSubmit={onSubmit} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">{editingId === "new" ? "Tambah Kriteria" : `Ubah Kriteria ${form.kode}`}</h2>
            <button type="button" className={btnIcon} onClick={() => setEditingId(null)} aria-label="Tutup form">
              <X className="size-4" />
            </button>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <label className="text-sm lg:col-span-1">
              <span className="font-medium text-slate-700">Kode</span>
              <input className={`${inputCls} mt-1`} value={form.kode} onChange={(e) => setForm({ ...form, kode: e.target.value })} required pattern="[Cc][0-9]+" title="Format C1, C2, …" />
            </label>
            <label className="text-sm lg:col-span-2">
              <span className="font-medium text-slate-700">Nama Kriteria</span>
              <input className={`${inputCls} mt-1`} value={form.nama} onChange={(e) => setForm({ ...form, nama: e.target.value })} required maxLength={100} />
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Bobot (0–1)</span>
              <input className={`${inputCls} mt-1 tabular-nums`} inputMode="decimal" placeholder="0.25" value={form.bobot} onChange={(e) => setForm({ ...form, bobot: e.target.value })} required />
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Jenis</span>
              <select className={`${inputCls} mt-1`} value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value as FormState["jenis"] })}>
                <option value="benefit">Benefit (makin besar makin baik)</option>
                <option value="cost">Cost (makin kecil makin baik)</option>
              </select>
            </label>
            <label className="text-sm">
              <span className="font-medium text-slate-700">Urutan</span>
              <input type="number" min={1} step={1} className={`${inputCls} mt-1`} value={form.urutan} onChange={(e) => setForm({ ...form, urutan: e.target.value })} required />
            </label>
            <label className="text-sm sm:col-span-2 lg:col-span-2">
              <span className="font-medium text-slate-700">Satuan / Keterangan</span>
              <input className={`${inputCls} mt-1`} placeholder="Rp, km, Skor 1-5" value={form.satuan} onChange={(e) => setForm({ ...form, satuan: e.target.value })} required maxLength={50} />
            </label>
          </div>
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

      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-slate-200 bg-slate-50">
            <tr>
              <th className={thCls}>Urutan</th>
              <th className={thCls}>Kode</th>
              <th className={thCls}>Nama</th>
              <th className={thCls}>Jenis</th>
              <th className={thCls}>Satuan</th>
              <th className={`${thCls} text-right`}>Bobot</th>
              <th className={`${thCls} text-right`}>Bobot (%)</th>
              {!valid && rows.length > 0 && <th className={`${thCls} text-right`}>Setelah Normalisasi</th>}
              <th className={`${thCls} text-right`}>Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading && (
              <tr>
                <td className={`${tdCls} text-slate-500`} colSpan={9}>Memuat data…</td>
              </tr>
            )}
            {!loading && rows.length === 0 && (
              <tr>
                <td className={`${tdCls} text-slate-500`} colSpan={9}>Belum ada kriteria.</td>
              </tr>
            )}
            {rows.map((k, i) => (
              <tr key={k.id} className={editingId === k.id ? "bg-emerald-50/50" : undefined}>
                <td className={`${tdCls} tabular-nums text-slate-500`}>{k.urutan}</td>
                <td className={`${tdCls} font-mono font-medium`}>{k.kode}</td>
                <td className={tdCls}>{k.nama}</td>
                <td className={tdCls}>
                  <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${k.jenis === "benefit" ? "bg-sky-100 text-sky-800" : "bg-rose-100 text-rose-800"}`}>
                    {k.jenis}
                  </span>
                </td>
                <td className={`${tdCls} text-slate-600`}>{k.satuan}</td>
                <td className={`${tdCls} text-right font-mono tabular-nums`}>{k.bobot}</td>
                <td className={`${tdCls} text-right tabular-nums`}>{pct(k.bobot)}</td>
                {!valid && rows.length > 0 && <td className={`${tdCls} text-right tabular-nums text-slate-500`}>{pct(preview[i])}</td>}
                <td className={`${tdCls} text-right`}>
                  <div className="flex justify-end gap-1">
                    <button className={btnIcon} onClick={() => startEdit(k)} disabled={busy} aria-label={`Ubah ${k.kode}`}>
                      <Pencil className="size-4" />
                    </button>
                    <button className={`${btnIcon} hover:text-red-600`} onClick={() => onDelete(k)} disabled={busy} aria-label={`Hapus ${k.kode}`}>
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
