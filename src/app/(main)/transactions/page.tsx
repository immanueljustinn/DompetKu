import { PagePlaceholder } from "@/components/layout/page-placeholder";

export default function TransactionsPage() {
  return (
    <PagePlaceholder
      title="Transaksi"
      description="Riwayat lengkap pemasukan, pengeluaran, dan transfer antar dompet dengan filter bulan kalender serta pencarian catatan."
      phaseLabel="Target Implementasi • Fase 6"
      highlights={[
        "Filter bulan kalender, tipe transaksi, dompet, kategori, dan pencarian teks",
        "Ringkasan cepat total pemasukan & pengeluaran (mengecualikan transfer)",
        "Daftar transaksi terkelompok per tanggal (Hari Ini, Kemarin, tanggal singkat)",
        "Form tambah, edit, dan konfirmasi hapus transaksi dengan sinkronisasi saldo",
      ]}
    />
  );
}
