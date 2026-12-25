import * as React from "react";
import type { Metadata } from "next";
import {
  TransactionsSkeleton,
  TransactionsView,
} from "@/components/transactions/transactions-view";

export const metadata: Metadata = {
  title: "Transaksi — DompetKu",
  description:
    "Riwayat lengkap pemasukan, pengeluaran, dan transfer antar dompet dengan filter bulan kalender serta pencarian catatan.",
};

export default function TransactionsPage() {
  return (
    <React.Suspense fallback={<TransactionsSkeleton />}>
      <TransactionsView />
    </React.Suspense>
  );
}
