import { PagePlaceholder } from "@/components/layout/page-placeholder";

export default function SettingsPage() {
  return (
    <PagePlaceholder
      title="Pengaturan"
      description="Kelola informasi profil, preferensi tema tampilan, reset data contoh Mode Demo, serta sesi keluar akun."
      phaseLabel="Target Implementasi • Fase 8.2"
      highlights={[
        "Informasi akun Google atau status Mode Demo lokal",
        "Pilihan tema tampilan Terang, Gelap, atau Ikuti Sistem",
        "Aksi muat ulang atau reset data contoh Mode Demo",
        "Tombol keluar akun dengan konfirmasi aman",
      ]}
    />
  );
}
