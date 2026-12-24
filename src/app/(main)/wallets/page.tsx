import { PagePlaceholder } from "@/components/layout/page-placeholder";

export default function WalletsPage() {
  return (
    <PagePlaceholder
      title="Dompet"
      description="Kelola saldo tunai, rekening bank, dan e-wallet dalam satu tampilan beserta transfer cepat antar dompet."
      phaseLabel="Target Implementasi • Fase 5.1"
      highlights={[
        "Kartu total saldo gabungan seluruh dompet aktif",
        "Grid kartu per dompet (Tunai, Bank, E-Wallet) dengan ikon & warna",
        "Modal tambah, edit, serta arsip/hapus dompet secara aman",
        "Tombol cepat Transfer Antar Dompet langsung membuka form transfer",
      ]}
    />
  );
}
