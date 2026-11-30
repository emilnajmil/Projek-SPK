# Rencana Implementasi (PLAN.md)

**Proyek:** SPK Pemilihan Destinasi Wisata Eks-Karesidenan Kedu (SAW vs TOPSIS)  
**Tech Stack:** Python 3.11+ · Flet (Web Mode) · MySQL (SQLAlchemy + PyMySQL) · NumPy/Pandas/SciPy  
**Pendekatan:** Pengerjaan bertahap (4 Fase) untuk menjaga akurasi perhitungan dan meminimalkan bug.

---

## Fase 1: Setup Proyek, Koneksi MySQL & Migrasi Tabel
**Tujuan:** Menyiapkan fondasi proyek Python + Flet + database MySQL.

- [ ] Buat *virtual environment* Python (`python3 -m venv .venv`) dan file `requirements.txt` (`flet`, `sqlalchemy`, `pymysql`, `numpy`, `pandas`, `scipy`, `openpyxl`, `fpdf2`, `bcrypt`, `python-dotenv`, `pytest`).
- [ ] Siapkan database MySQL lokal (mis. `spk_wisata_kedu`) dan file `.env` untuk kredensial koneksi.
- [ ] Implementasi `app/config.py`, `app/database/connection.py`, dan `app/database/models.py` (`users`, `kriteria`, `alternatif`, `nilai_matriks`, `hasil_perhitungan`).
- [ ] Buat skrip inisialisasi tabel (`Base.metadata.create_all`) dan `app/database/seed.py` berisi:
  - Akun admin default.
  - 5 kriteria awal (`C1`–`C5`) dengan total bobot = `1.0`.
  - Dataset awal 25–30 destinasi wisata di Eks-Karesidenan Kedu beserta nilai matriksnya.
- [ ] Buat kerangka `main.py` dengan mode `ft.AppView.WEB_BROWSER` dan navigasi utama (*NavigationRail* / *AppBar*).
- **Kriteria Selesai:** Aplikasi Flet terbuka di browser (`http://localhost:8550`) dan tabel MySQL berhasil dibuat serta terisi data awal.

---

## Fase 2: Autentikasi & Fitur CRUD Master Data
**Tujuan:** Membangun sistem manajemen data untuk Admin beserta validasi input.

- [ ] Implementasi `auth_service.py` dan `login_view.py` menggunakan `page.session` untuk menyimpan status login Admin.
- [ ] Halaman **CRUD Kriteria** (`admin_kriteria_view.py`):
  - Tabel kriteria, dialog tambah/edit kriteria, jenis (`benefit`/`cost`), bobot.
  - Indikator visual total bobot (peringatan jika total $\ne 100\%$) + tombol "Normalisasi Bobot Otomatis".
- [ ] Halaman **CRUD Alternatif** (`admin_alternatif_view.py`):
  - Tabel destinasi wisata + dialog tambah/edit/hapus (Kode, Nama, Kabupaten/Kota, Kategori, URL sumber).
- [ ] Halaman **Matriks Penilaian** (`admin_matriks_view.py`):
  - Tabel matriks interaktif (Alternatif $\times$ Kriteria) untuk edit nilai langsung.
  - Validasi angka positif ($x_{ij} > 0$) dan fitur impor CSV/Excel via `FilePicker`.
- **Kriteria Selesai:** Admin dapat login dan mengelola seluruh kriteria, destinasi wisata, serta nilai matriks langsung ke MySQL.

---

## Fase 3: Implementasi Engine Perhitungan SPK & Unit Testing
**Tujuan:** Membangun modul matematika SAW, TOPSIS, Spearman $\rho$, dan Uji Sensitivitas yang **100% identik** dengan perhitungan manual.

- [ ] Buat `app/services/spk/saw.py` (normalisasi linear benefit/cost, preferensi $V_i$, ranking dengan penanganan *tie*).
- [ ] Buat `app/services/spk/topsis.py` (normalisasi vektor, matriks terbobot $Y$, solusi ideal $A^+/A^-$, jarak $D^+/D^-$, preferensi $V_i$, ranking).
- [ ] Buat `app/services/spk/comparison.py` (selisih rank $d$, $d^2$, Korelasi Spearman $\rho$ via `scipy.stats.spearmanr`, irisan Top-5, jumlah rank identik).
- [ ] Buat `app/services/spk/sensitivity.py` (perubahan bobot $\pm 10\%$ & $\pm 20\%$ dengan normalisasi ulang otomatis).
- [ ] Tulis **Unit Test** (`tests/test_spk.py`) menggunakan `pytest`:
  - Uji dengan dataset studi kasus hitungan manual (minimal 5 alternatif $\times$ 5 kriteria yang sudah dihitung manual di Excel).
  - Pastikan seluruh nilai $R$, $Y$, $A^+$, $A^-$, $D^+$, $D^-$, $V$, Ranking, dan $\rho$ cocok hingga toleransi $\le 10^{-6}$.
- **Kriteria Selesai:** `pytest` lulus 100% tanpa error.

---

## Fase 4: Dashboard Hasil, Perbandingan, Visualisasi & Ekspor Laporan
**Tujuan:** Menyajikan antarmuka web Flet yang informatif untuk publik dan lengkap untuk keperluan laporan tugas akhir.

- [ ] **Dashboard Utama / Publik (`dashboard_view.py`):**
  - Ringkasan Top-5 destinasi rekomendasi, filter Kabupaten/Kota, dan panel simulasi bobot interaktif (`ft.Slider`).
- [ ] **Halaman Langkah Perhitungan (`perhitungan_view.py`):**
  - Tab **SAW** dan **TOPSIS** yang menampilkan seluruh tabel matriks antara ($X \rightarrow R \rightarrow Y \rightarrow A^\pm \rightarrow D^\pm \rightarrow V$).
- [ ] **Halaman Perbandingan & Sensitivitas (`perbandingan_view.py`):**
  - Tabel komparasi Ranking SAW vs TOPSIS ($V_{\text{SAW}}$, Rank SAW, $V_{\text{TOPSIS}}$, Rank TOPSIS, $d$, $d^2$).
  - Kartu metrik: Korelasi Spearman ($\rho$), Interpretasi Korelasi, Irisan Top-5, dan Rank Sama Persis.
  - Grafik visualisasi perbandingan skor menggunakan `ft.BarChart`.
  - Panel Uji Sensitivitas otomatis ($\pm 10\%$ dan $\pm 20\%$ per kriteria).
- [ ] **Fitur Ekspor Laporan (`export_service.py`):**
  - Tombol **Download Excel (.xlsx)** (multi-sheet: Data, SAW, TOPSIS, Perbandingan) dan **Download PDF** melalui `assets/exports/` + `page.launch_url()`.
- [ ] **Pengujian Akhir:** Black-box testing seluruh alur fitur di browser (simpan hasil uji untuk Bab 4/5 laporan).
- **Kriteria Selesai:** Aplikasi web Flet siap didemonstrasikan saat sidang/presentasi mata kuliah SPK.
