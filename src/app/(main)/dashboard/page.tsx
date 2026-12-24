"use client";

import * as React from "react";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Plus,
  Sparkles,
  Wallet,
} from "lucide-react";
import { useFinance } from "@/components/providers/finance-provider";
import { useTransactionModal } from "@/components/layout/transaction-modal-context";
import { formatDateISO, formatRupiah } from "@/lib/format";

const emptySubscribe = () => () => {};

export default function DashboardPage() {
  const {
    mode,
    user,
    wallets,
    categories,
    transactions,
    recurringSchedules,
    isLoading,
  } = useFinance();
  const { openTransactionModal } = useTransactionModal();

  const totalBalance = React.useMemo(
    () =>
      wallets
        .filter((w) => !w.is_archived)
        .reduce((acc, w) => acc + w.balance, 0),
    [wallets]
  );

  const todayISO = React.useSyncExternalStore(
    emptySubscribe,
    () => formatDateISO(),
    () => null
  );

  const dueRecurringCount = React.useMemo(() => {
    if (!todayISO) return 0;
    return recurringSchedules.filter(
      (s) => s.is_active && s.next_due_date <= todayISO
    ).length;
  }, [recurringSchedules, todayISO]);

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-3xl border border-outline-variant bg-card dark:bg-surface-container-low p-6 sm:p-8 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-income-container text-on-income-container px-3 py-1 text-xs font-medium">
            <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            {mode === "demo"
              ? "Fase 4 aktif • Mode Demo lokal"
              : `Fase 4 aktif • Masuk sebagai ${user?.email ?? "Google User"}`}
          </span>

          <button
            type="button"
            onClick={() => openTransactionModal()}
            className="inline-flex items-center gap-1.5 rounded-full bg-primary text-primary-foreground px-4 py-1.5 text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" strokeWidth={2.25} aria-hidden="true" />
            <span>Catat Transaksi</span>
          </button>
        </div>

        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Halo,{" "}
            {mode === "demo" ? "Pengguna Demo" : user?.fullName ?? "Pengguna"}!
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            App Shell responsif (Sidebar Desktop, Bottom Navigation Mobile,
            Drawer Lainnya, dan Demo Mode Banner) sudah aktif. Dashboard penuh
            dengan 4 KPI Cards dan grafik Recharts akan dibangun pada{" "}
            <strong>Fase 8</strong>.
          </p>
        </div>

        {/* Ringkasan Cepat Data Aktif */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
              Total Saldo
            </span>
            <p className="font-mono text-base font-semibold tabular-nums text-foreground">
              {isLoading ? "Memuat..." : formatRupiah(totalBalance)}
            </p>
          </div>
          <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              Dompet Aktif
            </span>
            <p className="font-mono text-base font-semibold tabular-nums text-foreground">
              {isLoading ? "..." : wallets.filter((w) => !w.is_archived).length}
            </p>
          </div>
          <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground">
              Kategori / Transaksi
            </span>
            <p className="font-mono text-base font-semibold tabular-nums text-foreground">
              {isLoading
                ? "..."
                : `${categories.filter((c) => !c.is_archived).length} / ${transactions.length}`}
            </p>
          </div>
          <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-1">
            <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
              <CalendarClock className="w-3.5 h-3.5 text-warning" strokeWidth={1.75} aria-hidden="true" />
              Perlu Konfirmasi
            </span>
            <p className="font-mono text-base font-semibold tabular-nums text-foreground">
              {isLoading ? "..." : `${dueRecurringCount} jadwal`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-outline-variant">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low hover:bg-surface-container-high px-4 py-2 text-xs font-semibold text-foreground transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
            <span>Lihat Landing Page</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
