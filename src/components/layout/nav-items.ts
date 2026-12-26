import type { LucideIcon } from "lucide-react";
import {
  ArrowLeftRight,
  CalendarClock,
  LayoutDashboard,
  PiggyBank,
  Settings,
  Tags,
  Wallet,
} from "lucide-react";
import type { Messages } from "@/lib/i18n";

export type NavItemKey = keyof Messages["nav"];

export interface AppNavItem {
  key: NavItemKey;
  href: string;
  label: string;
  shortLabel?: string;
  icon: LucideIcon;
  description: string;
}

export const APP_NAV_ITEMS: AppNavItem[] = [
  {
    key: "dashboard",
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    description: "Ringkasan saldo, arus kas, dan grafik bulanan",
  },
  {
    key: "transactions",
    href: "/transactions",
    label: "Transaksi",
    icon: ArrowLeftRight,
    description: "Catat dan kelola riwayat pemasukan, pengeluaran, serta transfer",
  },
  {
    key: "wallets",
    href: "/wallets",
    label: "Dompet",
    icon: Wallet,
    description: "Pantau saldo tunai, rekening bank, dan e-wallet",
  },
  {
    key: "budgets",
    href: "/budgets",
    label: "Anggaran",
    icon: PiggyBank,
    description: "Atur batas pengeluaran bulanan per kategori",
  },
  {
    key: "recurring",
    href: "/recurring",
    label: "Jadwal Rutin",
    shortLabel: "Rutin",
    icon: CalendarClock,
    description: "Pengingat tagihan dan pemasukan berulang",
  },
  {
    key: "categories",
    href: "/categories",
    label: "Kategori",
    icon: Tags,
    description: "Kelola kategori pemasukan dan pengeluaran",
  },
  {
    key: "settings",
    href: "/settings",
    label: "Pengaturan",
    icon: Settings,
    description: "Profil akun, tema tampilan, dan data demo",
  },
];

export const MOBILE_PRIMARY_HREFS = [
  "/dashboard",
  "/transactions",
  "/budgets",
] as const;

export const MOBILE_MORE_HREFS = [
  "/wallets",
  "/recurring",
  "/categories",
  "/settings",
] as const;

export function isNavItemActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function isMobileMoreActive(pathname: string): boolean {
  return MOBILE_MORE_HREFS.some((href) => isNavItemActive(pathname, href));
}

export function getPageTitleByPath(
  pathname: string,
  messages?: Messages
): string {
  const matched = APP_NAV_ITEMS.find((item) =>
    isNavItemActive(pathname, item.href)
  );
  if (!matched) return "DompetKu";
  return messages ? messages.nav[matched.key].label : matched.label;
}
