"use client";

/**
 * Ekspor laporan SPK (FR-11):
 *  - Excel (.xlsx) multi-sheet: Data, SAW, TOPSIS, Perbandingan (+ Sensitivitas bila tersedia).
 *    Sel berisi angka presisi penuh agar bisa diverifikasi ulang dengan rumus Excel.
 *  - PDF siap cetak (A4 landscape): bobot, metrik perbandingan, Top-5, tabel peringkat, ringkasan sensitivitas.
 * Library dimuat dinamis saat tombol diklik agar tidak membebani halaman.
 */
import type { HitungResponse, SensitivitasResponse } from "@/lib/spk-api-types";

const JUDUL = "SPK Pemilihan Destinasi Wisata Eks-Karesidenan Kedu";
const SUBJUDUL = "Perbandingan Metode SAW dan TOPSIS";

function tanggalFile(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function tanggalTeks(): string {
  return new Date().toLocaleString("id-ID", { dateStyle: "long", timeStyle: "short" });
}

type Cell = string | number | null;

// ─────────────────────────────── Excel ───────────────────────────────

export async function exportExcel(h: HitungResponse, sens?: SensitivitasResponse | null): Promise<void> {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  const kode = h.kriteria.map((k) => k.kode);
  const alt = h.alternatif;

  const sheet = (rows: Cell[][], widths: number[]) => {
    const ws = XLSX.utils.aoa_to_sheet(rows);
    ws["!cols"] = widths.map((wch) => ({ wch }));
    return ws;
  };

  // Sheet 1: Data
  const data: Cell[][] = [
    [JUDUL],
    [SUBJUDUL],
    [`Diekspor: ${tanggalTeks()}`],
    [h.bobotKustom ? "Bobot: SIMULASI (tidak disimpan ke database)" : "Bobot: master (database)"],
    [],
    ["KRITERIA"],
    ["Kode", "Nama", "Jenis", "Satuan", "Bobot (w)", "Bobot master"],
    ...h.kriteria.map((k): Cell[] => [k.kode, k.nama ?? "", k.jenis, "", k.bobot, k.bobotMaster]),
    ["Total", "", "", "", h.bobot.reduce((s, w) => s + w, 0), h.kriteria.reduce((s, k) => s + k.bobotMaster, 0)],
    [],
    ["MATRIKS KEPUTUSAN X"],
    ["Kode", "Nama", "Kabupaten/Kota", "Kategori", ...kode],
    ...alt.map((a, i): Cell[] => [a.kode, a.nama ?? "", a.kabupaten ?? "", a.kategori ?? "", ...h.saw.X[i]]),
  ];
  XLSX.utils.book_append_sheet(wb, sheet(data, [8, 34, 18, 12, ...kode.map(() => 14)]), "Data");

  // Sheet 2: SAW
  const saw: Cell[][] = [
    ["METODE SAW"],
    ["Benefit: r = x / max(x); Cost: r = min(x) / x; V = Sum(w * r)"],
    [],
    ["", "Jenis", ...h.saw.jenis],
    ["", "Bobot", ...h.saw.bobot],
    ["", "Max", ...h.saw.max],
    ["", "Min", ...h.saw.min],
    [],
    ["MATRIKS NORMALISASI R & NILAI PREFERENSI"],
    ["Kode", "Nama", ...kode.map((k) => `r ${k}`), "V", "Rank"],
    ...alt.map((a, i): Cell[] => [a.kode, a.nama ?? "", ...h.saw.R[i], h.saw.V[i], h.saw.rank[i]]),
    [],
    ["MATRIKS TERBOBOT w*r"],
    ["Kode", "Nama", ...kode.map((k) => `w*r ${k}`)],
    ...alt.map((a, i): Cell[] => [a.kode, a.nama ?? "", ...h.saw.WR[i]]),
  ];
  XLSX.utils.book_append_sheet(wb, sheet(saw, [8, 34, ...kode.map(() => 14), 14, 8]), "SAW");

  // Sheet 3: TOPSIS
  const t = h.topsis;
  const topsis: Cell[][] = [
    ["METODE TOPSIS (Hwang & Yoon, 1981)"],
    ["r = x / sqrt(Sum x^2); y = w * r; V = D- / (D+ + D-)"],
    [],
    ["", "Jenis", ...t.jenis],
    ["", "Bobot", ...t.bobot],
    ["", "sqrt(Sum x^2)", ...t.pembagi],
    [],
    ["MATRIKS NORMALISASI R"],
    ["Kode", "Nama", ...kode],
    ...alt.map((a, i): Cell[] => [a.kode, a.nama ?? "", ...t.R[i]]),
    [],
    ["MATRIKS TERBOBOT Y"],
    ["Kode", "Nama", ...kode],
    ...alt.map((a, i): Cell[] => [a.kode, a.nama ?? "", ...t.Y[i]]),
    ["", "A+ (ideal positif)", ...t.idealPositif],
    ["", "A- (ideal negatif)", ...t.idealNegatif],
    [],
    ["JARAK & PREFERENSI"],
    ["Kode", "Nama", "D+", "D-", "V", "Rank"],
    ...alt.map((a, i): Cell[] => [a.kode, a.nama ?? "", t.dPlus[i], t.dMinus[i], t.V[i], t.rank[i]]),
  ];
  XLSX.utils.book_append_sheet(wb, sheet(topsis, [8, 34, ...kode.map(() => 14)]), "TOPSIS");

  // Sheet 4: Perbandingan
  const p = h.perbandingan;
  const cmp: Cell[][] = [
    ["PERBANDINGAN SAW vs TOPSIS"],
    [],
    ["Korelasi Spearman (rho)", p.spearmanRho],
    ["Metode rho", p.metodeRho],
    ["Interpretasi", p.interpretasi],
    ["Sum d^2", p.sumD2],
    [`Irisan Top-${p.topN}`, p.irisanTop.jumlah, `${p.irisanTop.persen}%`, p.irisanTop.kode.join(", ")],
    ["Peringkat identik", p.rankIdentik.jumlah, `${p.rankIdentik.persen.toFixed(2)}%`, p.rankIdentik.kode.join(", ")],
    [`Top-${p.topN} SAW`, p.topSaw.join(", ")],
    [`Top-${p.topN} TOPSIS`, p.topTopsis.join(", ")],
    [],
    ["Kode", "Nama", "V SAW", "Rank SAW", "V TOPSIS", "Rank TOPSIS", "d", "d^2"],
    ...p.baris.map((b): Cell[] => [b.kode, b.nama ?? "", b.vSaw, b.rankSaw, b.vTopsis, b.rankTopsis, b.d, b.d2]),
  ];
  XLSX.utils.book_append_sheet(wb, sheet(cmp, [24, 34, 14, 10, 14, 12, 6, 6]), "Perbandingan");

  // Sheet 5 (opsional): Sensitivitas
  if (sens) {
    const rows: Cell[][] = [
      ["UJI SENSITIVITAS BOBOT (perubahan relatif + normalisasi ulang)"],
      [],
      ["Skenario", "Kriteria", "Delta", ...sens.kriteria.map((k) => `w'' ${k.kode}`), "Top-1 SAW", "Top-1 TOPSIS", "rho SAW vs TOPSIS", "Irisan Top-5", "rho SAW vs dasar", "rho TOPSIS vs dasar", "Top-5 SAW", "Top-5 TOPSIS"],
      ...[sens.dasar, ...sens.skenario].map((s): Cell[] => [
        s.nama,
        s.kriteria ?? "-",
        s.delta,
        ...s.bobot,
        s.top1Saw,
        s.top1Topsis,
        s.spearmanSawVsTopsis,
        s.irisanTop5SawVsTopsis,
        s.spearmanSawVsDasar,
        s.spearmanTopsisVsDasar,
        s.top5Saw.join(", "),
        s.top5Topsis.join(", "),
      ]),
    ];
    XLSX.utils.book_append_sheet(wb, sheet(rows, [26, 9, 7, ...sens.kriteria.map(() => 10), 10, 12, 16, 11, 15, 17, 26, 26]), "Sensitivitas");
  }

  XLSX.writeFile(wb, `laporan-spk-wisata-kedu-${tanggalFile()}.xlsx`, { compression: true });
}

// ─────────────────────────────── PDF ───────────────────────────────

/** Font standar jsPDF hanya mendukung WinAnsi; ganti simbol non-WinAnsi agar tidak tampil rusak. */
const ascii = (s: string) => s.replace(/ρ/g, "rho").replace(/Σ/g, "Sum").replace(/[−–]/g, "-").replace(/×/g, "x");
const n4 = (x: number | null) => (x === null ? "-" : x.toLocaleString("id-ID", { minimumFractionDigits: 4, maximumFractionDigits: 4 }));
const n6 = (x: number) => x.toLocaleString("id-ID", { minimumFractionDigits: 6, maximumFractionDigits: 6 });

export async function exportPdf(h: HitungResponse, sens?: SensitivitasResponse | null): Promise<void> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const M = 14;
  const lastY = () => (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? M;
  const head = { fillColor: [30, 41, 59] as [number, number, number], textColor: 255, fontStyle: "bold" as const };
  const p = h.perbandingan;

  // Judul
  doc.setFont("helvetica", "bold").setFontSize(15).text(JUDUL, M, 16);
  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(80);
  doc.text(`${SUBJUDUL}  |  Dicetak: ${tanggalTeks()}  |  ${h.alternatif.length} alternatif x ${h.kriteria.length} kriteria`, M, 22);
  if (h.bobotKustom) doc.text("Catatan: memakai bobot SIMULASI (tidak disimpan ke database).", M, 27);
  doc.setTextColor(0);

  // Bobot kriteria
  autoTable(doc, {
    startY: h.bobotKustom ? 31 : 27,
    head: [["Kode", "Kriteria", "Jenis", "Bobot (w)", "Persen"]],
    body: h.kriteria.map((k) => [k.kode, ascii(k.nama ?? ""), k.jenis, n4(k.bobot), `${(k.bobot * 100).toLocaleString("id-ID", { maximumFractionDigits: 2 })}%`]),
    theme: "grid",
    headStyles: head,
    styles: { fontSize: 9, cellPadding: 1.6 },
    margin: { left: M, right: W / 2 + 4 },
    tableWidth: W / 2 - M - 4,
  });
  const yBobot = lastY();

  // Metrik perbandingan (kolom kanan)
  autoTable(doc, {
    startY: h.bobotKustom ? 31 : 27,
    head: [["Metrik perbandingan", "Nilai"]],
    body: [
      ["Korelasi Spearman (rho)", n4(p.spearmanRho)],
      ["Interpretasi", ascii(p.interpretasi)],
      ["Metode perhitungan rho", p.metodeRho],
      ["Sum d^2", String(p.sumD2)],
      [`Irisan Top-${p.topN}`, `${p.irisanTop.jumlah} dari ${p.topN} (${p.irisanTop.persen.toLocaleString("id-ID")}%)`],
      ["Peringkat identik", `${p.rankIdentik.jumlah} dari ${p.m} destinasi`],
    ],
    theme: "grid",
    headStyles: head,
    styles: { fontSize: 9, cellPadding: 1.6 },
    margin: { left: W / 2 + 4, right: M },
  });

  // Top-5 berdampingan
  const N = p.topN;
  const bySaw = h.saw.urutan.slice(0, N);
  const byTopsis = h.topsis.urutan.slice(0, N);
  autoTable(doc, {
    startY: Math.max(yBobot, lastY()) + 6,
    head: [["#", "Top SAW", "V SAW", "Top TOPSIS", "V TOPSIS"]],
    body: Array.from({ length: N }, (_, i) => [
      String(i + 1),
      `${bySaw[i].kode} - ${ascii(bySaw[i].nama ?? "")}`,
      n6(bySaw[i].nilai),
      `${byTopsis[i].kode} - ${ascii(byTopsis[i].nama ?? "")}`,
      n6(byTopsis[i].nilai),
    ]),
    theme: "grid",
    headStyles: head,
    styles: { fontSize: 9, cellPadding: 1.6 },
    columnStyles: { 0: { cellWidth: 8, halign: "center" }, 2: { halign: "right" }, 4: { halign: "right" } },
    margin: { left: M, right: M },
  });

  // Tabel peringkat lengkap
  doc.addPage();
  doc.setFont("helvetica", "bold").setFontSize(12).text("Tabel Perbandingan Peringkat SAW vs TOPSIS", M, 16);
  autoTable(doc, {
    startY: 20,
    head: [["Kode", "Destinasi", "Kabupaten/Kota", "V SAW", "Rank SAW", "V TOPSIS", "Rank TOPSIS", "d", "d^2"]],
    body: [...p.baris]
      .sort((a, b) => a.rankSaw - b.rankSaw || a.index - b.index)
      .map((b) => [
        b.kode,
        ascii(b.nama ?? ""),
        h.alternatif[b.index].kabupaten ?? "",
        n6(b.vSaw),
        String(b.rankSaw),
        n6(b.vTopsis),
        String(b.rankTopsis),
        String(b.d),
        String(b.d2),
      ]),
    foot: [["", "", "", "", "", "", "Sum d^2", "", String(p.sumD2)]],
    theme: "striped",
    headStyles: head,
    footStyles: { fillColor: [241, 245, 249], textColor: 20, fontStyle: "bold" },
    styles: { fontSize: 8.5, cellPadding: 1.4 },
    columnStyles: { 3: { halign: "right" }, 4: { halign: "center" }, 5: { halign: "right" }, 6: { halign: "center" }, 7: { halign: "center" }, 8: { halign: "center" } },
    margin: { left: M, right: M },
  });

  // Ringkasan sensitivitas
  if (sens) {
    doc.addPage();
    doc.setFont("helvetica", "bold").setFontSize(12).text("Uji Sensitivitas Bobot (perubahan relatif +/-10% dan +/-20%, normalisasi ulang)", M, 16);
    autoTable(doc, {
      startY: 20,
      head: [["Skenario", ...sens.kriteria.map((k) => `w ${k.kode}`), "Top-1 SAW", "Top-1 TOPSIS", "rho SAW-TOPSIS", "Irisan Top-5", "rho SAW vs dasar", "rho TOPSIS vs dasar"]],
      body: [sens.dasar, ...sens.skenario].map((s) => [
        ascii(s.nama),
        ...s.bobot.map((w) => n4(w)),
        `${s.top1Saw}${s.top1SawBerubah ? " (berubah)" : ""}`,
        `${s.top1Topsis}${s.top1TopsisBerubah ? " (berubah)" : ""}`,
        n4(s.spearmanSawVsTopsis),
        String(s.irisanTop5SawVsTopsis),
        n4(s.spearmanSawVsDasar),
        n4(s.spearmanTopsisVsDasar),
      ]),
      theme: "striped",
      headStyles: head,
      styles: { fontSize: 7.5, cellPadding: 1.2 },
      margin: { left: M, right: M },
    });
  }

  // Nomor halaman
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(120);
    doc.text(`${JUDUL} - halaman ${i} dari ${pages}`, M, doc.internal.pageSize.getHeight() - 7);
  }

  doc.save(`laporan-spk-wisata-kedu-${tanggalFile()}.pdf`);
}
