import { PagePlaceholder } from "@/components/layout/page-placeholder";

export default function CategoriesPage() {
  return (
    <PagePlaceholder
      title="Kategori"
      description="Atur kategori bawaan dan kategori custom untuk mengelompokkan pemasukan serta pengeluaran sesuai kebiasaanmu."
      phaseLabel="Target Implementasi • Fase 5.2"
      highlights={[
        "Tab terpisah untuk kategori Pengeluaran dan Pemasukan",
        "Modal tambah dan edit kategori dengan pemilih ikon Lucide & warna",
        "Proteksi arsip otomatis jika kategori sudah direferensikan oleh transaksi",
        "Langsung tersinkronisasi ke form transaksi dan anggaran bulanan",
      ]}
    />
  );
}
