import type { Metadata } from "next";
import { SettingsView } from "@/components/settings/settings-view";

export const metadata: Metadata = {
  title: "Pengaturan — DompetKu",
  description:
    "Kelola informasi profil, preferensi tema tampilan Terang/Gelap/Sistem, reset data Mode Demo, dan sesi akun.",
};

export default function SettingsPage() {
  return <SettingsView />;
}
