# Software Design Document (SDD) & Technical Specification

**Proyek:** SPK Pemilihan Destinasi Wisata Eks-Karesidenan Kedu (SAW vs TOPSIS)  
**Versi:** 1.1 (Tech Stack: Python + Flet + MySQL)  

---

## 1. Pilihan Tech Stack

| Lapisan | Teknologi | Alasan Pemilihan |
| :--- | :--- | :--- |
| **Bahasa & UI Web** | **Python 3.11+ & Flet (`ft.AppView.WEB_BROWSER`)** | Satu bahasa (Python) untuk UI web, logika bisnis, dan komputasi matriks tanpa perlu memisahkan frontend & backend. |
| **Database & ORM** | **MySQL + SQLAlchemy + `pymysql`** | Database relasional standar industri/kampus; SQLAlchemy menyediakan ORM yang aman dari SQL Injection serta migrasi skema yang rapi. |
| **Komputasi Matriks** | **NumPy, Pandas, SciPy (`spearmanr`)** | Perhitungan vektor & matriks SAW, TOPSIS, serta Korelasi Spearman $\rho$ lebih ringkas, cepat, dan presisi. |
| **Visualisasi Data** | **Flet Charts (`ft.BarChart`, `ft.LineChart`)** | Grafik interaktif bawaan Flet untuk membandingkan skor $V$ dan pergeseran peringkat uji sensitivitas secara *real-time*. |
| **Ekspor Dokumen** | **`openpyxl` & `fpdf2`** | Ekspor langsung hasil matriks, langkah perhitungan, dan perbandingan ke format Excel (`.xlsx`) dan PDF melalui `assets/exports/` + `page.launch_url()`. |
| **Unit Testing** | **`pytest`** | Menguji ketepatan rumus SAW, TOPSIS, dan Spearman $\rho$ terhadap studi kasus hitungan manual. |

---

## 2. Struktur Folder Proyek

```text
Projek-SPK/
├── .agent/                    # Dokumentasi (PRD, SRS, SDD, PLAN)
├── .env                       # Konfigurasi koneksi MySQL (DB_HOST, DB_USER, DB_PASS, DB_NAME)
├── requirements.txt           # Daftar library Python (flet, sqlalchemy, pymysql, numpy, pandas, scipy, openpyxl, fpdf2, bcrypt, pytest)
├── main.py                    # Entry point aplikasi Flet Web (routing & layout utama)
├── assets/
│   └── exports/               # Folder sementara file hasil ekspor PDF/Excel untuk diunduh browser
├── app/
│   ├── config.py              # Load .env & konfigurasi koneksi MySQL
│   ├── database/
│   │   ├── connection.py      # Engine & SessionLocal SQLAlchemy (MySQL)
│   │   ├── models.py          # Model ORM: User, Kriteria, Alternatif, NilaiMatriks, HasilPerhitungan
│   │   └── seed.py            # Seeder akun admin, 5 kriteria, dan 25-30 wisata Eks-Karesidenan Kedu
│   ├── services/
│   │   ├── auth_service.py    # Login admin & verifikasi password (bcrypt)
│   │   ├── master_service.py  # Operasi CRUD Kriteria, Alternatif, dan Matriks Penilaian
│   │   ├── export_service.py  # Generator laporan Excel (.xlsx) & PDF
│   │   └── spk/
│   │       ├── types.py       # Dataclass/TypedDict untuk input & output matriks
│   │       ├── saw.py         # Implementasi algoritma SAW
│   │       ├── topsis.py      # Implementasi algoritma TOPSIS
│   │       ├── comparison.py  # Korelasi Spearman ρ, Irisan Top-5, selisih rank d & d²
│   │       └── sensitivity.py # Simulasi uji sensitivitas bobot (±10%, ±20%)
│   └── views/
│       ├── dashboard_view.py  # Halaman utama publik (Top-5, filter kabupaten, slider simulasi bobot)
│       ├── login_view.py      # Halaman Login Admin
│       ├── admin_kriteria_view.py    # Kelola Kriteria & Bobot
│       ├── admin_alternatif_view.py  # Kelola Destinasi Wisata
│       ├── admin_matriks_view.py     # Input/Edit Matriks X & Impor CSV/Excel
│       ├── perhitungan_view.py       # Step-by-step SAW & TOPSIS (Matriks X, R, Y, A+/A-, D+/D-, V)
│       └── perbandingan_view.py      # Tabel SAW vs TOPSIS, Spearman ρ, Grafik, & Uji Sensitivitas
└── tests/
    └── test_spk.py            # Unit test verifikasi hitungan manual SAW, TOPSIS, & Spearman
```

---

## 3. Skema Database (MySQL)

Konfigurasi koneksi menggunakan string SQLAlchemy:
`mysql+pymysql://<DB_USER>:<DB_PASS>@<DB_HOST>:<DB_PORT>/<DB_NAME>`

### 3.1 Definisi Tabel Relasional

1. **`users`**
   - `id` (`INT`, PK, Auto Increment)
   - `username` (`VARCHAR(50)`, Unique, Not Null)
   - `password_hash` (`VARCHAR(255)`, Not Null)
   - `nama_lengkap` (`VARCHAR(100)`, Not Null)
   - `role` (`VARCHAR(20)`, Default `'ADMIN'`)
   - `created_at` (`DATETIME`, Default `CURRENT_TIMESTAMP`)

2. **`kriteria`**
   - `id` (`INT`, PK, Auto Increment)
   - `kode` (`VARCHAR(10)`, Unique, Not Null — mis. `'C1'`)
   - `nama` (`VARCHAR(100)`, Not Null — mis. `'Harga Tiket Masuk'`)
   - `bobot` (`DOUBLE`, Not Null — mis. `0.25`, total seluruh baris aktif = `1.0`)
   - `jenis` (`ENUM('benefit', 'cost')`, Not Null)
   - `satuan` (`VARCHAR(30)`, Not Null — mis. `'Rp'`, `'km'`, `'Skor 1-5'`)
   - `urutan` (`INT`, Not Null)

3. **`alternatif`**
   - `id` (`INT`, PK, Auto Increment)
   - `kode` (`VARCHAR(10)`, Unique, Not Null — mis. `'A1'`)
   - `nama` (`VARCHAR(150)`, Not Null — mis. `'Candi Borobudur'`)
   - `kabupaten` (`VARCHAR(60)`, Not Null — mis. `'Kab. Magelang'`)
   - `kategori` (`VARCHAR(40)`, Not Null — mis. `'Sejarah'`, `'Alam'`, `'Pantai'`, `'Buatan'`)
   - `sumber_url` (`VARCHAR(255)`, Nullable)
   - `created_at` (`DATETIME`, Default `CURRENT_TIMESTAMP`)

4. **`nilai_matriks`**
   - `id` (`INT`, PK, Auto Increment)
   - `alternatif_id` (`INT`, FK -> `alternatif.id`, `ON DELETE CASCADE`)
   - `kriteria_id` (`INT`, FK -> `kriteria.id`, `ON DELETE CASCADE`)
   - `nilai` (`DOUBLE`, Not Null — nilai mentah $x_{ij}$)
   - *Unique Index:* `UNIQUE(alternatif_id, kriteria_id)`

5. **`hasil_perhitungan`** *(Snapshot Skenario & Uji Sensitivitas)*
   - `id` (`INT`, PK, Auto Increment)
   - `nama_skenario` (`VARCHAR(100)`, Not Null — mis. `'Bobot Awal'`, `'Sensitivitas C1 +10%'`)
   - `bobot_json` (`JSON`, Not Null)
   - `spearman_rho` (`DOUBLE`, Not Null)
   - `irisan_top5` (`INT`, Not Null)
   - `detail_json` (`JSON`, Not Null — skor & peringkat SAW + TOPSIS)
   - `created_at` (`DATETIME`, Default `CURRENT_TIMESTAMP`)

---

## 4. Spesifikasi Algoritma Matematis (Wajib Presisi)

Misalkan terdapat $m$ alternatif ($i = 1, \dots, m$) dan $n$ kriteria ($j = 1, \dots, n$), dengan matriks keputusan $X = [x_{ij}]$ dan vektor bobot $W = [w_1, w_2, \dots, w_n]$ di mana $\sum_{j=1}^{n} w_j = 1$.

### 4.1 Metode Simple Additive Weighting (SAW)

1. **Normalisasi Matriks ($R = [r_{ij}]$):**
   - Jika kriteria $j$ bertipe **Benefit**:
     $$r_{ij} = \frac{x_{ij}}{\max_{i}(x_{ij})}$$
   - Jika kriteria $j$ bertipe **Cost**:
     $$r_{ij} = \frac{\min_{i}(x_{ij})}{x_{ij}}$$
   - *Guard Edge Case:* Jika $\max_{i}(x_{ij}) = 0$ (Benefit) atau $x_{ij} = 0$ (Cost), sistem harus menolak atau memberi pesan validasi sebelum menghitung agar tidak terjadi pembagian dengan nol.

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
   - Jika terdapat peringkat kembar (*ties*), gunakan `scipy.stats.spearmanr(rank_saw, rank_topsis)` agar koreksi *ties* dihitung otomatis dan akurat.
3. **Irisan Top-5:**
   $$\text{Irisan} = |\text{Top5}_{\text{SAW}} \cap \text{Top5}_{\text{TOPSIS}}|$$

---

### 4.4 Aturan Uji Sensitivitas Bobot
- Perubahan bobot pada kriteria target $k$ sebesar persentase $\delta$ (misal $+10\%$ relatif: $w'_k = w_k \times (1 + \delta)$, atau absolut: $w'_k = w_k + \delta$) harus diikuti **normalisasi ulang** seluruh bobot:
  $$w''_j = \frac{w'_j}{\sum_{t=1}^{n} w'_t}$$
  sehingga $\sum w''_j = 1.0$ tetap terjaga.

---

## 5. Daftar Layanan Internal (Service Layer)

Karena Flet berjalan langsung di sisi server Python, interaksi data dilakukan melalui pemanggilan fungsi pada `app/services/` (tanpa perlu HTTP REST API eksternal):

| Service / Fungsi | Akses | Fungsi |
| :--- | :---: | :--- |
| `auth_service.login()` | Publik | Verifikasi username & password hash admin, simpan status login di `page.session` |
| `master_service.get_kriteria()` / `save_kriteria()` | Publik / Admin | Ambil, tambah, ubah, hapus kriteria & validasi total bobot = `1.0` |
| `master_service.get_alternatif()` / `save_alternatif()` | Publik / Admin | Kelola destinasi wisata |
| `master_service.get_matriks()` / `update_matriks()` | Publik / Admin | Ambil & simpan nilai matriks $X$ ke MySQL |
| `spk.saw.hitung_saw()` | Publik | Hitung matriks $R$, $V$, dan peringkat SAW |
| `spk.topsis.hitung_topsis()` | Publik | Hitung matriks $R, Y, A^+, A^-, D^+, D^-, V$, dan peringkat TOPSIS |
| `spk.comparison.bandingkan()` | Publik | Hitung $d, d^2$, Spearman $\rho$, irisan Top-5 |
| `spk.sensitivity.uji_sensitivitas()` | Publik | Jalankan skenario perubahan bobot $\pm 10\%$, $\pm 20\%$ |
| `export_service.to_excel()` / `to_pdf()` | Publik | Generate file laporan ke `assets/exports/` untuk diunduh |
