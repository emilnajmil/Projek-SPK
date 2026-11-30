# SPK Pemilihan Destinasi Wisata Eks-Karesidenan Kedu (SAW vs TOPSIS)

**Judul Tugas Akhir:**  
*Perbandingan Metode Simple Additive Weighting (SAW) dan TOPSIS dalam Sistem Pendukung Keputusan Pemilihan Destinasi Wisata di Wilayah Eks-Karesidenan Kedu Berbasis Web*

**Tech Stack:** Next.js (App Router, TypeScript) · Tailwind CSS · Prisma ORM · MySQL · Recharts · Vitest

---

## Panduan Dokumen Proyek (`.agent/`)

Bagi pengembang maupun AI Agent yang bekerja di repositori ini, baca dokumen berikut secara berurutan:

1. **[CONTEXT.md](.agent/CONTEXT.md)** — **Wajib dibaca pertama.** Berisi batasan masalah, definisi operasional kriteria (`C1`–`C5`), aturan ketat scraping/pengumpulan data, serta protokol analisis & uji sensitivitas.
2. **[PRD.md](.agent/PRD.md)** — *Product Requirements Document*: fitur utama, target pengguna, dan alur pengguna (*user flow*).
3. **[SRS.md](.agent/SRS.md)** — *Software Requirements Specification*: spesifikasi formal kebutuhan fungsional (`FR`) dan non-fungsional (`NFR`).
4. **[SDD.md](.agent/SDD.md)** — *Software Design Document*: arsitektur sistem, struktur folder, skema database MySQL, endpoint API, dan rumus matematis SAW, TOPSIS, serta Spearman $\rho$.
5. **[PLAN.md](.agent/PLAN.md)** — Rencana implementasi bertahap dari Fase 0 (pengumpulan data) hingga Fase 4 (dashboard & ekspor laporan).
