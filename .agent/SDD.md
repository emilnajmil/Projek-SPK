# Software Design Document (SDD) & Technical Specification

**Proyek:** SPK Pemilihan Destinasi Wisata Eks-Karesidenan Kedu (SAW vs TOPSIS)  
**Versi:** 1.2 (Tech Stack: Next.js + TypeScript + Tailwind CSS + Prisma + MySQL)  

---

## 1. Pilihan Tech Stack

| Lapisan | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Full-Stack Framework** | **Next.js (App Router) + TypeScript** | Mendukung frontend & backend API dalam satu repositori; *type-safety* mencegah kesalahan tipe data pada matriks perhitungan. |
| **Styling & UI** | **Tailwind CSS + Lucide Icons** | Pengembangan antarmuka cepat, bersih, dan responsif untuk desktop maupun mobile. |
| **Database & ORM** | **MySQL + Prisma ORM** | Database relasional standar; Prisma memetakan tipe `Float` ke `DOUBLE` (64-bit) di MySQL serta menjaga skema & migrasi tetap terstruktur. |
| **Komputasi Matriks** | **TypeScript Pure Engine (`src/lib/spk/`)** | Perhitungan SAW, TOPSIS, Korelasi Spearman $\rho$, dan Uji Sensitivitas berjalan di memori Node.js menggunakan presisi *64-bit floating point*. |
| **Visualisasi Data** | **Recharts** | Menampilkan grafik batang perbandingan skor $V$ dan pergerakan peringkat antar metode. |
| **Ekspor Dokumen** | **SheetJS (`xlsx`) & `jspdf` / `jspdf-autotable`** | Ekspor langsung tabel matriks, langkah perhitungan, dan perbandingan ke Excel (`.xlsx`) dan PDF. |
| **Unit Testing** | **Vitest** | Menguji ketepatan rumus SAW, TOPSIS, dan Spearman $\rho$ terhadap studi kasus hitungan manual hingga toleransi $\le 10^{-6}$. |

---

## 2. Struktur Folder Proyek

```text
Projek-SPK/
├── .agent/                    # Dokumentasi (PRD, SRS, SDD, PLAN)
├── .env                       # Konfigurasi DATABASE_URL MySQL
├── prisma/
│   ├── schema.prisma          # Skema database MySQL (provider = "mysql")
│   └── seed.ts                # Data awal (admin, 5 kriteria, 25-30 wisata Kedu)
├── src/
│   ├── app/
│   │   ├── page.tsx           # Dashboard Publik / Rekomendasi & Simulasi Bobot
│   │   ├── login/page.tsx     # Halaman Login Admin
│   │   ├── admin/
│   │   │   ├── kriteria/      # CRUD Kriteria & Bobot
│   │   │   ├── alternatif/    # CRUD Destinasi Wisata
│   │   │   └── matriks/       # Input/Edit Matriks Penilaian X & Impor CSV/Excel
│   │   ├── perhitungan/       # Step-by-step SAW & TOPSIS
│   │   ├── perbandingan/      # Analisis Komparatif, Spearman ρ, Grafik & Sensitivitas
│   │   └── api/
│   │       ├── auth/          # Login, Logout, Session
│   │       ├── kriteria/      # GET, POST, PUT, DELETE
│   │       ├── alternatif/    # GET, POST, PUT, DELETE
│   │       ├── matriks/       # GET, PUT (bulk update)
│   │       └── spk/           # POST hitung SAW, TOPSIS, Perbandingan, Sensitivitas
│   ├── lib/
│   │   ├── prisma.ts          # Singleton Prisma client
│   │   ├── auth.ts            # Utilitas session & password hash (bcryptjs)
│   │   └── spk/
│   │       ├── types.ts       # Interface Matriks, Kriteria, HasilSAW, HasilTOPSIS
│   │       ├── saw.ts         # Implementasi algoritma SAW
│   │       ├── topsis.ts      # Implementasi algoritma TOPSIS
│   │       ├── comparison.ts  # Spearman ρ, Irisan Top-5, d, d²
│   │       ├── sensitivity.ts # Simulasi perubahan bobot (±10%, ±20%)
│   │       └── __tests__/
│   │           └── spk.test.ts # Unit test verifikasi hitungan manual
│   └── components/            # Komponen UI reusable (tabel, chart, tombol ekspor)
└── package.json
```

---

## 3. Skema Database (MySQL via Prisma)

Konfigurasi `prisma/schema.prisma`:
```prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
```
Format `.env`:
`DATABASE_URL="mysql://root:@localhost:3306/spk_wisata_kedu"`

### 3.1 Definisi Tabel Relasional

1. **`users`**
   - `id` (`Int`, `@id @default(autoincrement())`)
   - `username` (`String`, `@unique`, `VARCHAR(50)`)
   - `passwordHash` (`String`, `VARCHAR(255)`)
   - `namaLengkap` (`String`, `VARCHAR(100)`)
   - `role` (`String`, `@default("ADMIN")`)
   - `createdAt` (`DateTime`, `@default(now())`)

2. **`kriteria`**
   - `id` (`Int`, `@id @default(autoincrement())`)
   - `kode` (`String`, `@unique` — mis. `"C1"`)
   - `nama` (`String` — mis. `"Harga Tiket Masuk"`)
   - `bobot` (`Float` — tipe `DOUBLE` di MySQL, mis. `0.25`, total = `1.0`)
   - `jenis` (`Enum JenisKriteria`: `benefit` | `cost`)
   - `satuan` (`String` — mis. `"Rp"`, `"km"`, `"Skor 1-5"`)
   - `urutan` (`Int`)

3. **`alternatif`**
   - `id` (`Int`, `@id @default(autoincrement())`)
   - `kode` (`String`, `@unique` — mis. `"A1"`)
   - `nama` (`String` — mis. `"Candi Borobudur"`)
   - `kabupaten` (`String` — mis. `"Kab. Magelang"`)
   - `kategori` (`String` — mis. `"Sejarah"`, `"Alam"`, `"Pantai"`, `"Buatan"`)
   - `sumberUrl` (`String?`)
   - `createdAt` (`DateTime`, `@default(now())`)

4. **`nilai_matriks`**
   - `id` (`Int`, `@id @default(autoincrement())`)
   - `alternatifId` (`Int`, FK -> `alternatif.id`, `onDelete: Cascade`)
   - `kriteriaId` (`Int`, FK -> `kriteria.id`, `onDelete: Cascade`)
   - `nilai` (`Float` — tipe `DOUBLE` di MySQL, nilai mentah $x_{ij}$)
   - *Unique Index:* `@@unique([alternatifId, kriteriaId])`

5. **`hasil_perhitungan`** *(Snapshot Skenario & Uji Sensitivitas)*
   - `id` (`Int`, `@id @default(autoincrement())`)
   - `namaSkenario` (`String` — mis. `"Bobot Awal"`, `"Sensitivitas C1 +10%"`)
   - `bobotJson` (`Json`)
   - `spearmanRho` (`Float`)
   - `irisanTop5` (`Int`)
   - `detailJson` (`Json` — skor & peringkat SAW + TOPSIS)
   - `createdAt` (`DateTime`, `@default(now())`)

---

## 4. Spesifikasi Algoritma Matematis (Wajib Presisi)

Misalkan terdapat $m$ alternatif ($i = 1, \dots, m$) dan $n$ kriteria ($j = 1, \dots, n$), dengan matriks keputusan $X = [x_{ij}]$ dan vektor bobot $W = [w_1, w_2, \dots, w_n]$ di mana $\sum_{j=1}^{n} w_j = 1$. Seluruh perhitungan dieksekusi di TypeScript (`src/lib/spk/`) menggunakan `number` (*64-bit IEEE 754 float*).

### 4.1 Metode Simple Additive Weighting (SAW)

1. **Normalisasi Matriks ($R = [r_{ij}]$):**
   - Jika kriteria $j$ bertipe **Benefit**:
     $$r_{ij} = \frac{x_{ij}}{\max_{i}(x_{ij})}$$
   - Jika kriteria $j$ bertipe **Cost**:
     $$r_{ij} = \frac{\min_{i}(x_{ij})}{x_{ij}}$$
   - *Guard Edge Case:* Jika $\max_{i}(x_{ij}) = 0$ (Benefit) atau $x_{ij} = 0$ (Cost), sistem harus menolak atau memberi peringatan validasi sebelum menghitung agar tidak terjadi `NaN`/`Infinity`.

2. **Perhitungan Nilai Preferensi ($V_i$):**
   $$V_i = \sum_{j=1}^{n} w_j \cdot r_{ij}$$

3. **Perankingan:**
   - Diurutkan secara *descending* berdasarkan $V_i$ (nilai $V_i$ terbesar mendapat **Rank 1**).

---

### 4.2 Metode TOPSIS (Hwang & Yoon, 1981)

1. **Normalisasi Vektor ($R = [r_{ij}]$):**
   $$r_{ij} = \frac{x_{ij}}{\sqrt{\sum_{i=1}^{m} x_{ij}^2}}$$
   - *Guard Edge Case:* Jika penyebut $\sqrt{\sum_{i=1}^{m} x_{ij}^2} = 0$, maka $r_{ij} = 0$.

2. **Matriks Normalisasi Terbobot ($Y = [y_{ij}]$):**
   $$y_{ij} = w_j \cdot r_{ij}$$

3. **Penentuan Solusi Ideal Positif ($A^+$) dan Negatif ($A^-$):**
   - Untuk kriteria **Benefit**:
     $$A_j^+ = \max_{i}(y_{ij}), \quad A_j^- = \min_{i}(y_{ij})$$
   - Untuk kriteria **Cost**:
     $$A_j^+ = \min_{i}(y_{ij}), \quad A_j^- = \max_{i}(y_{ij})$$

4. **Perhitungan Jarak ke Solusi Ideal ($D_i^+$ dan $D_i^-$):**
   $$D_i^+ = \sqrt{\sum_{j=1}^{n} (y_{ij} - A_j^+)^2}$$
   $$D_i^- = \sqrt{\sum_{j=1}^{n} (y_{ij} - A_j^-)^2}$$

5. **Perhitungan Nilai Preferensi / Kedekatan Relatif ($V_i$):**
   $$V_i = \frac{D_i^-}{D_i^+ + D_i^-}$$
   - *Guard Edge Case:* Jika $D_i^+ + D_i^- = 0$, maka $V_i = 0$.

6. **Perankingan:**
   - Diurutkan secara *descending* berdasarkan $V_i$ (nilai $V_i$ terbesar mendapat **Rank 1**).

---

### 4.3 Analisis Perbandingan & Korelasi Spearman ($\rho$)

1. **Selisih Peringkat:**
   $$d_i = \text{Rank}_{\text{SAW}}(i) - \text{Rank}_{\text{TOPSIS}}(i)$$
2. **Korelasi Rank Spearman ($\rho$):**
   - Jika tidak ada peringkat kembar (*ties*):
     $$\rho = 1 - \frac{6 \sum_{i=1}^{m} d_i^2}{m(m^2 - 1)}$$
   - Jika terdapat peringkat kembar (*ties*), gunakan **Korelasi Pearson pada vektor peringkat** (setara dengan rumus Spearman terkoreksi) agar nilai $\rho$ tetap akurat.
3. **Irisan Top-5:**
   $$\text{Irisan} = |\text{Top5}_{\text{SAW}} \cap \text{Top5}_{\text{TOPSIS}}|$$

---

### 4.4 Aturan Uji Sensitivitas Bobot
- Perubahan bobot pada kriteria target $k$ sebesar persentase $\delta$ (misal $+10\%$ relatif: $w'_k = w_k \times (1 + \delta)$, atau absolut: $w'_k = w_k + \delta$) harus diikuti **normalisasi ulang** seluruh bobot:
  $$w''_j = \frac{w'_j}{\sum_{t=1}^{n} w'_t}$$
  sehingga $\sum w''_j = 1.0$ tetap terjaga.

---

## 5. Daftar Endpoint API

| Method | Endpoint | Akses | Fungsi |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/auth/login` | Publik | Login admin & set cookie sesi |
| `POST` | `/api/auth/logout` | Admin | Hapus cookie sesi |
| `GET` | `/api/kriteria` | Publik | Ambil daftar kriteria & bobot |
| `POST/PUT/DELETE` | `/api/kriteria` | Admin | Kelola kriteria & validasi total bobot = 1 |
| `GET` | `/api/alternatif` | Publik | Ambil daftar destinasi wisata |
| `POST/PUT/DELETE` | `/api/alternatif` | Admin | Kelola destinasi wisata |
| `GET` | `/api/matriks` | Publik | Ambil matriks nilai $X$ |
| `PUT` | `/api/matriks` | Admin | Simpan/perbarui nilai matriks secara massal |
| `POST` | `/api/spk/hitung` | Publik | Hitung SAW, TOPSIS, dan Perbandingan (mendukung custom bobot untuk simulasi) |
| `POST` | `/api/spk/sensitivitas` | Publik | Jalankan skenario uji sensitivitas ($\pm 10\%$, $\pm 20\%$) |
