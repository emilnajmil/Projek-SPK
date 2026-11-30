# KeduXplore — SPK Pemilihan Destinasi Wisata Eks-Karesidenan Kedu (SAW vs TOPSIS)

**Judul Tugas Akhir:**  
*Perbandingan Metode Simple Additive Weighting (SAW) dan TOPSIS dalam Sistem Pendukung Keputusan Pemilihan Destinasi Wisata di Wilayah Eks-Karesidenan Kedu Berbasis Web*

**KeduXplore** adalah aplikasi web Sistem Pendukung Keputusan (SPK) yang membandingkan metode **Simple Additive Weighting (SAW)** dan **TOPSIS** (*Technique for Order of Preference by Similarity to Ideal Solution*) untuk menentukan destinasi wisata prioritas di wilayah **Eks-Karesidenan Kedu**, Jawa Tengah.

---

## 1. Latar Belakang & Tujuan Proyek

Wilayah Eks-Karesidenan Kedu memiliki destinasi wisata yang sangat beragam—mulai dari wisata sejarah kelas dunia (Candi Borobudur), dataran tinggi (Kawasan Dieng & Temanggung), hingga wisata pantai di pesisir selatan (Purworejo & Kebumen). Banyaknya pilihan dengan kombinasi harga tiket, rating, popularitas, kelengkapan fasilitas, dan jarak tempuh yang berbeda menyulitkan wisatawan dalam menentukan prioritas kunjungan.

Proyek ini dibangun untuk:
1. Mengimplementasikan perhitungan **SAW** dan **TOPSIS** secara transparan hingga ke matriks antara ($X, R, Y, A^+, A^-, D^+, D^-, V$).
2. Membandingkan hasil peringkat kedua metode menggunakan **Korelasi Rank Spearman ($\rho$)**, **Irisan Top-5**, dan **Uji Sensitivitas** perubahan bobot.
3. Menyediakan simulasi bobot interaktif secara *real-time* bagi wisatawan serta manajemen data terproteksi bagi peneliti/admin, lengkap dengan ekspor laporan **Excel (`.xlsx`)** dan **PDF**.

---

## 2. Ruang Lingkup & Dataset (`data/destinasi_kedu.csv`)

- **Cakupan Wilayah (6 Daerah):** Kabupaten Magelang (`6`), Kota Magelang (`3`), Kabupaten Wonosobo (`5`), Kabupaten Temanggung (`5`), Kabupaten Purworejo (`5`), dan Kabupaten Kebumen (`6`).
- **Jumlah Alternatif:** **30 destinasi wisata** (`A1`–`A30`) yang terbagi menjadi kategori **Alam (`16`)**, **Buatan (`6`)**, **Sejarah (`4`)**, dan **Pantai (`4`)**.
- **Sumber Data:**
  - `C1` (Harga Tiket): Perda tarif retribusi daerah (Kota Magelang, Kab. Wonosobo, Kab. Purworejo, Kab. Kebumen), tarif resmi pengelola/BKSDA, dan portal wisata terverifikasi.
  - `C2`, `C3`, `C4` (Rating, Jumlah Ulasan, Kelengkapan Fasilitas): Diambil langsung dari Google Maps.
  - `C5` (Jarak Tempuh): Dihitung dari titik pusat wilayah Kedu (**Alun-Alun Kota Magelang**) menggunakan rute berkendara OSRM/OpenStreetMap & Google Maps Directions.

### Kriteria Penilaian (`C1`–`C5`)

| Kode | Kriteria | Jenis | Bobot Master | Satuan / Skala |
| :---: | :--- | :---: | :---: | :--- |
| **C1** | Harga Tiket Masuk | `Cost` | **25%** (`0.25`) | Rupiah (Rp) |
| **C2** | Rating Pengunjung | `Benefit` | **25%** (`0.25`) | Skala `1.0 – 5.0` |
| **C3** | Jumlah Ulasan | `Benefit` | **15%** (`0.15`) | Jumlah ulasan |
| **C4** | Kelengkapan Fasilitas | `Benefit` | **20%** (`0.20`) | Skor `1 – 5` (Parkir, Toilet, Mushola, Kuliner, Spot Foto/Info) |
| **C5** | Jarak Tempuh | `Cost` | **15%** (`0.15`) | Kilometer (km) |

---

## 3. Metodologi Perhitungan & Analisis

1. **Simple Additive Weighting (SAW):**
   - Normalisasi linear: $r_{ij} = \frac{x_{ij}}{\max_i(x_{ij})}$ (*Benefit*) dan $r_{ij} = \frac{\min_i(x_{ij})}{x_{ij}}$ (*Cost*).
   - Nilai preferensi: $V_i = \sum_{j=1}^{n} w_j \cdot r_{ij}$.
2. **TOPSIS (Hwang & Yoon, 1981):**
   - Normalisasi vektor: $r_{ij} = \frac{x_{ij}}{\sqrt{\sum_{i=1}^{m} x_{ij}^2}}$.
   - Matriks terbobot $y_{ij} = w_j \cdot r_{ij}$, penentuan solusi ideal $A^+$ & $A^-$, jarak Euclidean $D_i^+$ & $D_i^-$, dan kedekatan relatif $V_i = \frac{D_i^-}{D_i^+ + D_i^-}$.
3. **Perbandingan & Uji Sensitivitas:**
   - **Korelasi Rank Spearman ($\rho$):** $\rho = 1 - \frac{6\sum d_i^2}{m(m^2-1)}$ (atau korelasi Pearson pada peringkat fraksional bila terdapat *ties*).
   - **Uji Sensitivitas:** Menggeser bobot tiap kriteria secara **relatif** sebesar $\pm 10\%$ dan $\pm 20\%$ (total **20 skenario**), diikuti normalisasi ulang agar $\sum w''_j = 1$.

### Ringkasan Temuan Awal pada Dataset (Bobot Master)
- **Top-5 SAW:** `A1` (Candi Borobudur), `A7` (Taman Kyai Langgeng), `A8` (Kebun Raya Gunung Tidar), `A9` (OHD Museum), `A6` (Air Terjun Kedung Kayang).
- **Top-5 TOPSIS:** `A1` (Candi Borobudur), `A3` (Ketep Pass), `A6` (Air Terjun Kedung Kayang), `A5` (Nepal Van Java), `A8` (Kebun Raya Gunung Tidar).
- **Korelasi Spearman ($\rho$):** **`0.5430`** (korelasi sedang, searah) · **Irisan Top-5:** `3/5` (`60%`) · **Peringkat Identik:** `4/30` destinasi.
- **Stabilitas Sensitivitas:** Top-1 SAW (`A1`) stabil di seluruh 20 skenario, sedangkan Top-1 TOPSIS bergeser ke `A3` pada skenario `C1 +20%`, `C3 −10%`, dan `C3 −20%`.

---

## 4. Tech Stack & Arsitektur

- **Framework:** Next.js `16.4.6` (App Router) + React `19` + TypeScript
- **Styling & Charts:** Tailwind CSS v4 + Lucide React + Recharts
- **Database & ORM:** MySQL (MariaDB/XAMPP) + Prisma ORM (`6.19.3`)
- **Keamanan:** `bcryptjs` + HTTP-only signed session cookie (`spk_session`) + proteksi 3 lapis (`src/proxy.ts`, `/admin/layout.tsx`, `requireAdmin()`)
- **Ekspor Laporan:** SheetJS (`xlsx`) & `jspdf` + `jspdf-autotable`
- **Unit Testing:** Vitest (`4.1.12`)

---

## 5. Fitur & Halaman Aplikasi

| Rute | Akses | Deskripsi |
| :--- | :---: | :--- |
| `/` | Publik | **Dashboard Utama:** Top-5 rekomendasi SAW & TOPSIS dengan alasan pemilihan, filter Kabupaten/Kategori, tabel lengkap, serta **Slider Simulasi Bobot** *real-time* (tanpa mengubah data master). |
| `/perhitungan` | Publik | **Langkah Perhitungan:** Tabel transparan langkah demi langkah SAW ($X, R, V$) dan TOPSIS ($X, R, Y, A^+, A^-, D^+, D^-, V$) + tombol ekspor Excel & PDF. |
| `/perbandingan` | Publik | **Perbandingan & Sensitivitas:** Grafik batang $V_{\text{SAW}}$ vs $V_{\text{TOPSIS}}$, kartu metrik ($\rho$, Irisan Top-5, Rank Identik, $\sum d^2$), tabel selisih $d/d^2$, Uji Sensitivitas 20 skenario, dan ekspor Excel & PDF. |
| `/login` | Publik | Halaman login Admin. |
| `/admin/kriteria` | Admin | CRUD Kriteria & Bobot, indikator total bobot, dan tombol **Normalisasi Bobot Otomatis**. |
| `/admin/alternatif` | Admin | CRUD Destinasi Wisata dengan pencarian dan filter wilayah. |
| `/admin/matriks` | Admin | Editor matriks penilaian $X$ (*inline editing*) dengan validasi $> 0$ serta fitur **Impor CSV/Excel**. |

---

## 6. Struktur Direktori

```text
Projek-SPK/
├── .agent/                    # Dokumentasi perencanaan (CONTEXT, PRD, SRS, SDD, PLAN)
├── data/
│   └── destinasi_kedu.csv     # Dataset terverifikasi 30 destinasi Kedu (A1–A30)
├── prisma/
│   ├── schema.prisma          # Skema 5 tabel MySQL (users, kriteria, alternatif, nilai_matriks, hasil_perhitungan)
│   └── seed.ts                # Seeder admin, 5 kriteria, dan 30 destinasi dari CSV
├── src/
│   ├── app/                   # Halaman App Router & API Routes (/api/auth, /api/kriteria, /api/alternatif, /api/matriks, /api/spk)
│   ├── components/            # Komponen UI (MainNav, Dashboard, PerhitunganView, PerbandinganView, Admin)
│   ├── lib/
│   │   ├── spk/               # Engine SAW, TOPSIS, Comparison, Sensitivity + Unit Test (Vitest)
│   │   ├── auth.ts            # Session & password hashing
│   │   ├── export-laporan.ts  # Generator Excel (.xlsx) & PDF
│   │   └── prisma.ts          # Singleton Prisma Client
│   └── proxy.ts               # Proteksi rute Next.js 16
├── .env.example               # Template konfigurasi environment
└── package.json
```

---

## 7. Panduan Instalasi & Menjalankan Secara Lokal

### Prasyarat
- Node.js 20+ dan npm
- MySQL / MariaDB aktif (misal lewat XAMPP di port `3306`)

### Langkah Setup
1. **Install dependensi:**
   ```bash
   npm install
   ```
2. **Konfigurasi environment:**
   Salin `.env.example` menjadi `.env` dan sesuaikan kredensial MySQL serta `SESSION_SECRET`:
   ```bash
   cp .env.example .env
   ```
3. **Buat database MySQL:**
   ```sql
   CREATE DATABASE spk_wisata_kedu CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
4. **Migrasi skema & isi data awal (*seed*):**
   ```bash
   npx prisma migrate dev --name init
   npx prisma db seed
   ```
5. **Jalankan server pengembangan:**
   ```bash
   npm run dev
   ```
   Buka [http://localhost:3000](http://localhost:3000) di browser. *(Kredensial admin default berasal dari `SEED_ADMIN_USERNAME` dan `SEED_ADMIN_PASSWORD` di `.env`.)*

---

## 8. Pengujian & Verifikasi

```bash
# Jalankan 35 unit test engine SAW, TOPSIS, Spearman ρ, & Sensitivitas
npx vitest run

# Cek tipe TypeScript & ESLint
npx tsc --noEmit
npm run lint

# Build produksi Next.js
npm run build
```

---

## 9. Indeks Dokumentasi (`.agent/`)

1. **[CONTEXT.md](.agent/CONTEXT.md)** — Batasan masalah, definisi operasional `C1`–`C5`, dan protokol pengumpulan data.
2. **[PRD.md](.agent/PRD.md)** — *Product Requirements Document*: fitur utama, persona pengguna, dan alur pengguna.
3. **[SRS.md](.agent/SRS.md)** — *Software Requirements Specification*: daftar kebutuhan fungsional (`FR`) dan non-fungsional (`NFR`).
4. **[SDD.md](.agent/SDD.md)** — *Software Design Document*: skema database MySQL, spesifikasi rumus matematis, dan struktur proyek.
5. **[PLAN.md](.agent/PLAN.md)** — Rencana implementasi bertahap dari Fase 0 hingga Fase 4.
