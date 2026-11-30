# Product Requirements Document (PRD)

**Judul Proyek:** Perbandingan Metode Simple Additive Weighting (SAW) dan TOPSIS dalam Sistem Pendukung Keputusan Pemilihan Destinasi Wisata di Wilayah Eks-Karesidenan Kedu Berbasis Web  
**Versi:** 1.0  
**Tanggal:** 1 Desember 2026  

---

## 1. Latar Belakang & Tujuan Bisnis

### 1.1 Latar Belakang
Wilayah Eks-Karesidenan Kedu (Kabupaten Magelang, Kota Magelang, Kabupaten Wonosobo, Kabupaten Temanggung, Kabupaten Purworejo, dan Kabupaten Kebumen) memiliki puluhan destinasi wisata unggulan yang beragam—mulai dari wisata sejarah (Candi Borobudur), dataran tinggi (Dieng), hingga wisata pantai (Pantai Menganti). Banyaknya pilihan dengan karakteristik harga tiket, rating, popularitas, fasilitas, dan jarak tempuh yang berbeda sering membuat wisatawan maupun perencana perjalanan kesulitan menentukan destinasi prioritas yang paling sesuai.

### 1.2 Tujuan Produk
1. Membangun aplikasi web Sistem Pendukung Keputusan (SPK) yang membantu pengguna memilih destinasi wisata terbaik di wilayah Eks-Karesidenan Kedu secara objektif.
2. Mengimplementasikan dan membandingkan dua metode Multi-Attribute Decision Making (MADM): **Simple Additive Weighting (SAW)** dan **TOPSIS** secara transparan hingga ke langkah-langkah perhitungannya.
3. Menyediakan analisis komparatif otomatis (selisih peringkat, irisan Top-N, Korelasi Rank Spearman $\rho$, dan Uji Sensitivitas bobot) sebagai bahan evaluasi akademis maupun pengambilan keputusan.

---

## 2. Target Pengguna (User Personas)

| Peran | Deskripsi | Hak Akses Utama |
| :--- | :--- | :--- |
| **Admin / Peneliti** | Pengelola data dan peneliti tugas akhir | Login, CRUD kriteria & bobot, CRUD alternatif destinasi wisata, input/edit matriks nilai, menjalankan perhitungan & uji sensitivitas, ekspor laporan. |
| **Wisatawan / Pengguna Umum** | Pengunjung web yang mencari rekomendasi destinasi wisata | Melihat daftar destinasi, mengubah preferensi bobot (simulasi), melihat hasil rekomendasi SAW & TOPSIS, melihat perbandingan metode, dan mengunduh hasil. |

---

## 3. Ruang Lingkup Fitur Utama

### 3.1 Autentikasi & Manajemen Akses
- Halaman Login untuk Admin/Peneliti (menggunakan email/username dan password).
- Mode publik (tanpa login) untuk Wisatawan agar dapat langsung melihat rekomendasi dan mencoba simulasi pembobotan tanpa mengubah data master.

### 3.2 Manajemen Data (Khusus Admin)
1. **Manajemen Kriteria (`C1`–`C5`+):**
   - Tambah, ubah, dan hapus kriteria.
   - Atribut per kriteria: Kode (`C1`, dst.), Nama Kriteria, Bobot (`w`), Jenis Atribut (`Benefit` / `Cost`), dan Satuan/Keterangan.
   - Validasi otomatis: total seluruh bobot kriteria harus bernilai **100%** (atau `1.0`), atau sistem menyediakan tombol normalisasi bobot otomatis.
2. **Manajemen Alternatif (Destinasi Wisata):**
   - Tambah, ubah, dan hapus destinasi wisata di Eks-Karesidenan Kedu (target awal: 25–30 destinasi).
   - Atribut: Kode (`A1`, dst.), Nama Destinasi, Kabupaten/Kota, Kategori Wisata (Alam/Sejarah/Pantai/Keluarga), dan URL/Sumber Referensi.
3. **Manajemen Matriks Penilaian (Input Nilai):**
   - Tabel matriks interaktif (Baris = Alternatif, Kolom = Kriteria) untuk mengisi/mengedit nilai mentah setiap destinasi terhadap setiap kriteria.
   - Mendukung impor data massal dari CSV/Excel untuk mempercepat pengisian dataset awal.

### 3.3 Alur Perhitungan & Analisis Perbandingan
1. **Pemilihan Mode Perhitungan:**
   - Pengguna dapat melihat perhitungan **SAW saja**, **TOPSIS saja**, atau **Perbandingan SAW vs TOPSIS secara bersamaan** dalam satu halaman dashboard.
2. **Transparansi Langkah Perhitungan (Step-by-Step View):**
   - **SAW:** Menampilkan Matriks Keputusan ($X$), Matriks Normalisasi ($R$), Nilai Preferensi ($V_i$), dan Peringkat.
   - **TOPSIS:** Menampilkan Matriks Keputusan ($X$), Matriks Normalisasi Vektor ($R$), Matriks Terbobot ($Y$), Solusi Ideal Positif ($A^+$) & Negatif ($A^-$), Jarak ($D_i^+, D_i^-$), Nilai Preferensi ($V_i$), dan Peringkat.
3. **Panel Perbandingan Metode:**
   - Tabel komparasi berdampingan: Nilai $V$ SAW, Rank SAW, Nilai $V$ TOPSIS, Rank TOPSIS, Selisih Rank ($d_i$), dan $d_i^2$.
   - Metrik ringkasan: **Korelasi Rank Spearman ($\rho$)**, interpretasi kekuatan korelasi, jumlah sekolah/destinasi dengan peringkat identik, dan persentase irisan **Top-5**.
   - Grafik visualisasi perbandingan skor dan peringkat (Bar Chart / Bump Chart).
4. **Simulasi & Uji Sensitivitas Bobot:**
   - Pengguna dapat menggeser bobot kriteria (misal $\pm 10\%$ atau $\pm 20\%$) dengan auto-normalisasi agar total tetap $100\%$, lalu langsung melihat pergeseran peringkat SAW, TOPSIS, dan nilai Spearman $\rho$.

### 3.4 Output & Ekspor Laporan
- **Tabel Perankingan Akhir:** Dilengkapi fitur pencarian, filter per Kabupaten/Kota, dan pengurutan.
- **Ekspor PDF:** Laporan ringkas berisi bobot yang digunakan, tabel peringkat SAW vs TOPSIS, nilai korelasi Spearman, dan daftar Top-5 rekomendasi.
- **Ekspor Excel (`.xlsx`):** Buku kerja berisi data matriks mentah, detail perhitungan SAW, detail perhitungan TOPSIS, dan tabel perbandingan untuk keperluan verifikasi/lampiran laporan tugas akhir.

---

## 4. Kriteria Penilaian Awal (Studi Kasus Kedu)

| Kode | Nama Kriteria | Jenis | Bobot Awal | Satuan / Skala | Sumber Data |
| :---: | :--- | :---: | :---: | :--- | :--- |
| **C1** | Harga Tiket Masuk | `Cost` | 25% | Rupiah (Rp) | Website resmi / Google Maps |
| **C2** | Rating Pengunjung | `Benefit` | 25% | Skala 1.0 – 5.0 | Google Maps |
| **C3** | Jumlah Ulasan (Popularitas) | `Benefit` | 15% | Jumlah ulasan | Google Maps |
| **C4** | Kelengkapan Fasilitas | `Benefit` | 20% | Skor 1 – 5 | Checklist fasilitas (parkir, toilet, mushola, kuliner, penginapan/spot) |
| **C5** | Jarak dari Pusat Kota Magelang | `Cost` | 15% | Kilometer (km) | Google Maps |

---

## 5. Alur Pengguna (User Flow)

### 5.1 Alur Admin / Peneliti
1. Admin membuka web dan login melalui halaman `/login`.
2. Admin memeriksa/mengatur **Kriteria & Bobot** (memastikan total bobot = 100%).
3. Admin menginput atau mengimpor data **Alternatif Destinasi Wisata** beserta **Nilai Matriks** pada tiap kriteria.
4. Admin masuk ke halaman **Perhitungan & Perbandingan** untuk melihat hasil SAW, TOPSIS, dan metrik perbandingan (Spearman $\rho$, irisan Top-5).
5. Admin menjalankan **Uji Sensitivitas** dengan mengubah skenario bobot dan menyimpan/mengekspor hasilnya ke **PDF** atau **Excel**.

### 5.2 Alur Wisatawan (Publik)
1. Wisatawan membuka halaman utama (Dashboard Rekomendasi).
2. Wisatawan melihat daftar destinasi unggulan Top-5 di Eks-Karesidenan Kedu.
3. Wisatawan dapat memfilter berdasarkan Kabupaten/Kota (Magelang, Wonosobo, Temanggung, Purworejo, Kebumen) atau menyesuaikan slider bobot preferensi (misal mengutamakan harga murah).
4. Sistem menghitung ulang peringkat secara real-time dan menampilkan perbandingan hasil SAW dan TOPSIS beserta penjelasan singkat mengapa destinasi tersebut terpilih.
