/**
 * Seed data awal SPK Wisata Kedu.
 * - 1 akun admin default (password di-hash dengan bcryptjs)
 * - 5 kriteria C1–C5 sesuai .agent/CONTEXT.md (total bobot = 1.0)
 * - Alternatif & nilai matriks dari data/destinasi_kedu.csv
 *
 * Jalankan: npx prisma db seed  (idempoten: aman dijalankan ulang)
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { JenisKriteria, PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const CSV_PATH = path.join(process.cwd(), "data", "destinasi_kedu.csv");

const KRITERIA: {
  kode: string;
  nama: string;
  bobot: number;
  jenis: JenisKriteria;
  satuan: string;
  urutan: number;
  kolomCsv: string;
}[] = [
  { kode: "C1", nama: "Harga Tiket Masuk", bobot: 0.25, jenis: JenisKriteria.cost, satuan: "Rp", urutan: 1, kolomCsv: "C1_harga_tiket" },
  { kode: "C2", nama: "Rating Pengunjung", bobot: 0.25, jenis: JenisKriteria.benefit, satuan: "Skala 1-5", urutan: 2, kolomCsv: "C2_rating" },
  { kode: "C3", nama: "Jumlah Ulasan", bobot: 0.15, jenis: JenisKriteria.benefit, satuan: "Ulasan", urutan: 3, kolomCsv: "C3_jumlah_ulasan" },
  { kode: "C4", nama: "Kelengkapan Fasilitas", bobot: 0.2, jenis: JenisKriteria.benefit, satuan: "Skor 1-5", urutan: 4, kolomCsv: "C4_fasilitas" },
  { kode: "C5", nama: "Jarak Tempuh", bobot: 0.15, jenis: JenisKriteria.cost, satuan: "km", urutan: 5, kolomCsv: "C5_jarak_km" },
];

/** Parser CSV minimal (RFC 4180): mendukung field ber-tanda kutip, koma & kutip ganda di dalamnya. */
function parseCsv(text: string): Record<string, string>[] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const src = text.replace(/^﻿/, "");

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && src[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += ch;
    }
  }
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const [header, ...body] = rows.filter((r) => r.some((c) => c.trim() !== ""));
  return body.map((cells) => {
    if (cells.length !== header.length) {
      throw new Error(`Jumlah kolom tidak sesuai header (${cells.length} vs ${header.length}): ${cells[0]}`);
    }
    return Object.fromEntries(header.map((h, idx) => [h.trim(), cells[idx].trim()]));
  });
}

function parseNilai(raw: string, kode: string, kolom: string): number {
  const n = Number(raw);
  if (raw === "" || !Number.isFinite(n) || n <= 0) {
    throw new Error(`Nilai tidak valid di ${kode}.${kolom}: "${raw}" (wajib angka > 0)`);
  }
  return n;
}

async function seedAdmin() {
  const username = process.env.SEED_ADMIN_USERNAME ?? "admin";
  const password = process.env.SEED_ADMIN_PASSWORD ?? "admin123";
  const passwordHash = await bcrypt.hash(password, 10);

  await prisma.user.upsert({
    where: { username },
    update: { passwordHash },
    create: { username, passwordHash, namaLengkap: "Administrator", role: "ADMIN" },
  });
  console.log(`✔ Admin "${username}" siap`);
}

async function seedKriteria() {
  const total = KRITERIA.reduce((s, k) => s + k.bobot, 0);
  if (Math.abs(total - 1) > 1e-9) throw new Error(`Total bobot kriteria = ${total}, wajib 1.0`);

  for (const { kode, nama, bobot, jenis, satuan, urutan } of KRITERIA) {
    const k = { kode, nama, bobot, jenis, satuan, urutan };
    await prisma.kriteria.upsert({ where: { kode }, update: k, create: k });
  }
  console.log(`✔ ${KRITERIA.length} kriteria (total bobot = ${total})`);
}

async function seedAlternatifDanMatriks() {
  const rows = parseCsv(readFileSync(CSV_PATH, "utf8"));
  if (rows.length < 25 || rows.length > 30) {
    throw new Error(`Jumlah alternatif di CSV = ${rows.length}, harus 25–30`);
  }

  // Validasi seluruh baris dulu sebelum menulis ke database.
  const data = rows.map((r) => ({
    alternatif: {
      kode: r.kode,
      nama: r.nama,
      kabupaten: r.kabupaten,
      kategori: r.kategori,
      sumberUrl: r.sumber_url || null,
    },
    nilai: KRITERIA.map((k) => ({ kode: k.kode, nilai: parseNilai(r[k.kolomCsv], r.kode, k.kolomCsv) })),
  }));

  const kriteriaDb = await prisma.kriteria.findMany({ select: { id: true, kode: true } });
  const kriteriaId = new Map(kriteriaDb.map((k) => [k.kode, k.id]));

  await prisma.$transaction(async (tx) => {
    for (const d of data) {
      const alt = await tx.alternatif.upsert({
        where: { kode: d.alternatif.kode },
        update: d.alternatif,
        create: d.alternatif,
      });
      for (const v of d.nilai) {
        const kId = kriteriaId.get(v.kode)!;
        await tx.nilaiMatriks.upsert({
          where: { alternatifId_kriteriaId: { alternatifId: alt.id, kriteriaId: kId } },
          update: { nilai: v.nilai },
          create: { alternatifId: alt.id, kriteriaId: kId, nilai: v.nilai },
        });
      }
    }
  });
  console.log(`✔ ${data.length} alternatif & ${data.length * KRITERIA.length} nilai matriks`);
}

async function main() {
  await seedAdmin();
  await seedKriteria();
  await seedAlternatifDanMatriks();
}

main()
  .catch((e) => {
    console.error("✖ Seed gagal:", e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
