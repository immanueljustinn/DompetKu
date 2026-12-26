# Step-by-Step Implementation Tasks — DompetKu

Daftar tugas terstruktur untuk membangun **DompetKu** dari inisialisasi project hingga siap deploy ke Vercel.

---

## Fase 0: Inisialisasi Project & Setup Dasar
- [x] **0.1** Inisialisasi project Next.js (App Router, TypeScript, Tailwind CSS, ESLint) di workspace `my-tracker`.
- [x] **0.2** Install dependensi inti: `@supabase/supabase-js`, `@supabase/ssr`, `recharts`, `lucide-react`, `next-themes`, `zod`, `react-hook-form`, `@hookform/resolvers`, `date-fns`, `sonner`.
- [x] **0.3** Setup `shadcn/ui` dan install komponen dasar (`button`, `card`, `input`, `label`, `select`, `dialog`, `sheet`, `tabs`, `badge`, `progress`, `dropdown-menu`, `avatar`, `skeleton`, `switch`, `separator`, `popover`).
- [x] **0.4** Konfigurasi font, color tokens (Light & Dark mode), dan `ThemeProvider` (`next-themes`) di `src/app/layout.tsx` dengan `lang="id"`.
- [x] **0.5** Buat file `.env.example` berisi `NEXT_PUBLIC_SUPABASE_URL` dan `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

**Kriteria Selesai:** `npm run dev` berjalan normal tanpa error, Light/Dark mode aktif, komponen `shadcn/ui` siap dipakai.

---

## Fase 1: Database Schema, SQL Migration & Supabase Client
- [x] **1.1** Buat file migrasi SQL `supabase/migrations/001_initial_schema.sql`:
  - Tabel `profiles`, `wallets`, `categories`, `transactions`, `budgets`, `recurring_schedules`.
  - Index performa pada `user_id`, `date`, `month`, dan `next_due_date`.
  - Database trigger / function untuk menjaga saldo `wallets` tetap sinkron saat `INSERT`/`UPDATE`/`DELETE` di `transactions` (termasuk `transfer`).
  - Trigger otomatis membuat row `profiles` saat user baru mendaftar via Supabase Auth.
  - Kebijakan **Row Level Security (RLS)** di semua tabel (`auth.uid() = user_id`).
- [x] **1.2** Buat helper Supabase SSR di `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, dan `src/lib/supabase/middleware.ts`.
- [x] **1.3** Buat `src/proxy.ts` (konvensi Next.js 16 pengganti `src/middleware.ts`) untuk refresh session Supabase dan proteksi route (dengan pengecualian jika Mode Demo aktif via cookie/state).

**Kriteria Selesai:** File SQL valid, siap dijalankan langsung di Supabase SQL Editor; utilitas client/server Supabase siap digunakan.

---

## Fase 2: Domain Types, Formatters & Data Layer (Supabase + Mode Demo)
- [x] **2.1** Definisikan tipe TypeScript inti di `src/types/finance.ts` (`Wallet`, `Category`, `Transaction`, `Budget`, `RecurringSchedule`, `DashboardSummary`, dll.).
- [x] **2.2** Buat utilitas format IDR (`formatRupiah`, `parseRupiahInput`), helper tanggal Bahasa Indonesia (`date-fns/locale`), serta katalog ikon & warna kategori/dompet (`src/lib/constants.ts`, `src/lib/format.ts`).
- [x] **2.3** Buat skema validasi Zod untuk semua form (`wallet`, `category`, `transaction`, `budget`, `recurring`) di `src/lib/validations.ts`.
- [x] **2.4** Buat *seed data* realistis untuk Mode Demo dan opsi onboarding user baru di `src/lib/seed-data.ts` (3 dompet generik, 14 kategori lengkap, transaksi 6 bulan terakhir, budget bulan berjalan, jadwal rutin termasuk 2 jadwal jatuh tempo).
- [x] **2.5** Implementasikan abstraksi data layer (`FinanceDataProvider` / context + repository interface) dan komponen `CategoryFormDialog` (tambah/edit kategori custom berdasarkan Pemasukan/Pengeluaran):
  - `DemoRepository` (berbasis `localStorage`, lengkap dengan fungsi rekonsiliasi saldo & reset demo).
  - `SupabaseRepository` (query & mutasi ke tabel Supabase + onboarding seed helpers).

**Kriteria Selesai:** Seluruh operasi CRUD bekerja konsisten lewat satu interface hook/context baik di Mode Demo maupun saat login Supabase.

---

## Fase 3: Landing Page, Autentikasi Google & Onboarding
- [x] **3.1** Bangun Landing Page (`/`) yang rapi & *portfolio-ready*:
  - Hero section dengan CTA **"Coba Mode Demo"** dan **"Masuk dengan Google"**.
  - Preview fitur utama (Multi-Dompet, Budget Bulanan, Pengingat Rutin, Grafik Arus Kas).
  - Toggle Light/Dark mode di header.
- [x] **3.2** Buat halaman `/login` dengan tombol Google OAuth + opsi masuk Mode Demo.
- [x] **3.3** Buat route handler `/auth/callback/route.ts` untuk menukar *auth code* Supabase menjadi session.
- [x] **3.4** Buat modal/flow **Onboarding Wizard 3 Langkah** (khusus user Google baru yang belum memiliki data): Langkah 1 Profil & Kategori → Langkah 2 Dompet & Saldo Awal (form dinamis) → Langkah 3 Ringkasan Konfirmasi (data contoh khusus di Mode Demo).

**Kriteria Selesai:** Pengunjung bisa masuk ke Mode Demo dengan 1 klik, dan alur login Google OAuth terhubung dengan benar ke Supabase Auth.

---

## Fase 4: App Shell & Navigasi Responsif
- [x] **4.1** Buat layout terproteksi `(main)/layout.tsx` untuk halaman aplikasi utama.
- [x] **4.2** Buat **Sidebar Desktop** (logo DompetKu, navigasi menu, tombol utama "+ Catat Transaksi", info user/demo, theme toggle).
- [x] **4.3** Buat **Bottom Navigation Bar Mobile** + tombol cepat "+ Catat Transaksi" (FAB / tombol tengah) dan menu drawer "Lainnya".
- [x] **4.4** Buat **Demo Mode Banner** (tampil hanya saat Mode Demo) dengan tombol "Reset Data Demo" dan "Masuk dengan Google".

**Kriteria Selesai:** Navigasi mulus di desktop maupun layar HP tanpa overlap konten; modal catat transaksi bisa dipicu dari halaman mana pun.

---

## Fase 5: Manajemen Dompet & Kategori
- [x] **5.1** Halaman `/wallets`:
  - Kartu total saldo gabungan & grid kartu per dompet (Cash, Bank, E-Wallet).
  - Modal tambah/edit dompet & arsip/hapus dompet.
  - Tombol cepat **"Transfer Antar Dompet"** yang membuka form transaksi dengan tipe `transfer`.
- [x] **5.2** Halaman `/categories`:
  - Tab **Pengeluaran** dan **Pemasukan**.
  - Modal tambah/edit kategori dengan pemilih ikon & warna.
  - Proteksi/arsip jika kategori sudah dipakai oleh transaksi.
- [x] **5.3** Polish UI/UX Landing Page (`/`) mengadopsi elemen terbaik dari desain Stitch sambil mempertahankan kekuatan yang sudah ada:
  - Hero copy lebih spesifik (*"Catat Rupiah Harian, Kendalikan Anggaran."*) sambil mempertahankan eyebrow badge, trust note `ShieldCheck`, dan komponen interaktif `DemoModeButton` + `GoogleSignInButton`.
  - Hero preview card: pertahankan blok saldo `primary-container` & ringkasan Pemasukan/Pengeluaran, tambahkan strip 3 dompet (`BCA`, `GoPay`, `Tunai` — ringkas 2 kolom di mobile) serta badge persentase status anggaran (`bg-warning-container`, dll.).
  - Features section: ubah ke **Bento Grid asimetris** (`7/5` & `5/7` di desktop) dengan ikon warna semantik + *micro-visual* (chip `BCA → GoPay` + nominal transfer, pill legenda status anggaran `Aman <80% | 80–99% | ≥100%`), dan layout list horizontal hemat ruang di mobile.
  - Bottom CTA: gunakan copy yang lebih konkret (*3 dompet, riwayat 3 bulan, siap uji tanpa login*) dengan tombol `Coba Mode Demo` + `Masuk dengan Google`.
  - Pertahankan sticky header + blur, ukuran tombol sentuh yang nyaman, serta token semantik Tailwind v4 di `globals.css`.

**Kriteria Selesai:** User dapat mengelola dompet dan kategori custom, serta melihat perubahan langsung di form transaksi.

---

## Fase 6: Pencatatan & Riwayat Transaksi
- [x] **6.1** Buat komponen **TransactionFormDialog** (mendukung tambah & edit untuk Pemasukan, Pengeluaran, dan Transfer antar dompet dengan validasi Zod).
- [x] **6.2** Halaman `/transactions`:
  - Filter bar: Bulan kalender, Tipe transaksi, Dompet, Kategori, dan pencarian catatan.
  - Ringkasan singkat hasil filter (total masuk & keluar, mengecualikan transfer).
  - Daftar transaksi terkelompok per tanggal dengan aksi Edit dan Hapus (beserta dialog konfirmasi hapus).

**Kriteria Selesai:** Transaksi dapat ditambah, diedit, difilter, dan dihapus; saldo dompet asal/tujuan selalu akurat dan transfer tidak masuk hitungan pemasukan/pengeluaran.

---

## Fase 7: Anggaran (Budget) Bulanan & Transaksi Berulang
- [x] **7.1** Halaman `/budgets`:
  - Selector bulan kalender + ringkasan total anggaran vs total terpakai.
  - Daftar kartu anggaran per kategori pengeluaran dengan progress bar berwarna (`<80%` hijau, `80–99%` kuning, `>=100%` merah).
  - Modal tambah/edit/hapus anggaran + tombol **"Salin dari Bulan Lalu"**.
- [x] **7.2** Halaman `/recurring`:
  - Bagian **"Perlu Konfirmasi"** untuk jadwal yang `next_due_date <= hari ini` dengan tombol **"Konfirmasi & Catat"** dan **"Lewati"**.
  - Daftar semua jadwal aktif/nonaktif dengan aksi tambah, edit, toggle aktif, dan hapus.

**Kriteria Selesai:** Budget menghitung realisasi pengeluaran secara akurat per bulan kalender; konfirmasi jadwal rutin otomatis membuat transaksi, memperbarui saldo dompet, dan memajukan tanggal jatuh tempo berikutnya.

---

## Fase 8: Dashboard, Grafik & Pengaturan
- [x] **8.1** Halaman `/dashboard`:
  - Selector bulan kalender.
  - 4 KPI Cards (Total Saldo, Pemasukan, Pengeluaran, Arus Kas Bersih).
  - Banner/widget pengingat jadwal rutin yang jatuh tempo (dengan tombol konfirmasi langsung).
  - Grafik **Tren Arus Kas 6 Bulan Terakhir** (Recharts Bar/Area Chart, responsif & mendukung Dark Mode).
  - Grafik **Pengeluaran per Kategori** (Recharts Donut/Pie Chart).
  - Ringkasan progres Budget bulan ini & daftar 5 transaksi terbaru.
- [x] **8.2** Halaman `/settings`:
  - Info profil (atau status Mode Demo).
  - Pilihan tema (Terang / Gelap / Sistem).
  - Aksi muat ulang data contoh / reset data demo & tombol Logout.

**Kriteria Selesai:** Dashboard menampilkan seluruh ringkasan dan grafik secara akurat, responsif, dan langsung terupdate ketika transaksi/budget/jadwal berubah.

---

## Fase 9: Polish, Verifikasi & Kesiapan Deploy Vercel
- [x] **9.1** Audit responsivitas (mobile 375px & desktop 1440px), Light/Dark mode, *loading skeleton*, dan *empty states*.
  - [x] **9.1a — Prioritas 1 (Dampak Terbesar):**
    - `/transactions`: sembunyikan deskripsi & CTA `+ Catat Transaksi` header duplikatif di mobile, ringkas filter bar ke 1 baris (`MonthSelector` + tombol `Filter` ber-badge + input cari) dengan filter Tipe/Dompet/Kategori di bottom `Sheet` (`flex-wrap`), padatkan 3 kartu ringkasan menjadi 1 strip kompak (`Masuk` | `Keluar` + baris tipis `Arus Kas Bersih`), serta pindahkan aksi `Edit`/`Hapus` baris mobile ke `TransactionDetailDialog`.
    - `DemoModeBanner`: ringkas menjadi 1 baris tipis di mobile (`Mode Demo` + tombol `Masuk Google`).
  - [x] **9.1b — Prioritas 2 (Hierarki & Scroll):**
    - `/dashboard`: naikkan **Transaksi Terbaru** ke atas Ringkasan Anggaran di mobile (`order-1 lg:order-2`), batasi banner jadwal jatuh tempo mobile ke 1–2 item teratas + tautan *"Lihat semua"*, serta dukung tap-highlight & nominal ringkas di legenda chart kategori.
    - `/recurring`: padatkan 3 KPI menjadi 1 strip `grid-cols-3` di mobile (atau tampilkan **Perlu Konfirmasi** paling atas saat ada jadwal jatuh tempo), dan ratakan tombol `Lewati` + `Konfirmasi & Catat` (`flex-1`, `h-10`).
    - `/budgets`: sembunyikan 3 pill legenda statis di mobile (`hidden sm:flex`), padatkan ringkasan total mobile, dan perbesar tombol `Edit`/`Hapus` kartu ke minimal `h-9` / `h-10` di mobile.
  - [x] **9.1c — Prioritas 3 (Poles Konsistensi & Global Sensor Saldo):**
    - Global sensor saldo (Privacy Mode): tambah `useBalanceVisibility` + `useFormatRupiah` (`localStorage`, sinkron antar tab) dan tombol ikon mata `BalanceVisibilityToggle` di `MobileHeader` & `DesktopSidebar` untuk menyensor seluruh nominal (`Rp ••••••` / `••••`) di semua halaman, chart, tooltip, `title`, `sr-only`, modal detail, serta preview saldo dompet pada form.
    - Global button & modal footer: hapus `bg-clip-padding` pada `Button` (`src/components/ui/button.tsx`) agar tinggi visual tombol solid (`Simpan` / `Hapus` / `Ya, Lewati`) sejajar penuh dengan tombol `outline` (`Batal`), dan naikkan tinggi tombol footer modal di mobile ke `h-10 sm:h-9`.
    - Global dialog & safe area: pertegas scrim `DialogOverlay` (`bg-black/40 dark:bg-black/60`), tambahkan `max-h-[90dvh] overflow-y-auto` pada `TransactionDetailDialog` & form dialog, serta `env(safe-area-inset-bottom)` di `SheetContent` drawer `Lainnya`.
    - `/wallets`: rapikan 2 tombol header sejajar 2 kolom di mobile dengan label singkat, dan naikkan tombol ikon aksi kartu ke `size-10`.
    - `/categories`: jadikan ringkasan total 1 baris horizontal di mobile, sejajarkan tombol `+ Tambah`, dan perbesar tombol aksi ke `size-10`.
    - `/settings`: ubah pemilih tema mobile ke `grid-cols-3` kompak, item statistik ke-5 `col-span-2 sm:col-span-1`, tombol `Unduh JSON`/`Excel` 2 kolom, dan tombol `Reset`/`Keluar` full-width di `< sm`.
    - Landing (`/`) & Login (`/login`): rapikan nominal preview hero (`truncate` / `text-xs sm:text-base`), samakan copy *"riwayat 6 bulan"*, padatkan padding vertikal section mobile, dan perluas area sentuh link `Beranda` di `/login`.
- [x] **9.2** Audit copywriting (Bahasa Indonesia & Bahasa Inggris) berdasarkan aturan antislop-copywriting (`docs/DESIGN.md`: personal, jujur, jelas, tanpa klaim berlebihan).
  - [x] **9.2a — Prioritas 1 (HIGH / Hard Gate):**
    - [x] **[R-02] Hapus em dash (`—`) pada prose & label UI (ID & EN):** ganti dengan koma, titik, atau titik dua di `src/lib/i18n/messages/{id,en}/public.ts` (`landing.ctaDesc`), `src/lib/i18n/messages/{id,en}/core.ts` (`shell.demoBannerDesc`), `src/lib/i18n/messages/{id,en}/recurring.ts` (`subtitle`, `formDesc`), dan `src/lib/i18n/messages/en/categories.ts` (`totalIncomeMonth`, `totalExpenseMonth`).
    - [x] **[R-02] Hapus em dash (`—`) pada metadata, ekspor, dan catatan rutin:** perbaiki `pageTitles.*` di `src/lib/i18n/messages/{id,en}/core.ts`, `metadata.title.default` di `src/app/layout.tsx`, judul 7 halaman di `src/app/(main)/*/page.tsx` (hilangkan tabrakan `"Halaman — DompetKu"` dengan `template: "%s | DompetKu"`), judul laporan Excel di `src/lib/export-data.ts`, serta format catatan transaksi berulang di `src/lib/data/demo-repository.ts` dan `src/lib/data/supabase-repository.ts` (seluruhnya diseragamkan menggunakan `|`).
    - [x] **[R-02, R-37] Seragamkan sapaan Bahasa Indonesia (`Anda` vs `kamu`/`-mu`):** diseragamkan ke `Anda` di seluruh `src/lib/i18n/messages/id/*.ts`.
    - [x] **[R-02] Perbaiki frasa terjemahan kaku & pengulangan kata (ID & EN):** ubah pengulangan `"for ... for"` di `src/lib/i18n/messages/en/budgets.ts` (`confirmDeleteDescPrefix`/`confirmDeleteDescMonth`, ganti `"for"` kedua menjadi `"in"`), ubah `"siap uji tanpa login"` menjadi `"siap dicoba tanpa login"` di `id/public.ts`, `"Kategori custom"` menjadi `"Kategori kustom"` di `id/categories.ts`, dan `"Backup JSON"` menjadi `"Cadangan JSON"` di `id/settings.ts`.
  - [x] **9.2b — Prioritas 2 (MEDIUM / Purpose-Gate):**
    - [x] **[R-08] Hapus panah dekoratif (`→`) dari string tautan dashboard (ID & EN):** bersihkan `seeAllDue` dan `seeAllBudgets` di `src/lib/i18n/messages/{id,en}/dashboard.ts` agar konsisten dengan tautan lain (`Lihat Semua`, `Kelola Jadwal`) dan tidak dibacakan literal oleh screen reader.
  - [x] **9.2c — Prioritas 3 (LOW / Quality Locks):**
    - [x] **[R-16] Hapus buzzword terlarang `"effortless"` (EN):** `landing.featuresTitle` diubah menjadi `"Built for clear, honest daily tracking"`.
    - [x] **[R-15] Perjelas CTA & kata ajakan generik:** `"explore"` pada `landing.ctaDesc` diubah menjadi `"test"`; label `"Coba Mode Demo"` / `"Try Demo Mode"` dipertahankan agar konsisten dengan banner dan dokumentasi.
    - [x] **[R-16] Pertajam headline generik & kurangi klaim subjektif berulang (ID & EN):** headline diubah menjadi `"Catat Keuangan Harian, Kendalikan Anggaran."` / `"Track Daily Spending, Stay on Budget."`, serta klaim subjektif `"calm"`/`"tenang"` dihapus dari `login.*` dan `landing.*`.
    - [x] **[R-16] Ganti kata sifat kosong `"securely"` / `"aman"` dengan konteks konkret:** `login.footerRight` dan `landing.ctaDesc` diperbarui dengan konteks nyata (`Supabase Auth` + `RLS` per akun).
- [x] **9.3** Jalankan `npm run lint` dan `npm run build` untuk memastikan nol error TypeScript, ESLint, maupun build Next.js.
- [x] **9.4** Uji alur end-to-end di browser (Mode Demo: landing → dashboard → tambah pemasukan/pengeluaran/transfer → cek saldo & grafik → atur budget → konfirmasi transaksi berulang → reset demo).
- [x] **9.5** Tulis `README.md` lengkap (deskripsi portfolio, fitur, tech stack, cara menjalankan lokal, panduan setup Supabase Google OAuth & SQL migration, serta deploy ke Vercel).

**Kriteria Selesai:** Aplikasi siap di-push ke GitHub dan di-deploy ke Vercel sebagai portfolio.

---

## Backlog (PR Fase Berikutnya)
- [ ] **PR-1** Fitur **Target Tabungan (Savings Goals)** (schema tabel `savings_goals`, halaman `/goals`, tambah target, setor dari dompet, indikator progres di dashboard).
