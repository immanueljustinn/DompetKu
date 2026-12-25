import type { Metadata } from "next";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Dashboard — DompetKu",
  description:
    "Ringkasan total saldo, pemasukan, pengeluaran, tren arus kas 6 bulan, distribusi kategori, anggaran bulanan, dan transaksi terbaru.",
};

export default function DashboardPage() {
  return <DashboardView />;
}
