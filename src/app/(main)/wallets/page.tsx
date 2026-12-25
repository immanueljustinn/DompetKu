import type { Metadata } from "next";
import { WalletsView } from "@/components/wallets/wallets-view";

export const metadata: Metadata = {
  title: "Dompet — DompetKu",
  description:
    "Kelola saldo tunai, rekening bank, dan e-wallet beserta transfer cepat antar dompet.",
};

export default function WalletsPage() {
  return <WalletsView />;
}
