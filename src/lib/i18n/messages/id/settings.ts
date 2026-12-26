export const idSettings = {
  loadingAria: "Memuat pengaturan",
  title: "Pengaturan",
  subtitle:
    "Kelola profil, preferensi bahasa & tema tampilan, data aplikasi, dan sesi akun Anda.",
  profileHeading: "Profil & Status Akun",
  badgeDemo: "Mode Demo Lokal",
  badgeCloud: "Tersinkronisasi Cloud",
  demoEmailDesc: "Data contoh tersimpan lokal di browser ini",
  cloudEmailFallback: "Akun Google terhubung",
  demoSecurityNote:
    "Saat menggunakan Mode Demo, seluruh perubahan hanya disimpan di localStorage browser Anda. Masuk dengan Google kapan saja untuk menyimpan data secara aman di Supabase.",
  cloudSecurityNote:
    "Data keuangan Anda dilindungi oleh Row Level Security (RLS) Supabase sehingga hanya akun Anda yang dapat membaca dan mengubahnya.",
  languageHeading: "Bahasa",
  languageSubtitle:
    "Pilih bahasa antarmuka aplikasi. Data yang Anda ketik sendiri tetap tidak berubah.",
  languageActiveLabel: "Aktif: {language}",
  languageRadiogroupAria: "Pilihan bahasa antarmuka",
  languageIdLabel: "Bahasa Indonesia",
  languageIdDesc: "Tampilkan antarmuka dalam Bahasa Indonesia",
  languageEnLabel: "English",
  languageEnDesc: "Display the interface in English",
  languageSwitchedToast: "Bahasa diubah ke Bahasa Indonesia",
  themeHeading: "Tema Tampilan",
  themeSubtitle: "Pilih tampilan warna yang paling nyaman untuk mata Anda.",
  themeActiveLabel: "Aktif: {theme}",
  themeRadiogroupAria: "Pilihan tema tampilan",
  themeLightLabel: "Terang",
  themeLightDesc: "Permukaan alabaster hangat",
  themeDarkLabel: "Gelap",
  themeDarkDesc: "Nyaman di ruangan redup",
  themeSystemLabel: "Sistem",
  themeSystemDesc: "Ikuti pengaturan perangkat",
  themeToastLight: "Tema Terang diaktifkan",
  themeToastDark: "Tema Gelap diaktifkan",
  themeToastSystem: "Tema mengikuti pengaturan sistem",
  appInstallHeading: "Aplikasi Perangkat (PWA)",
  appInstallSubtitle:
    "Pasang DompetKu di layar utama Android atau perangkat Anda agar dapat dibuka layar penuh layaknya aplikasi native.",
  appInstallBadgeInstalled: "Terpasang",
  appInstallBadgeReady: "Siap Dipasang",
  appInstallReadyTitle: "Pasang DompetKu di Perangkat Ini",
  appInstallReadyDesc:
    "Akses lebih cepat tanpa bilah alamat browser dan selalu sinkron otomatis dengan versi terbaru.",
  appInstallAction: "Unduh Aplikasi",
  appInstallInstalling: "Memasang...",
  appInstallInstalledTitle: "DompetKu Sudah Terpasang",
  appInstallInstalledDesc:
    "Anda sedang membuka DompetKu dalam mode aplikasi layar penuh di perangkat ini.",
  appInstallIosGuide:
    "Di Safari iPhone/iPad: ketuk tombol Bagikan (Share), lalu pilih \"Tambahkan ke Layar Utama\" (Add to Home Screen).",
  appInstallManualGuide:
    "Buka menu browser (ikon ⋮ di pojok kanan atas), lalu pilih \"Instal aplikasi\" atau \"Tambahkan ke layar utama\". Pastikan situs dibuka melalui HTTPS (mis. Chrome Android).",
  appInstallSuccessToast: "DompetKu sedang dipasang ke perangkat Anda.",
  appInstallDismissedToast: "Pemasangan aplikasi dibatalkan.",
  dataHeading: "Pengelolaan Data",
  dataDemoSubtitle:
    "Ringkasan data contoh lokal yang tersimpan di browser saat ini.",
  dataCloudSubtitle:
    "Ringkasan data keuangan Anda yang tersimpan di Supabase.",
  statWallets: "Dompet",
  statCategories: "Kategori",
  statTransactions: "Transaksi",
  statBudgets: "Anggaran",
  statSchedules: "Jadwal",
  exportTitle: "Unduh & Cadangkan Data",
  exportSubtitle:
    "Unduh cadangan lengkap dalam format JSON, atau laporan tabel rapi dalam format Excel (.xlsx) dengan filter per bulan.",
  downloadJson: "Unduh JSON",
  downloadExcelShort: "Unduh Excel",
  downloadExcelFull: "Unduh Excel (.xlsx)",
  preparingExport: "Menyiapkan...",
  exportJsonSuccess: "Cadangan JSON berhasil diunduh",
  exportJsonError: "Gagal mengekspor data JSON. Silakan coba lagi.",
  exportXlsxEmpty: "Belum ada data untuk diekspor ke Excel.",
  exportXlsxSuccess: "Laporan Excel (.xlsx) berhasil diunduh",
  exportXlsxSuccessDesc:
    "Tersimpan di {filename} (dilengkapi filter Bulan otomatis di Excel).",
  exportXlsxError: "Gagal mengekspor laporan Excel. Silakan coba lagi.",
  resetDemoTitle: "Reset Data Contoh Demo",
  resetDemoSubtitle:
    "Kembalikan seluruh dompet, transaksi 6 bulan, anggaran, dan jadwal jatuh tempo ke data contoh awal.",
  resetDemoAction: "Reset Data Demo",
  syncTitle: "Sinkronkan Ulang Data",
  syncSubtitle:
    "Ambil ulang data terbaru dari server Supabase jika Anda membuka akun di perangkat lain.",
  syncAction: "Muat Ulang Data",
  syncing: "Menyinkronkan...",
  syncSuccess: "Data berhasil disinkronkan ulang.",
  syncError: "Gagal memuat ulang data. Periksa koneksi internet Anda.",
  sessionDemoHeading: "Keluar dari Mode Demo",
  sessionCloudHeading: "Keluar Akun",
  sessionDemoSubtitle:
    "Akhiri sesi Mode Demo dan kembali ke halaman utama. Data contoh lokal tetap tersimpan di browser.",
  sessionCloudSubtitle:
    "Akhiri sesi masuk Anda di perangkat ini dan kembali ke halaman utama.",
  sessionDemoAction: "Keluar Mode Demo",
  sessionCloudAction: "Keluar Akun",
  resetDialogTitle: "Reset Data Mode Demo?",
  resetDialogDescription:
    "Seluruh perubahan yang Anda buat di Mode Demo (dompet, kategori, transaksi, anggaran, dan jadwal rutin) akan dikembalikan ke data contoh awal.",
  resetDialogConfirm: "Ya, Reset Data",
  signOutDemoDialogTitle: "Keluar dari Mode Demo?",
  signOutCloudDialogTitle: "Keluar dari Akun?",
  signOutDemoDialogDescription:
    "Anda akan diarahkan kembali ke halaman utama. Anda dapat masuk lagi ke Mode Demo kapan saja.",
  signOutCloudDialogDescription:
    "Sesi akun Google Anda di browser ini akan diakhiri. Anda perlu masuk kembali untuk mengakses data Anda.",
  signOutDemoToast: "Keluar dari Mode Demo.",
  signOutCloudToast: "Anda telah keluar dari akun.",
  signOutErrorToast: "Gagal keluar dari akun.",
} as const;
