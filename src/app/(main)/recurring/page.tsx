import { PagePlaceholder } from "@/components/layout/page-placeholder";

export default function RecurringPage() {
  return (
    <PagePlaceholder
      title="Jadwal Rutin"
      description="Kelola pengingat tagihan dan pemasukan berulang yang meminta konfirmasi sebelum dicatat sebagai transaksi."
      phaseLabel="Target Implementasi • Fase 7.2"
      highlights={[
        "Bagian Perlu Konfirmasi untuk jadwal jatuh tempo hari ini atau sebelumnya",
        "Aksi Konfirmasi & Catat otomatis memperbarui saldo dan memajukan jadwal",
        "Aksi Lewati Siklus Ini tanpa mencatat transaksi",
        "Daftar semua jadwal aktif/nonaktif dengan aksi tambah, edit, toggle, dan hapus",
      ]}
    />
  );
}
