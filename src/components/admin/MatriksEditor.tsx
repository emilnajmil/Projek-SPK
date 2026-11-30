"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { FileUp, RotateCcw, Save, Upload, X } from "lucide-react";
import { Alert } from "@/components/Alert";
import { apiFetch, errorText } from "@/lib/client-api";
import { parsePositiveNumber } from "@/lib/validation";
import { buildMapping, toPayload, type ImportMapping, type ImportRowPayload } from "@/lib/import-matriks";
import { btnPrimary, btnSecondary, thCls } from "./ui";

interface Kriteria {
  id: number;
  kode: string;
  nama: string;
  jenis: "benefit" | "cost";
  satuan: string;
}
interface Alternatif {
  id: number;
  kode: string;
  nama: string;
  kabupaten: string;
}
interface MatriksResponse {
  kriteria: Kriteria[];
  alternatif: Alternatif[];
  nilai: { alternatifId: number; kriteriaId: number; nilai: number }[];
}
type Notice = { tone: "error" | "success" | "warning"; title: string; details?: string[] } | null;

const key = (a: number, k: number) => `${a}:${k}`;

export function MatriksEditor() {
  const [data, setData] = useState<MatriksResponse | null>(null);
  const [original, setOriginal] = useState<Record<string, string>>({});
  const [values, setValues] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<Notice>(null);
  const [showImport, setShowImport] = useState(false);

  const apply = useCallback((res: MatriksResponse) => {
    const map: Record<string, string> = {};
    for (const v of res.nilai) map[key(v.alternatifId, v.kriteriaId)] = String(v.nilai);
    setData(res);
    setOriginal(map);
    setValues(map);
  }, []);

  const fail = useCallback((err: unknown) => {
    const e = errorText(err);
    setNotice({ tone: "error", title: e.message, details: e.details });
  }, []);

  /** Muat ulang data (dipanggil dari event handler setelah mutasi). */
  const load = useCallback(async () => {
    try {
      apply(await apiFetch<MatriksResponse>("/api/matriks"));
    } catch (err) {
      fail(err);
    } finally {
      setLoading(false);
    }
  }, [apply, fail]);

  // Muat awal: setState hanya di callback promise (bukan sinkron di body effect).
  useEffect(() => {
    let active = true;
    apiFetch<MatriksResponse>("/api/matriks")
      .then((res) => active && apply(res))
      .catch((err) => active && fail(err))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [apply, fail]);

  const stats = useMemo(() => {
    const dirty: string[] = [];
    const invalid: string[] = [];
    let kosong = 0;
    if (data) {
      for (const a of data.alternatif) {
        for (const k of data.kriteria) {
          const id = key(a.id, k.id);
          const v = values[id] ?? "";
          if (v !== (original[id] ?? "")) dirty.push(id);
          if (v.trim() === "") kosong++;
          else if (parsePositiveNumber(v) === null) invalid.push(`${a.kode} × ${k.kode}: "${v}"`);
        }
      }
    }
    return { dirty, invalid, kosong };
  }, [data, values, original]);

  async function onSave() {
    if (!data) return;
    const dirtyFilled = stats.dirty.filter((id) => (values[id] ?? "").trim() !== "");
    const invalidDirty = dirtyFilled.filter((id) => parsePositiveNumber(values[id]) === null);
    if (invalidDirty.length) {
      setNotice({ tone: "error", title: "Perbaiki sel bertanda merah: nilai wajib angka positif (> 0).", details: stats.invalid });
      return;
    }
    const cleared = stats.dirty.length - dirtyFilled.length;
    if (dirtyFilled.length === 0) {
      setNotice({ tone: "warning", title: "Sel yang dikosongkan tidak disimpan. Nilai matriks wajib angka > 0." });
      return;
    }
    setSaving(true);
    try {
      const updates = dirtyFilled.map((id) => {
        const [alternatifId, kriteriaId] = id.split(":").map(Number);
        return { alternatifId, kriteriaId, nilai: parsePositiveNumber(values[id]) };
      });
      const res = await apiFetch<{ disimpan: number }>("/api/matriks", { method: "PUT", json: { updates } });
      setNotice({
        tone: "success",
        title: `${res.disimpan} nilai disimpan.${cleared ? ` ${cleared} sel kosong diabaikan (nilai lama dipertahankan).` : ""}`,
      });
      await load();
    } catch (err) {
      const e = errorText(err);
      setNotice({ tone: "error", title: e.message, details: e.details });
    } finally {
      setSaving(false);
    }
  }

  const hasChanges = stats.dirty.length > 0;

  return (
    <section className="space-y-5">
      <header className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Matriks Penilaian (X)</h1>
          <p className="text-sm text-slate-500">
            Nilai mentah x<sub>ij</sub> setiap destinasi terhadap setiap kriteria. Semua nilai wajib angka positif (&gt; 0).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={btnSecondary} onClick={() => setShowImport((s) => !s)} disabled={loading}>
            <FileUp className="size-4" aria-hidden /> Impor CSV/Excel
          </button>
          <button className={btnSecondary} onClick={() => setValues(original)} disabled={!hasChanges || saving}>
            <RotateCcw className="size-4" aria-hidden /> Batalkan Perubahan
          </button>
          <button className={btnPrimary} onClick={onSave} disabled={!hasChanges || saving}>
            <Save className="size-4" aria-hidden /> {saving ? "Menyimpan…" : `Simpan${hasChanges ? ` (${stats.dirty.length})` : ""}`}
          </button>
        </div>
      </header>

      {notice && <Alert tone={notice.tone} title={notice.title} details={notice.details} />}

      {showImport && data && (
        <ImportPanel
          kriteria={data.kriteria}
          onClose={() => setShowImport(false)}
          onDone={async (msg) => {
            setNotice({ tone: "success", title: msg });
            setShowImport(false);
            setLoading(true);
            await load();
          }}
        />
      )}

      {data && (
        <div className="flex flex-wrap gap-2 text-xs">
          <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-700">
            {data.alternatif.length} alternatif × {data.kriteria.length} kriteria
          </span>
          <span className={`rounded-full px-2.5 py-1 ${stats.kosong ? "bg-amber-100 text-amber-900" : "bg-emerald-100 text-emerald-800"}`}>
            {stats.kosong ? `${stats.kosong} sel kosong` : "Semua sel terisi"}
          </span>
          {stats.invalid.length > 0 && <span className="rounded-full bg-red-100 px-2.5 py-1 text-red-800">{stats.invalid.length} sel tidak valid</span>}
          {hasChanges && <span className="rounded-full bg-sky-100 px-2.5 py-1 text-sky-800">{stats.dirty.length} perubahan belum disimpan</span>}
        </div>
      )}

      <div className="max-h-[70vh] overflow-auto rounded-xl border border-slate-200 bg-white">
        {loading && <p className="p-4 text-sm text-slate-500">Memuat matriks…</p>}
        {!loading && data && (data.kriteria.length === 0 || data.alternatif.length === 0) && (
          <p className="p-4 text-sm text-slate-500">Tambahkan kriteria dan destinasi terlebih dahulu, atau gunakan impor CSV/Excel.</p>
        )}
        {!loading && data && data.kriteria.length > 0 && data.alternatif.length > 0 && (
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr>
                <th className={`${thCls} sticky left-0 top-0 z-20 min-w-56 border-b border-slate-200 bg-slate-50`}>Alternatif</th>
                {data.kriteria.map((k) => (
                  <th key={k.id} className={`${thCls} sticky top-0 z-10 min-w-32 border-b border-slate-200 bg-slate-50 text-right normal-case`}>
                    <div className="font-mono text-slate-800">{k.kode}</div>
                    <div className="font-normal tracking-normal text-slate-500">{k.nama}</div>
                    <div className="font-normal tracking-normal text-slate-400">
                      {k.satuan} · {k.jenis}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.alternatif.map((a) => (
                <tr key={a.id} className="group">
                  <th scope="row" className="sticky left-0 z-10 border-b border-slate-100 bg-white px-3 py-1.5 text-left font-normal group-hover:bg-slate-50">
                    <span className="font-mono font-medium">{a.kode}</span> <span className="text-slate-700">{a.nama}</span>
                    <div className="text-xs text-slate-400">{a.kabupaten}</div>
                  </th>
                  {data.kriteria.map((k) => {
                    const id = key(a.id, k.id);
                    const v = values[id] ?? "";
                    const isDirty = v !== (original[id] ?? "");
                    const isEmpty = v.trim() === "";
                    const isInvalid = !isEmpty && parsePositiveNumber(v) === null;
                    const tone = isInvalid
                      ? "border-red-400 bg-red-50 text-red-800"
                      : isEmpty
                        ? "border-amber-300 bg-amber-50"
                        : isDirty
                          ? "border-sky-400 bg-sky-50"
                          : "border-transparent bg-transparent hover:border-slate-300";
                    return (
                      <td key={k.id} className="border-b border-slate-100 px-1.5 py-1 group-hover:bg-slate-50">
                        <input
                          aria-label={`Nilai ${a.kode} pada ${k.kode}`}
                          aria-invalid={isInvalid || isEmpty}
                          inputMode="decimal"
                          className={`w-full rounded-md border px-2 py-1 text-right font-mono tabular-nums outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100 ${tone}`}
                          value={v}
                          placeholder="kosong"
                          onChange={(e) => setValues((prev) => ({ ...prev, [id]: e.target.value }))}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p className="text-xs text-slate-500">
        Keterangan warna: <span className="rounded bg-sky-50 px-1 ring-1 ring-sky-400">diubah</span>{" "}
        <span className="rounded bg-amber-50 px-1 ring-1 ring-amber-300">kosong</span>{" "}
        <span className="rounded bg-red-50 px-1 ring-1 ring-red-400">tidak valid</span>. Desimal boleh memakai titik atau koma.
      </p>
    </section>
  );
}

function ImportPanel({
  kriteria,
  onClose,
  onDone,
}: {
  kriteria: Kriteria[];
  onClose: () => void;
  onDone: (message: string) => Promise<void>;
}) {
  const [fileName, setFileName] = useState("");
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<ImportMapping | null>(null);
  const [withMeta, setWithMeta] = useState(true);
  const [error, setError] = useState<{ message: string; details: string[] } | null>(null);
  const [busy, setBusy] = useState(false);

  const payload: ImportRowPayload[] = useMemo(
    () => (mapping ? toPayload(rows, mapping, withMeta) : []),
    [rows, mapping, withMeta],
  );
  const clientErrors = useMemo(() => {
    const errs: string[] = [];
    payload.forEach((p) => {
      for (const [k, v] of Object.entries(p.nilai)) {
        if (parsePositiveNumber(v) === null) errs.push(`${p.kode} × ${k}: "${String(v)}" bukan angka positif.`);
      }
    });
    return errs;
  }, [payload]);

  async function onFile(file: File) {
    setError(null);
    setFileName(file.name);
    setBusy(true);
    try {
      const XLSX = await import("xlsx");
      const isCsv = /\.csv$/i.test(file.name) || file.type === "text/csv";
      const wb = isCsv
        ? XLSX.read(await file.text(), { type: "string", raw: false })
        : XLSX.read(await file.arrayBuffer(), { type: "array" });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      if (!sheet) throw new Error("File tidak memiliki sheet.");
      const parsed = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: "", raw: true });
      if (parsed.length === 0) throw new Error("File tidak berisi baris data.");
      const m = buildMapping(Object.keys(parsed[0]), kriteria.map((k) => k.kode));
      if (!m.kode) throw new Error("Kolom 'kode' (kode alternatif) tidak ditemukan di header.");
      if (Object.keys(m.kriteria).length === 0 && Object.keys(m.meta).length === 0) {
        throw new Error(`Tidak ada kolom kriteria yang dikenali. Gunakan header ${kriteria.map((k) => k.kode).join(", ")} (boleh dengan akhiran, mis. C1_harga_tiket).`);
      }
      setRows(parsed);
      setMapping(m);
    } catch (err) {
      setRows([]);
      setMapping(null);
      setError({ message: err instanceof Error ? err.message : "Gagal membaca file.", details: [] });
    } finally {
      setBusy(false);
    }
  }

  async function onApply() {
    setBusy(true);
    setError(null);
    try {
      const res = await apiFetch<{ baris: number; alternatifDibuat: number; alternatifDiperbarui: number; nilaiDisimpan: number }>(
        "/api/matriks/import",
        { method: "POST", json: { rows: payload } },
      );
      await onDone(
        `Impor berhasil: ${res.baris} baris, ${res.nilaiDisimpan} nilai disimpan, ${res.alternatifDibuat} destinasi baru, ${res.alternatifDiperbarui} destinasi diperbarui.`,
      );
    } catch (err) {
      setError(errorText(err));
      setBusy(false);
    }
  }

  const missingKriteria = mapping ? kriteria.filter((k) => !mapping.kriteria[k.kode.toUpperCase()]).map((k) => k.kode) : [];

  return (
    <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Impor dari CSV / Excel</h2>
          <p className="text-xs text-slate-500">
            Header wajib: <code>kode</code>. Kolom kriteria: {kriteria.map((k) => k.kode).join(", ")} (boleh berakhiran, mis.{" "}
            <code>C1_harga_tiket</code>). Opsional: <code>nama</code>, <code>kabupaten</code>, <code>kategori</code>, <code>sumber_url</code>.
            Format <code>data/destinasi_kedu.csv</code> langsung didukung.
          </p>
        </div>
        <button className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100" onClick={onClose} aria-label="Tutup impor">
          <X className="size-4" />
        </button>
      </div>

      <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-slate-300 px-4 py-3 text-sm hover:bg-slate-50">
        <Upload className="size-4 text-slate-500" aria-hidden />
        <span className="text-slate-700">{fileName || "Pilih file .csv, .xlsx, atau .xls"}</span>
        <input
          type="file"
          accept=".csv,.xlsx,.xls,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
          className="sr-only"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void onFile(f);
            e.target.value = "";
          }}
        />
      </label>

      {error && <Alert tone="error" title={error.message} details={error.details} />}

      {mapping && (
        <div className="space-y-3 text-sm">
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Baris terbaca</p>
              <p className="text-lg font-semibold">{payload.length}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Kolom kriteria dikenali</p>
              <p className="font-mono text-xs">
                {Object.entries(mapping.kriteria).map(([k, h]) => `${k} ← ${h}`).join(", ") || "—"}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-xs text-slate-500">Kolom diabaikan</p>
              <p className="font-mono text-xs">{mapping.diabaikan.join(", ") || "—"}</p>
            </div>
          </div>

          {missingKriteria.length > 0 && (
            <Alert tone="warning" title={`Kriteria tanpa kolom di file (nilainya tidak berubah): ${missingKriteria.join(", ")}`} />
          )}
          {clientErrors.length > 0 && (
            <Alert tone="error" title={`${clientErrors.length} nilai bukan angka positif. Perbaiki file sebelum impor.`} details={clientErrors.slice(0, 50)} />
          )}

          <label className="flex items-center gap-2">
            <input type="checkbox" checked={withMeta} onChange={(e) => setWithMeta(e.target.checked)} />
            <span>
              Buat/perbarui data destinasi dari kolom nama, kabupaten, kategori, sumber
              {Object.keys(mapping.meta).length === 0 && <span className="text-slate-400"> (kolom tidak ditemukan)</span>}
            </span>
          </label>

          <div className="overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full text-xs">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-2 py-1.5 text-left">Kode</th>
                  {withMeta && <th className="px-2 py-1.5 text-left">Nama</th>}
                  {Object.keys(mapping.kriteria).map((k) => (
                    <th key={k} className="px-2 py-1.5 text-right font-mono">
                      {k}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payload.slice(0, 5).map((p) => (
                  <tr key={p.kode}>
                    <td className="px-2 py-1 font-mono">{p.kode}</td>
                    {withMeta && <td className="px-2 py-1">{p.nama ?? "—"}</td>}
                    {Object.keys(mapping.kriteria).map((k) => (
                      <td key={k} className={`px-2 py-1 text-right font-mono ${parsePositiveNumber(p.nilai[k]) === null ? "text-red-600" : ""}`}>
                        {String(p.nilai[k])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            {payload.length > 5 && <p className="px-2 py-1 text-xs text-slate-500">… dan {payload.length - 5} baris lainnya.</p>}
          </div>

          <div className="flex gap-2">
            <button className={btnPrimary} onClick={onApply} disabled={busy || payload.length === 0 || clientErrors.length > 0}>
              {busy ? "Mengimpor…" : `Impor ${payload.length} baris`}
            </button>
            <button className={btnSecondary} onClick={onClose} disabled={busy}>
              Batal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
