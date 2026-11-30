# Rencana Implementasi (PLAN.md)

**Proyek:** SPK Pemilihan Destinasi Wisata Eks-Karesidenan Kedu (SAW vs TOPSIS)  
**Tech Stack:** Next.js (App Router, TypeScript) · Tailwind CSS · Prisma ORM · MySQL  
**Pendekatan:** Pengerjaan bertahap (Fase 0 – Fase 4) untuk menjaga validitas data, akurasi perhitungan, dan meminimalkan bug.

---

## Fase 0: Pengumpulan & Validasi Dataset Wisata Kedu
**Tujuan:** Mengumpulkan 25–30 data destinasi wisata Eks-Karesidenan Kedu yang valid sesuai aturan pada `.agent/CONTEXT.md`.

- [ ] Kumpulkan daftar 25–30 destinasi unggulan secara proporsional dari Kab. Magelang, Kota Magelang, Kab. Wonosobo, Kab. Temanggung, Kab. Purworejo, dan Kab. Kebumen.
- [ ] Ambil dan verifikasi nilai `C1` (Harga Tiket), `C2` (Rating), `C3` (Jumlah Ulasan), `C4` (Skor Fasilitas 1–5), dan `C5` (Jarak dari Alun-Alun Kota Magelang) beserta `sumber_url`.
- [ ] Simpan dataset terverifikasi ke `data/destinasi_kedu.csv`.
- [ ] Buat perhitungan pembanding awal di Excel/Python untuk dijadikan *ground truth* pengujian unit test.
- **Kriteria Selesai:** Seluruh 25–30 baris data terisi angka valid ($x_{ij} > 0$) dengan `sumber_url` jelas dan disetujui pengguna.

---

## Fase 1: Setup Proyek & Migrasi Database MySQL
**Tujuan:** Menyiapkan fondasi proyek Next.js + TypeScript + Tailwind + Prisma + MySQL.

- [ ] Inisialisasi proyek Next.js (`npx create-next-app@latest` dengan App Router, TypeScript, Tailwind CSS).
- [ ] Instalasi dependensi utama: `prisma`, `@prisma/client`, `bcryptjs`, `recharts`, `xlsx`, `jspdf`, `jspdf-autotable`, `lucide-react`, `vitest`.
- [ ] Siapkan database MySQL lokal (`spk_wisata_kedu`) dan konfigurasi `.env` (`DATABASE_URL`).
- [ ] Konfigurasi `prisma/schema.prisma` (`provider = "mysql"`) dengan model `User`, `Kriteria`, `Alternatif`, `NilaiMatriks`, dan `HasilPerhitungan`.
- [ ] Jalankan migrasi awal (`npx prisma migrate dev --name init`).
- [ ] Buat `prisma/seed.ts` yang membaca `data/destinasi_kedu.csv`, membuat akun admin default, dan 5 kriteria awal (`C1`–`C5`) dengan total bobot = `1.0`.
- **Kriteria Selesai:** Server lokal berjalan (`npm run dev`), database MySQL terisi data awal, dan dapat dicek melalui Prisma Studio (`npx prisma studio`).

---

## Fase 2: Autentikasi & Fitur CRUD Master Data
**Tujuan:** Membangun sistem manajemen data untuk Admin beserta validasi input.

- [ ] Implementasi autentikasi Admin (`/login`, `/api/auth/login`, `/api/auth/logout`, middleware proteksi rute `/admin/*`).
- [ ] Halaman & API **CRUD Kriteria** (`/admin/kriteria`):
  - Form tambah/edit kriteria, jenis (`benefit`/`cost`), bobot.
  - Indikator visual total bobot (peringatan jika total $\ne 100\%$) + tombol "Normalisasi Bobot Otomatis".
- [ ] Halaman & API **CRUD Alternatif** (`/admin/alternatif`):
  - Form tambah/edit/hapus destinasi wisata (Kode, Nama, Kabupaten/Kota, Kategori, URL sumber).
- [ ] Halaman & API **Matriks Penilaian** (`/admin/matriks`):
  - Tabel matriks interaktif (Alternatif $\times$ Kriteria) untuk edit nilai langsung.
  - Validasi angka positif ($x_{ij} > 0$) dan fitur impor CSV/Excel.
- **Kriteria Selesai:** Admin dapat login dan mengelola seluruh kriteria, destinasi wisata, serta nilai matriks langsung ke MySQL.

---

## Fase 3: Implementasi Engine Perhitungan SPK & Unit Testing
**Tujuan:** Membangun modul matematika SAW, TOPSIS, Spearman $\rho$, dan Uji Sensitivitas yang **100% identik** dengan perhitungan manual.

- [ ] Buat modul `src/lib/spk/saw.ts` (normalisasi linear benefit/cost, preferensi $V_i$, ranking dengan penanganan *tie*).
- [ ] Buat modul `src/lib/spk/topsis.ts` (normalisasi vektor, matriks terbobot $Y$, solusi ideal $A^+/A^-$, jarak $D^+/D^-$, preferensi $V_i$, ranking).
- [ ] Buat modul `src/lib/spk/comparison.ts` (selisih rank $d$, $d^2$, Korelasi Spearman $\rho$, irisan Top-5, jumlah rank identik).
- [ ] Buat modul `src/lib/spk/sensitivity.ts` (perubahan bobot relatif $\pm 10\%$ & $\pm 20\%$ dengan normalisasi ulang otomatis).
- [ ] Tulis **Unit Test** (`src/lib/spk/__tests__/spk.test.ts`) menggunakan `vitest`:
  - Uji dengan dataset *ground truth* dari Fase 0.
  - Pastikan seluruh nilai $R$, $Y$, $A^+$, $A^-$, $D^+$, $D^-$, $V$, Ranking, dan $\rho$ cocok hingga toleransi $\le 10^{-6}$.
- **Kriteria Selesai:** `npx vitest run` lulus 100% tanpa error.

---

## Fase 4: Dashboard Hasil, Perbandingan, Visualisasi & Ekspor Laporan
**Tujuan:** Menyajikan antarmuka pengguna yang informatif untuk publik dan lengkap untuk keperluan laporan tugas akhir.

- [ ] **Dashboard Utama / Publik (`/`):**
  - Ringkasan Top-5 destinasi rekomendasi, filter Kabupaten/Kota, dan panel simulasi bobot interaktif (slider).
- [ ] **Halaman Langkah Perhitungan (`/perhitungan`):**
  - Tab **SAW** dan **TOPSIS** yang menampilkan seluruh tabel matriks antara ($X \rightarrow R \rightarrow Y \rightarrow A^\pm \rightarrow D^\pm \rightarrow V$).
- [ ] **Halaman Perbandingan & Sensitivitas (`/perbandingan`):**
  - Tabel komparasi Ranking SAW vs TOPSIS ($V_{\text{SAW}}$, Rank SAW, $V_{\text{TOPSIS}}$, Rank TOPSIS, $d$, $d^2$).
  - Kartu metrik: Korelasi Spearman ($\rho$), Interpretasi Korelasi, Irisan Top-5, dan Rank Sama Persis.
  - Grafik visualisasi perbandingan skor & peringkat menggunakan Recharts.
  - Panel Uji Sensitivitas otomatis ($\pm 10\%$ dan $\pm 20\%$ per kriteria).
- [ ] **Fitur Ekspor Laporan:**
  - Tombol **Download Excel (.xlsx)** (multi-sheet: Data, SAW, TOPSIS, Perbandingan).
  - Tombol **Download PDF** siap cetak untuk lampiran tugas akhir.
- [ ] **Pengujian Akhir:** Black-box testing seluruh alur fitur (simpan hasil uji untuk Bab 4/5 laporan).
- **Kriteria Selesai:** Aplikasi siap didemonstrasikan saat sidang/presentasi mata kuliah SPK.
