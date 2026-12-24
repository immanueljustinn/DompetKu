import { PagePlaceholder } from "@/components/layout/page-placeholder";

export default function BudgetsPage() {
  return (
    <PagePlaceholder
      title="Anggaran"
      description="Tetapkan batas pengeluaran bulanan per kategori dan pantau realisasinya dengan indikator warna aman, mendekati batas, atau terlampaui."
      phaseLabel="Target Implementasi • Fase 7.1"
      highlights={[
        "Selector bulan kalender & ringkasan total anggaran vs total terpakai",
        "Kartu progres per kategori (<80% hijau, 80–99% kuning, >=100% merah)",
        "Modal tambah, edit, dan hapus anggaran kategori",
        "Tombol Salin dari Bulan Lalu untuk mempercepat pengaturan bulanan",
      ]}
    />
  );
}
