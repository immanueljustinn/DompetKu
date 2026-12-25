import type { Metadata } from "next";
import { RecurringView } from "@/components/recurring/recurring-view";

export const metadata: Metadata = {
  title: "Jadwal Rutin — DompetKu",
  description:
    "Kelola pengingat tagihan dan pemasukan berulang dengan konfirmasi satu klik sebelum dicatat ke transaksi.",
};

export default function RecurringPage() {
  return <RecurringView />;
}
