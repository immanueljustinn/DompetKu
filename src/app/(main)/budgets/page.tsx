import type { Metadata } from "next";
import { BudgetsView } from "@/components/budgets/budgets-view";

export const metadata: Metadata = {
  title: "Anggaran — DompetKu",
  description:
    "Tetapkan batas pengeluaran bulanan per kategori dan pantau realisasinya dengan indikator status aman, mendekati batas, atau terlampaui.",
};

export default function BudgetsPage() {
  return <BudgetsView />;
}
