# Software Requirements Specification (SRS)

**Proyek:** SPK Pemilihan Destinasi Wisata Eks-Karesidenan Kedu (SAW vs TOPSIS)  
**Standar Acuan:** IEEE 830 (disesuaikan untuk Tugas Akhir)  
**Versi:** 1.0  

---

## 1. Pendahuluan

### 1.1 Tujuan Dokumen
Dokumen ini mendefinisikan kebutuhan fungsional dan non-fungsional secara formal untuk pembangunan sistem pendukung keputusan berbasis web yang membandingkan metode **Simple Additive Weighting (SAW)** dan **Technique for Order of Preference by Similarity to Ideal Solution (TOPSIS)**.

### 1.2 Batasan Sistem
- Wilayah studi kasus dibatasi pada destinasi wisata di Eks-Karesidenan Kedu (Kab. Magelang, Kota Magelang, Kab. Wonosobo, Kab. Temanggung, Kab. Purworejo, dan Kab. Kebumen).
- Nilai setiap alternatif terhadap kriteria harus berupa nilai numerik positif ($x_{ij} > 0$) untuk menghindari pembagian dengan nol pada normalisasi *Cost* SAW dan normalisasi vektor TOPSIS.

---

## 2. Kebutuhan Fungsional (Functional Requirements)

| ID | Kategori | Deskripsi Kebutuhan | Prioritas |
| :--- | :--- | :--- | :---: |
| **FR-01** | Autentikasi | Sistem harus menyediakan fitur login dan logout bagi Admin menggunakan kredensial yang terenkripsi. | Wajib |
| **FR-02** | Kriteria | Admin dapat melihat, menambah, mengubah, dan menghapus data kriteria beserta bobot ($w_j$) dan atribut (`benefit`/`cost`). | Wajib |
| **FR-03** | Validasi Bobot | Sistem harus memvalidasi agar jumlah total seluruh bobot kriteria aktif sama dengan `1.0` (100%) sebelum perhitungan dijalankan. | Wajib |
| **FR-04** | Alternatif | Admin dapat melihat, menambah, mengubah, dan menghapus data destinasi wisata (alternatif) beserta informasi kabupaten/kota dan kategorinya. | Wajib |
| **FR-05** | Matriks Nilai | Admin dapat mengisi dan memperbarui nilai $x_{ij}$ untuk setiap pasangan alternatif dan kriteria melalui antarmuka tabel matriks maupun impor CSV/Excel. | Wajib |
| **FR-06** | Engine SAW | Sistem harus menghitung nilai normalisasi $r_{ij}$, nilai preferensi $V_i$, dan peringkat akhir berdasarkan algoritma SAW secara akurat. | Wajib |
| **FR-07** | Engine TOPSIS | Sistem harus menghitung matriks normalisasi $r_{ij}$, matriks terbobot $y_{ij}$, solusi ideal $A^+/A^-$, jarak $D_i^+/D_i^-$, nilai preferensi $V_i$, dan peringkat akhir TOPSIS. | Wajib |
| **FR-08** | Komparasi | Sistem harus menampilkan perbandingan peringkat SAW dan TOPSIS secara bersamaan dalam satu tabel, termasuk selisih peringkat ($d_i$), $d_i^2$, Irisan Top-5, dan Korelasi Rank Spearman ($\rho$). | Wajib |
| **FR-09** | Transparansi | Pengguna dapat melihat rincian tabel langkah demi langkah (matriks $X$, $R$, $Y$, $A^+$, $A^-$, $D^+$, $D^-$) untuk keperluan verifikasi perhitungan manual. | Wajib |
| **FR-10** | Sensitivitas | Sistem harus menyediakan fitur simulasi perubahan bobot (uji sensitivitas) yang menghitung ulang SAW, TOPSIS, dan Spearman $\rho$ tanpa menimpa data bobot master di database (kecuali Admin menekan tombol simpan). | Wajib |
| **FR-11** | Ekspor Laporan | Pengguna dapat mengunduh hasil perhitungan dan perbandingan dalam format **PDF** dan **Excel (.xlsx)**. | Wajib |
| **FR-12** | Filter Publik | Pengguna umum dapat memfilter hasil peringkat berdasarkan Kabupaten/Kota atau kategori wisata. | Opsional |

---

## 3. Kebutuhan Non-Fungsional (Non-Functional Requirements)

| ID | Kategori | Deskripsi Kebutuhan | Target Metrik |
| :--- | :--- | :--- | :--- |
| **NFR-01** | Akurasi Numerik | Perhitungan SAW, TOPSIS, dan Spearman $\rho$ harus menggunakan presisi floating-point minimal 6 angka di belakang koma pada proses internal, dan hasil identik dengan perhitungan manual Excel (toleransi selisih $\le 10^{-6}$). | 100% sesuai hitungan manual |
| **NFR-02** | Performa | Proses kalkulasi SAW, TOPSIS, dan perbandingan untuk 25–100 alternatif harus selesai dalam waktu singkat. | $< 500\text{ ms}$ |
| **NFR-03** | Keamanan | Password Admin disimpan menggunakan hashing (bcrypt/argon2). Rute mutasi data (`POST/PUT/DELETE`) dilindungi validasi sesi/token. | Tidak ada mutasi tanpa autentikasi |
| **NFR-04** | Usabilitas | Antarmuka responsif dan dapat digunakan dengan baik pada layar desktop maupun perangkat mobile. | Mendukung viewport $\ge 360\text{px}$ |
| **NFR-05** | Reliabilitas | Sistem harus menangani kondisi batas (*edge case*) seperti nilai kriteria `0` pada atribut *Cost* atau pembagi `0` dengan pesan error yang jelas, bukan crash aplikasi. | Zero unhandled exceptions |
