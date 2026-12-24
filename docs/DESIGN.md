---
name: "DompetKu — Warm Ledger"
description: "Sistem desain hangat dan terstruktur untuk pelacak keuangan pribadi DompetKu dengan dukungan penuh Light & Dark mode serta kejelasan angka Rupiah."
---

## Overview

**DompetKu — Warm Ledger** memadukan ketenangan pencatatan finansial modern (*Corporate / Modern*) dengan kehangatan editorial yang membumi. Alih-alih tampilan perbankan dingin bernuansa biru atau abu-abu kaku, antarmuka ini dirancang agar terasa personal, jujur, dan nyaman dibuka setiap hari—baik oleh pengguna pribadi yang mencatat pengeluaran harian di ponsel maupun *recruiter* yang mengeksplorasi Mode Demo di desktop.

Hirarki visual mengutamakan keterbacaan nominal Rupiah (IDR), kejelasan status anggaran bulanan, dan akses cepat ke pencatatan transaksi tanpa kebisingan visual.

## Colors

Palet warna berakar pada **Terracotta Clay** (`#B4432C`) sebagai warna utama yang hangat dan tegas, dipadukan dengan **Muted Sage** (`#39684C`) untuk keseimbangan finansial yang tenang, di atas permukaan alabaster hangat (`#FFF8F4`) pada Light Mode dan arang hangat (`#151310`) pada Dark Mode.

- **Primary & Primary Container:** Digunakan untuk aksi utama (seperti tombol *+ Catat Transaksi*), elemen aktif pada navigasi, dan penekanan merek.
- **Secondary:** Mendukung elemen pelengkap, badge kategori netral, dan aksen sekunder.
- **Tertiary:** Digunakan untuk penanda transfer antar dompet dan elemen informasi netral agar tidak tertukar dengan pemasukan atau pengeluaran.
- **Status Keuangan & Anggaran (`income`, `warning`, `danger`):**
  - **Income / Aman (`< 80%` anggaran):** Hijau tegas untuk pemasukan dan progres anggaran yang masih aman.
  - **Warning (`80% – 99%` anggaran):** Amber hangat untuk kategori yang mendekati batas anggaran bulanan.
  - **Danger (`>= 100%` anggaran):** Merah kontras tinggi untuk pengeluaran berlebih atau batas anggaran terlampaui.
- Warna tidak pernah berdiri sendiri sebagai satu-satunya sinyal; selalu pasangkan status dengan ikon Lucide dan label teks atau persentase.

```yaml
colors:
  light:
    primary: "#932C17"
    on-primary: "#FFFFFF"
    primary-container: "#B4432C"
    on-primary-container: "#FFE2DC"
    secondary: "#39684C"
    on-secondary: "#FFFFFF"
    secondary-container: "#B6E9C6"
    on-secondary-container: "#3C6A4E"
    tertiary: "#005869"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#007288"
    on-tertiary-container: "#C1EFFF"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FFF8F4"
    on-background: "#1E1B18"
    surface: "#FFF8F4"
    surface-dim: "#E0D9D4"
    surface-bright: "#FFF8F4"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#FAF2ED"
    surface-container: "#F4ECE7"
    surface-container-high: "#EEE7E2"
    surface-container-highest: "#E8E1DC"
    on-surface: "#1E1B18"
    surface-variant: "#FCDBD5"
    on-surface-variant: "#58423D"
    outline: "#8B716C"
    outline-variant: "#DFC0B9"
    inverse-surface: "#33302D"
    inverse-on-surface: "#F7EFEA"
    inverse-primary: "#FFB4A4"
    shadow: "#000000"
    scrim: "#000000"
    income: "#006D30"
    on-income: "#FFFFFF"
    income-container: "#95F8A7"
    on-income-container: "#00210A"
    warning: "#904D00"
    on-warning: "#FFFFFF"
    warning-container: "#FFDCC3"
    on-warning-container: "#2F1500"
    danger: "#BF0715"
    on-danger: "#FFFFFF"
    danger-container: "#FFDAD6"
    on-danger-container: "#410002"
  dark:
    primary: "#FFB4A4"
    on-primary: "#640D00"
    primary-container: "#B4432C"
    on-primary-container: "#FFE2DC"
    secondary: "#A0D2B0"
    on-secondary: "#043821"
    secondary-container: "#235238"
    on-secondary-container: "#92C4A3"
    tertiary: "#80D2EB"
    on-tertiary: "#003641"
    tertiary-container: "#007288"
    on-tertiary-container: "#C1EFFF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#151310"
    on-background: "#E8E1DC"
    surface: "#151310"
    surface-dim: "#151310"
    surface-bright: "#3C3935"
    surface-container-lowest: "#100E0B"
    surface-container-low: "#1E1B18"
    surface-container: "#221F1C"
    surface-container-high: "#2D2926"
    surface-container-highest: "#383431"
    on-surface: "#E8E1DC"
    surface-variant: "#58423D"
    on-surface-variant: "#DFC0B9"
    outline: "#A68A85"
    outline-variant: "#58423D"
    inverse-surface: "#E8E1DC"
    inverse-on-surface: "#33302D"
    inverse-primary: "#A73923"
    shadow: "#000000"
    scrim: "#000000"
    income: "#79DB8D"
    on-income: "#003916"
    income-container: "#005323"
    on-income-container: "#95F8A7"
    warning: "#FFB77D"
    on-warning: "#4D2600"
    warning-container: "#6E3900"
    on-warning-container: "#FFDCC3"
    danger: "#FFB4AB"
    on-danger: "#690005"
    danger-container: "#93000B"
    on-danger-container: "#FFDAD6"
```

## Typography

Strategi tipografi memadukan **Outfit** (Geometric Sans) untuk judul dan angka ringkasan utama, **Hanken Grotesk** (Neo-Grotesque Sans) untuk teks antarmuka dan formulir yang sangat mudah dibaca pada layar kecil, serta **Source Code Pro** untuk nominal Rupiah tabular (`tabular-nums`) di tabel transaksi dan kartu KPI agar kolom angka sejajar presisi.

Setiap level judul di atas `32px` memiliki padanan `-mobile` untuk menjaga proporsi pada layar sempit mulai `360px`. Library ikon menggunakan **Lucide** (`lucide-react`) dengan ketebalan garis `1.75px` agar selaras dengan bobot huruf `Hanken Grotesk`.

Icons: Lucide

```yaml
typography:
  display-lg:
    fontFamily: "Outfit"
    fontSize: 44px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Outfit"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.5px
  display-md:
    fontFamily: "Outfit"
    fontSize: 36px
    fontWeight: 600
    lineHeight: 42px
    letterSpacing: -0.5px
  display-md-mobile:
    fontFamily: "Outfit"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-lg:
    fontFamily: "Outfit"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Outfit"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.15px
  title-lg:
    fontFamily: "Hanken Grotesk"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Hanken Grotesk"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Hanken Grotesk"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Hanken Grotesk"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Hanken Grotesk"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Hanken Grotesk"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-lg:
    fontFamily: "Source Code Pro"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.25px
    fontFeature: '"tnum" 1'
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
    fontFeature: '"tnum" 1'
```

## Layout & Spacing

Tata letak menggunakan **Fluid Grid** pada perangkat seluler (`< 1024px`) dan **Fixed-Sidebar + Max-Width Content Grid** pada desktop (`>= 1024px`, lebar konten maksimum `1280px` dengan grid 12 kolom).

- **Desktop (`>= lg` / `1024px+`):** Sidebar kiri tetap selebar `260px` berisi logo DompetKu, navigasi utama, tombol aksi cepat `+ Catat Transaksi`, status Mode Demo/akun, dan pengalih tema Light/Dark. Area konten utama memiliki *gutter* `24px`.
- **Mobile (`< lg` / `360px – 1023px`):** Header ringkas di bagian atas (judul halaman + tombol tema/filter) dan **Bottom Navigation Bar** tetap di bawah dengan 5 slot (Dashboard, Transaksi, tombol tengah menonjol `+`, Anggaran, Lainnya) untuk penggunaan satu tangan.
- Skala spasi dibangun di atas kelipatan `4px` (`4px`, `8px`, `12px`, `16px`, `24px`, `32px`, `48px`). Spasi internal komponen (`gutter-sm`, `gutter-md`) dipisahkan tegas dari jarak antar-bagian halaman (`section`).

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 48px
  page-margin: 20px
```

## Elevation & Depth

Hirarki kedalaman mengandalkan **Tonal Layers** (perbedaan tingkat `surface-container-lowest` hingga `surface-container-highest`) yang dipadukan dengan batas halus beropasitas rendah (`outline-variant`, `1px`).

- **Kartu & Panel (KPI Cards, Grafik Recharts, Daftar Transaksi):** Menggunakan permukaan `surface-container-lowest` di Light Mode dan `surface-container-low` di Dark Mode dengan border `1px solid outline-variant`, tanpa bayangan berat agar tampilan data keuangan tetap bersih.
- **Modal, Drawer Pencatatan Transaksi, & Dropdown:** Menggunakan bayangan ambient lembut (`0 12px 32px -8px rgba(30, 27, 24, 0.14)` di Light Mode; di Dark Mode mengandalkan elevasi tonal `surface-container-high` dengan border `outline-variant`) serta *scrim* beropasitas `40%` di belakang dialog.

## Shapes

Bahasa bentuk mengusung karakter **Soft Pill & Card**: kartu konten dan wadah grafik terasa ramah dengan sudut membulat `16px`, sementara tombol aksi utama, chip filter transaksi, dan badge status menggunakan bentuk kapsul penuh (`9999px`) agar mudah dibedakan sebagai elemen interaktif. Input formulir dan item baris menggunakan radius sedang (`10px`) untuk menjaga keteraturan struktur tabel dan form.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Gerakan bersifat cepat, presisi, dan tenang—memberikan umpan balik instan saat pengguna mencatat transaksi atau berpindah bulan tanpa memperlambat alur kerja harian.

- **Apa yang bergerak:** Perubahan status tombol/chip (`state-change`), kemunculan modal/drawer pencatatan transaksi (`surface-enter` & `surface-exit`), dan transisi *progress bar* anggaran. Angka KPI dan daftar transaksi tidak beranimasi berulang kali.
- **Pengaturan:** Seluruh animasi menghormati `prefers-reduced-motion` dan hanya menganimasikan properti `transform` serta `opacity`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Nada Suara:** Ramah, lugas, dan menenangkan (*helpful & plain-spoken*). Menghindari istilah akuntansi yang kaku atau nada menggurui saat anggaran menipis.
- **Bahasa & Kapitalisasi:** Seluruh antarmuka berbahasa Indonesia menggunakan *Sentence case* untuk pesan dan deskripsi, serta *Title Case* ringkas untuk judul halaman, label navigasi, dan tombol aksi.
- **Terminologi Konsisten:** Gunakan istilah **Dompet** (bukan *Akun* atau *Rekening* secara bergantian), **Pemasukan**, **Pengeluaran**, **Transfer**, **Anggaran**, dan **Jadwal Rutin**.
- **Label Aksi:** Gunakan kata kerja spesifik yang menjelaskan hasil, seperti *Catat Transaksi*, *Simpan Anggaran*, *Konfirmasi & Catat*, *Lewati Siklus Ini*, dan *Reset Demo*.
- **Status Kosong, Memuat, & Galat:**
  - *Empty state* selalu menyertakan satu kalimat penjelasan dan satu tombol aksi utama (mis. *"Belum ada transaksi di bulan ini. Catat transaksi pertamamu sekarang."*).
  - *Loading state* menggunakan *skeleton* berdenyut halus pada kartu KPI dan baris tabel.
  - *Error state* menjelaskan penyebab singkat dan langkah perbaikan (mis. *"Dompet asal dan tujuan tidak boleh sama."*).
- **Format Angka & Tanggal:** Nominal menggunakan format lokal `id-ID` tanpa desimal (`Rp 1.250.000`). Pengelompokan tanggal transaksi menggunakan label relatif untuk dua hari terakhir (*Hari Ini*, *Kemarin*), lalu format singkat (*20 Des 2026*).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Modal & Dialog Close Conventions

Seluruh modal, dialog, dan *sheet* di **DompetKu** wajib mengikuti aturan tombol tutup berikut agar konsisten dan bebas redundansi:

| Jenis Modal | Ikon `×` (`showCloseButton`) | Tombol Footer | Contoh |
|---|:---:|---|---|
| **Form input / edit** | `true` | `Batal` + aksi utama (`Simpan`) | `TransactionFormDialog`, modal Dompet, `CategoryFormDialog`, modal Anggaran, modal Jadwal Rutin |
| **Info / pratinjau / menu *sheet*** | `true` | Tidak perlu tombol `Tutup` | `QuickTransactionDialog` (placeholder), `MobileMoreSheet`, modal detail baca-saja |
| **Konfirmasi hapus / aksi destruktif** | `false` | `Batal` + aksi destruktif (`Hapus` / `Reset`) | Dialog konfirmasi hapus transaksi/dompet/kategori/anggaran/jadwal, konfirmasi reset demo |
| **Wizard wajib** | `false` (+ `disablePointerDismissal`) | Navigasi alur (`Kembali` / `Lanjut` / `Selesai`) | `OnboardingDialog` |
