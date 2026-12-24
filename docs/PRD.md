# Product Requirements Document (PRD) — DompetKu

**Versi:** 1.0 (MVP)  
**Status:** Disetujui untuk Implementasi  
**Target Deployment:** Vercel + Supabase  

---

## 1. Ringkasan Produk

**DompetKu** adalah aplikasi web pelacakan keuangan pribadi (*personal finance tracker*) berbahasa Indonesia dengan mata uang Rupiah (IDR). Aplikasi ini dirancang untuk membantu pengguna mencatat pemasukan, pengeluaran, transfer antar dompet, memantau anggaran bulanan, serta mengelola pengingat transaksi rutin.

Selain untuk penggunaan pribadi sehari-hari, DompetKu juga dirancang sebagai **proyek portfolio** yang siap di-deploy ke Vercel. Oleh karena itu, aplikasi mendukung **multi-user** (login Google) sekaligus **Mode Demo interaktif tanpa login** agar pengunjung atau *recruiter* dapat langsung mengeksplorasi seluruh fitur dengan data contoh yang realistis.

---

## 2. Target Pengguna

1. **Pengguna Pribadi (Authenticated User)**
   - Masuk menggunakan akun Google.
   - Mengelola keuangan pribadi di HP maupun laptop secara tersinkronisasi melalui cloud (Supabase).
2. **Pengunjung Portfolio / Recruiter (Demo User)**
   - Ingin melihat tampilan dan mencoba interaksi aplikasi dengan cepat tanpa perlu mendaftar atau login.
   - Menggunakan Mode Demo yang berjalan sepenuhnya di sisi browser (`localStorage`).

---

## 3. Ruang Lingkup (Scope)

### 3.1 In-Scope (MVP)
- Landing page & autentikasi Google OAuth (Supabase Auth).
- Mode Demo interaktif berbasis `localStorage` (tidak menyentuh database Supabase).
- Onboarding user baru: opsi muat *seed data* contoh atau mulai bersih dengan dompet & kategori bawaan.
- Manajemen multi-dompet (Tunai/Cash, Bank, E-Wallet) + transfer antar dompet.
- Pencatatan transaksi ringkas & cepat (pemasukan, pengeluaran, transfer).
- Kategori bawaan & kategori custom (dengan ikon & warna).
- Anggaran (budget) bulanan per kategori pengeluaran dengan indikator progres.
- Jadwal transaksi berulang sebagai pengingat (memerlukan konfirmasi user sebelum tercatat sebagai transaksi).
- Dashboard ringkasan & visualisasi grafik (Recharts).
- Antarmuka Bahasa Indonesia, mata uang IDR, Light & Dark mode, responsif (sidebar desktop + bottom nav mobile).

### 3.2 Out-of-Scope (Fase Berikutnya / PR)
- **Target Tabungan (Savings Goals)** — direncanakan sebagai fase/PR berikutnya setelah MVP stabil.
- Multi-mata uang & multi-bahasa.
- Upload foto struk / lampiran transaksi.
- Catatan utang & piutang.
- Export/Import CSV, Excel, atau PDF.
- Eksekusi transaksi berulang otomatis via cron job.

---

## 4. Tech Stack & Arsitektur

| Layer | Teknologi |
|---|---|
| Framework | Next.js (App Router, TypeScript) |
| Styling & UI | Tailwind CSS, `shadcn/ui`, `lucide-react`, `next-themes` |
| Visualisasi Data | Recharts |
| Validasi & Form | React Hook Form + Zod |
| Backend & Database | Supabase (PostgreSQL, Row Level Security) |
| Autentikasi | Supabase Auth (Google OAuth) + `@supabase/ssr` |
| Hosting | Vercel |

### Arsitektur Data Abstraction (Supabase & Mode Demo)
Untuk memastikan Mode Demo memiliki perilaku identik dengan mode login tanpa duplikasi logika UI, aplikasi menggunakan pola **Data Provider / Repository**:
- **`SupabaseDataService`**: Berkomunikasi dengan PostgreSQL Supabase (dilindungi RLS) ketika user login dengan Google.
- **`DemoDataService`**: Menyimpan dan memanipulasi data di `localStorage` browser dengan *seed data* realistis (3 dompet, kategori lengkap, transaksi 3 bulan terakhir, budget bulan berjalan, dan jadwal rutin). Tersedia tombol **"Reset Data Demo"** dan banner indikator bahwa user sedang berada di Mode Demo.

---

## 5. Spesifikasi Fungsional

### FR-1: Landing Page, Autentikasi & Mode Demo
- Halaman awal (`/`) menampilkan nilai utama aplikasi, cuplikan fitur, tombol **"Masuk dengan Google"**, dan tombol **"Coba Mode Demo"**.
- Autentikasi menggunakan Google OAuth melalui Supabase Auth (`/auth/callback`).
- Route aplikasi (`/dashboard`, `/transactions`, dll.) dapat diakses jika user terautentikasi **atau** Mode Demo aktif.
- Di Mode Demo, tampil banner halus di bagian atas dengan tombol **"Reset Demo"** dan **"Masuk dengan Google"**.

### FR-2: Onboarding User Google Baru
- Saat user Google login pertama kali (belum memiliki dompet/kategori), tampil dialog/halaman onboarding singkat dengan 2 pilihan:
  1. **Mulai dengan Data Contoh**: Membuat dompet bawaan, kategori bawaan, serta beberapa transaksi, budget, dan jadwal contoh agar dashboard langsung terlihat hidup.
  2. **Mulai dari Awal (Kosong)**: Membuat dompet bawaan (mis. Tunai, Rekening Bank, E-Wallet dengan saldo Rp 0) dan kategori bawaan tanpa transaksi dummy.

### FR-3: Multi-Dompet / Rekening
- User dapat menambah, mengubah, dan mengarsipkan/menghapus dompet.
- Field dompet: `nama`, `tipe` (`cash` | `bank` | `ewallet`), `saldo_awal` (atau `saldo`), `warna`, `ikon`.
- Menampilkan total kekayaan bersih (jumlah saldo seluruh dompet aktif) dan rincian per dompet.
- Fitur **Transfer Antar Dompet**: memindahkan nominal dari Dompet Asal ke Dompet Tujuan (validasi: dompet asal ≠ dompet tujuan, nominal > 0).

### FR-4: Kategori Bawaan & Custom
- Kategori dibedakan berdasarkan tipe: `income` (Pemasukan) dan `expense` (Pengeluaran).
- Kategori bawaan awal:
  - *Pengeluaran*: Makanan & Minuman, Transportasi, Belanja, Tagihan & Utilitas, Kos / Tempat Tinggal, Hiburan, Kesehatan, Lainnya.
  - *Pemasukan*: Gaji, Bonus, Freelance, Investasi, Hadiah, Lainnya.
- User dapat menambah, mengedit, dan menghapus kategori custom dengan pilihan ikon (Lucide) dan warna.

### FR-5: Pencatatan Transaksi
- Form input cepat & ringkas (modal/drawer yang bisa diakses dari mana saja, termasuk FAB di mobile):
  - **Tipe**: `Pemasukan`, `Pengeluaran`, atau `Transfer`
  - **Nominal**: Input angka IDR dengan format pemisah ribuan otomatis
  - **Dompet**: Dompet utama (dan Dompet Tujuan jika tipe = `Transfer`)
  - **Kategori**: Wajib untuk `Pemasukan`/`Pengeluaran`; otomatis disembunyikan untuk `Transfer`
  - **Tanggal**: Default hari ini
  - **Catatan**: Opsional (teks singkat)
- Halaman Daftar Transaksi mendukung:
  - Filter berdasarkan bulan (bulan kalender), tipe transaksi, dompet, kategori, dan pencarian teks catatan.
  - Pengelompokan transaksi per tanggal (contoh: *Hari Ini*, *Kemarin*, *20 Des 2026*).
  - Edit dan hapus transaksi (saldo dompet otomatis tersesuaikan).

### FR-6: Anggaran / Budget Bulanan
- Periode anggaran menggunakan **bulan kalender** (tanggal 1 s/d akhir bulan).
- User dapat menetapkan batas nominal anggaran per kategori pengeluaran untuk bulan tertentu (dengan opsi salin dari bulan sebelumnya).
- Menampilkan progres realisasi per kategori:
  - Nominal terpakai vs batas anggaran + sisa anggaran.
  - Indikator warna:
    - **Hijau (Aman)**: `< 80%`
    - **Kuning/Oranye (Mendekati Batas)**: `80% – 99%`
    - **Merah (Melebihi Anggaran)**: `>= 100%`
- Transaksi bertipe `Transfer` **tidak** dihitung ke dalam realisasi budget.

### FR-7: Transaksi Berulang (Pengingat / Jadwal)
- User dapat membuat, mengedit, mengaktifkan/menonaktifkan, dan menghapus jadwal rutin (contoh: Gaji bulanan, Bayar Kos, Langganan Spotify).
- Field jadwal: `judul`, `tipe` (`income` | `expense`), `nominal`, `dompet`, `kategori`, `frekuensi` (`daily` | `weekly` | `monthly` | `yearly`), `tanggal_jatuh_tempo_berikutnya`, `catatan`, `is_active`.
- **Aturan eksekusi**: Tidak otomatis masuk ke transaksi. Jika `tanggal_jatuh_tempo_berikutnya <= hari ini`, item muncul di daftar **"Perlu Konfirmasi"** (di Dashboard & halaman Jadwal Rutin).
- User memiliki 2 aksi pada item jatuh tempo:
  1. **Konfirmasi & Catat**: Mencatat transaksi baru ke `transactions`, memperbarui saldo dompet, dan memajukan `tanggal_jatuh_tempo_berikutnya` ke siklus berikutnya.
  2. **Lewati Siklus Ini**: Memajukan `tanggal_jatuh_tempo_berikutnya` tanpa mencatat transaksi.

### FR-8: Dashboard & Visualisasi Laporan
- **Selector Bulan**: Memilih bulan kalender yang ingin dilihat (default bulan berjalan).
- **Kartu Ringkasan (KPI Cards)**:
  - Total Saldo (semua dompet aktif)
  - Pemasukan Bulan Ini
  - Pengeluaran Bulan Ini
  - Arus Kas Bersih (Pemasukan − Pengeluaran)
- **Widget Pengingat Jatuh Tempo**: Tampil jika ada jadwal transaksi berulang yang sudah/hampir jatuh tempo, lengkap dengan tombol konfirmasi cepat.
- **Grafik Visual (Recharts)**:
  - *Bar/Area Chart*: Tren Pemasukan vs Pengeluaran 6 bulan terakhir.
  - *Donut/Pie Chart*: Distribusi Pengeluaran per Kategori pada bulan terpilih.
- **Ringkasan Budget Bulan Ini**: Top kategori anggaran dengan progress bar.
- **Daftar Transaksi Terbaru**: 5–8 transaksi terakhir dengan tautan ke halaman `/transactions`.

---

## 6. Aturan Bisnis & Edge Cases

1. **Mata Uang & Presisi**: Nominal disimpan sebagai bilangan bulat (`BIGINT` dalam satuan Rupiah penuh) untuk menghindari galat *floating-point*. Format tampilan menggunakan lokal `id-ID` (`Rp 1.250.000`).
2. **Transfer Netral**: Transaksi bertipe `transfer` mengurangi saldo `wallet_id` (asal) dan menambah saldo `to_wallet_id` (tujuan), tetapi **dikecualikan** dari perhitungan total pemasukan, total pengeluaran, grafik kategori, dan realisasi budget.
3. **Konsistensi Saldo Dompet**:
   - Menambah, mengubah, atau menghapus transaksi harus selalu menjaga akurasi saldo dompet.
   - Di Supabase, perubahan saldo dapat dijaga lewat database trigger / RPC transaksi atomik agar bebas *race condition*.
4. **Penghapusan Dompet / Kategori**:
   - Jika dompet atau kategori masih direferensikan oleh transaksi, sistem mencegah penghapusan permanen atau menggunakan mekanisme *archive* (`is_archived = true`) sehingga riwayat transaksi tetap utuh.
5. **Keamanan Multi-User**:
   - Setiap tabel memiliki kolom `user_id` (`REFERENCES auth.users(id)`) dengan **Row Level Security (RLS)** aktif dan policy `auth.uid() = user_id` untuk `SELECT`, `INSERT`, `UPDATE`, dan `DELETE`.

---

## 7. Rancangan Schema Database (Supabase / PostgreSQL)

```sql
-- 1. profiles (opsional, untuk status onboarding & preferensi user)
-- id (uuid, PK, FK auth.users), full_name, avatar_url, onboarding_completed (boolean), created_at

-- 2. wallets
-- id (uuid, PK), user_id (uuid, FK auth.users), name (text), type ('cash'|'bank'|'ewallet'),
-- balance (bigint, default 0), color (text), icon (text), is_archived (boolean, default false),
-- created_at, updated_at

-- 3. categories
-- id (uuid, PK), user_id (uuid, FK auth.users), name (text), type ('income'|'expense'),
-- color (text), icon (text), is_default (boolean), is_archived (boolean, default false),
-- created_at

-- 4. transactions
-- id (uuid, PK), user_id (uuid, FK auth.users), type ('income'|'expense'|'transfer'),
-- amount (bigint, check > 0), wallet_id (uuid, FK wallets), to_wallet_id (uuid, nullable, FK wallets),
-- category_id (uuid, nullable, FK categories), date (date), note (text, nullable),
-- recurring_id (uuid, nullable, FK recurring_schedules), created_at, updated_at

-- 5. budgets
-- id (uuid, PK), user_id (uuid, FK auth.users), category_id (uuid, FK categories),
-- month (text, format 'YYYY-MM'), amount (bigint, check > 0), created_at, updated_at
-- UNIQUE (user_id, category_id, month)

-- 6. recurring_schedules
-- id (uuid, PK), user_id (uuid, FK auth.users), title (text), type ('income'|'expense'),
-- amount (bigint, check > 0), wallet_id (uuid, FK wallets), category_id (uuid, FK categories),
-- frequency ('daily'|'weekly'|'monthly'|'yearly'), next_due_date (date), note (text, nullable),
-- is_active (boolean, default true), created_at, updated_at
```

---

## 8. Struktur Halaman & Navigasi

| Route | Deskripsi |
|---|---|
| `/` | Landing page portfolio (hero, fitur, tombol Login Google & Coba Mode Demo) |
| `/login` | Halaman masuk Google OAuth + opsi masuk Mode Demo |
| `/auth/callback` | Route handler callback Supabase OAuth |
| `/dashboard` | Ringkasan saldo, KPI bulanan, pengingat jatuh tempo, grafik, transaksi terbaru |
| `/transactions` | Daftar transaksi lengkap dengan filter, pencarian, dan CRUD transaksi |
| `/wallets` | Daftar dompet, total saldo, tambah/edit dompet, transfer antar dompet |
| `/budgets` | Pengelolaan anggaran bulanan per kategori & indikator progres |
| `/recurring` | Pengelolaan jadwal transaksi berulang & konfirmasi jatuh tempo |
| `/categories` | Pengelolaan kategori pemasukan & pengeluaran (ikon & warna) |
| `/settings` | Informasi akun, ganti tema (Light/Dark), reset data demo, logout |

### Pola Navigasi Responsif
- **Desktop (`>= lg`)**: Sidebar kiri tetap (logo, menu utama, tombol "+ Catat Transaksi", profil & theme toggle).
- **Mobile (`< lg`)**: Header ringkas di atas + **Bottom Navigation Bar** (Dashboard, Transaksi, tombol tengah "+", Anggaran, Lainnya/Menu) agar nyaman dipakai satu tangan.

---

## 9. Non-Functional Requirements

- **Responsivitas**: Tampilan optimal dari layar HP (360px) hingga desktop lebar (1440px+).
- **Tema**: Mendukung Light Mode & Dark Mode (default mengikuti sistem, dapat diubah manual) dengan kontras yang baik.
- **Kecepatan & UX**: Loading state (*skeleton*), *empty state* yang informatif, serta notifikasi *toast* untuk setiap aksi simpan/ubah/hapus.
- **Kesiapan Portfolio**: Kode bersih, terstruktur, terdokumentasi di `README.md` (termasuk panduan setup Supabase & Vercel), serta bebas error TypeScript/ESLint saat `npm run build`.

---

## 10. Roadmap Pasca-MVP (PR Berikutnya)

- **Target Tabungan (Savings Goals)**:
  - Membuat target dana (mis. Dana Darurat, Liburan, Laptop Baru) dengan target nominal & tenggat waktu.
  - Opsi menyetor dana dari dompet tertentu ke target tabungan beserta progres persentase.
