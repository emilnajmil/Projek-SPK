# Konteks Proyek & Protokol Agent (CONTEXT.md)

> **Catatan untuk AI Agent:** Baca dokumen ini terlebih dahulu sebelum mengumpulkan data, menulis kode, atau melakukan analisis pada proyek ini.

## 1. Identitas & Tujuan Proyek
- **Judul:** Perbandingan Metode Simple Additive Weighting (SAW) dan TOPSIS dalam Sistem Pendukung Keputusan Pemilihan Destinasi Wisata di Wilayah Eks-Karesidenan Kedu Berbasis Web
- **Tujuan Akademis:** Tugas Akhir Mata Kuliah Sistem Pendukung Keputusan (SPK). Fokus utama penilaian dosen adalah **ketepatan matematis metode SAW & TOPSIS**, **analisis perbandingan kedua metode**, serta **implementasi web yang transparan**.
- **Tech Stack Final:** Next.js (App Router, TypeScript) + Tailwind CSS + Prisma ORM + MySQL (`DOUBLE` untuk nilai desimal) + Recharts + SheetJS (`xlsx`) + `jspdf` + Vitest.

---

## 2. Batasan Masalah (Scope & Boundaries)
1. **Batasan Wilayah:** Hanya mencakup destinasi wisata di wilayah **Eks-Karesidenan Kedu**, yaitu:
   - Kabupaten Magelang
   - Kota Magelang
   - Kabupaten Wonosobo
   - Kabupaten Temanggung
   - Kabupaten Purworejo
   - Kabupaten Kebumen
2. **Batasan Alternatif:** Target **25–30 destinasi wisata** unggulan yang representatif dan proporsional dari keenam kabupaten/kota tersebut (kode `A1`–`A30`).
3. **Batasan Data Matriks:** Seluruh nilai kriteria ($x_{ij}$) wajib berupa **angka numerik positif ($x_{ij} > 0$)** untuk menghindari pembagian dengan nol pada normalisasi *Cost* metode SAW dan normalisasi vektor TOPSIS. (Jika ada tiket masuk gratis, gunakan nilai minimal yang disepakati secara konsisten, misal `1` atau `1000` dengan catatan khusus di laporan—atau gunakan kriteria biaya parkir/akses agar $> 0$).
4. **Batasan Metode:** Hanya membandingkan **SAW** dan **TOPSIS** (Hwang & Yoon, 1981) dengan bobot kriteria yang jumlah totalnya wajib `1.0` (`100%`).

---

## 3. Definisi Operasional Kriteria (`C1`–`C5`)

| Kode | Kriteria | Jenis | Bobot Awal | Definisi Operasional & Sumber |
| :---: | :--- | :---: | :---: | :--- |
| **C1** | Harga Tiket Masuk | `cost` | `0.25` | Harga tiket masuk reguler/hari biasa dalam Rupiah (Rp) dari situs resmi pengelola, Dispar, atau Google Maps. |
| **C2** | Rating Pengunjung | `benefit` | `0.25` | Rating rata-rata pada Google Maps (skala `1.0` – `5.0`). |
| **C3** | Jumlah Ulasan | `benefit` | `0.15` | Total jumlah ulasan (*reviews*) di Google Maps sebagai proksi popularitas (minimal destinasi memiliki ulasan memadai agar rating tidak bias). |
| **C4** | Kelengkapan Fasilitas | `benefit` | `0.20` | Skor `1`–`5` berdasarkan checklist 5 fasilitas: (1) Area Parkir, (2) Toilet Umum, (3) Mushola/Tempat Ibadah, (4) Area Kuliner/Warung, (5) Spot Foto/Pusat Informasi/Penginapan. |
| **C5** | Jarak Tempuh | `cost` | `0.15` | Jarak berkendara tercepat (km) dari titik pusat wilayah Kedu (**Alun-Alun Kota Magelang**) berdasarkan rute Google Maps. |

---

## 4. Protokol Scraping & Pengumpulan Data (WAJIB DIPATUHI AGENT)

Saat diperintahkan mengumpulkan atau memverifikasi data destinasi wisata:
1. **Dilarang Mengarang Angka:** Jangan pernah menebak atau mengasumsikan harga tiket, rating, jumlah ulasan, atau jarak. Jika data tidak ditemukan setelah pencarian, isi dengan `PERLU_VERIFIKASI` dan laporkan ke pengguna.
2. **Hierarki Sumber Data:**
   - **Sumber Utama/Resmi:** Website resmi pengelola wisata (mis. Taman Wisata Candi untuk Borobudur), portal Dinas Pariwisata kabupaten terkait, atau BPS/Open Data daerah.
   - **Sumber Sekunder Terstruktur:** Halaman Google Maps (untuk rating, jumlah ulasan, jarak dari Alun-Alun Kota Magelang, dan checklist fasilitas).
3. **Kepatuhan Etika & Anti-Bot:**
   - Gunakan `search_web`, browser subagent, atau skrip pada halaman publik.
   - Jika menemui CAPTCHA, *login wall*, atau pemblokiran anti-bot, **berhenti dan laporkan** (dilarang keras melakukan bypass).
4. **Wajib Catat Metadata:** Setiap baris data wajib menyertakan `sumber_url` dan tanggal pengambilan data (`tanggal_ambil`) agar dapat dipertanggungjawabkan pada Bab 3 laporan.
5. **Format Output Kerja:** Simpan hasil pengumpulan data ke `data/destinasi_kedu.csv` (dan/atau `.xlsx`) agar dapat diperiksa pengguna sebelum dimasukkan ke `prisma/seed.ts`.

---

## 5. Protokol Analisis, Validasi & Uji Sensitivitas

1. **Verifikasi Perhitungan Manual (Wajib):**
   - Sebelum ditampilkan ke UI, modul `src/lib/spk/` wajib lolos *unit test* (`vitest`) melawan studi kasus hitungan manual Excel dengan toleransi $\le 10^{-6}$.
2. **Metrik Perbandingan SAW vs TOPSIS:**
   - Tabel komparasi nilai preferensi $V_{\text{SAW}}$ vs $V_{\text{TOPSIS}}$ dan peringkat masing-masing.
   - Selisih peringkat ($d_i$) dan $d_i^2$.
   - **Korelasi Rank Spearman ($\rho$):** Menggunakan rumus $1 - \frac{6\sum d_i^2}{m(m^2-1)}$ (atau korelasi Pearson pada vektor peringkat jika terdapat peringkat kembar/*ties*).
   - **Irisan Top-5:** Persentase kesamaan destinasi yang masuk 5 besar di kedua metode.
   - **Peringkat Identik:** Jumlah destinasi yang memiliki nomor peringkat sama persis.
3. **Aturan Uji Sensitivitas Bobot:**
   - Definisi pergeseran bobot harus konsisten: menggunakan perubahan **relatif** (misal $\pm 10\%$ dan $\pm 20\%$ dari bobot awal kriteria target $w_k$, sehingga $w'_k = w_k \times (1 \pm 0.10)$ atau $(1 \pm 0.20)$).
   - **Normalisasi Ulang Wajib:** Setelah satu kriteria diubah, seluruh bobot kriteria dinormalkan ulang ($w''_j = w'_j / \sum w'_t$) agar total bobot tetap tepat `1.0` (`100%`).
   - Catat perubahan Top-1, Top-5, dan nilai Spearman $\rho$ pada setiap skenario.
4. **Kejujuran Keterbatasan Data (Untuk Bab 3 & Bab 5):**
   - Akui secara transparan bahwa rating & jumlah ulasan Google Maps merupakan *user-generated content* (rentan bias), sehingga pemilihan destinasi diprioritaskan pada objek wisata populer dengan jumlah ulasan besar.
