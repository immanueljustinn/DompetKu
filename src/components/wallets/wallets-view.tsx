"use client";

import * as React from "react";
import Link from "next/link";
import {
  Archive,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Wallet as WalletIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "motion/react";

import { AnimatedRupiah } from "@/components/motion/animated-rupiah";
import {
  SlidingPill,
  WARM_EASE,
} from "@/components/motion/motion-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FinanceIcon } from "@/components/categories/category-icon";
import { useTransactionModal } from "@/components/layout/transaction-modal-context";
import { useFinance } from "@/components/providers/finance-provider";
import { ConfirmActionDialog } from "@/components/shared/confirm-action-dialog";
import { useFormatRupiah } from "@/components/shared/use-balance-visibility";
import { useCurrentMonthKey } from "@/components/shared/use-current-month";
import { WalletFormDialog } from "@/components/wallets/wallet-form-dialog";
import { WALLET_TYPE_LABELS } from "@/lib/constants";
import { formatMonthLabel } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Wallet, WalletType } from "@/types/finance";

type FilterType = WalletType | "all";

interface WalletStats {
  txCount: number;
  isReferenced: boolean;
  monthlyIncome: number;
  monthlyExpense: number;
}

const FILTER_ORDER: FilterType[] = ["all", "bank", "ewallet", "cash"];

const FILTER_LABELS: Record<FilterType, string> = {
  all: "Semua",
  bank: "Bank",
  ewallet: "E-Wallet",
  cash: "Tunai",
};

function WalletsSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true" aria-label="Memuat daftar dompet">
      <Skeleton className="h-32 w-full rounded-2xl" />
      <div className="flex gap-2">
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
        <Skeleton className="h-9 w-24 rounded-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[1, 2, 3].map((idx) => (
          <Skeleton key={idx} className="h-56 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

export function WalletsView() {
  const {
    wallets,
    transactions,
    recurringSchedules,
    isLoading,
    error,
    deleteWallet,
    updateWallet,
  } = useFinance();
  const { openTransactionModal } = useTransactionModal();
  const { formatAmount: formatRupiah, isHidden } = useFormatRupiah();

  const [filterType, setFilterType] = React.useState<FilterType>("all");
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingWallet, setEditingWallet] = React.useState<Wallet | null>(null);
  const [confirmWallet, setConfirmWallet] = React.useState<Wallet | null>(null);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [restoringId, setRestoringId] = React.useState<string | null>(null);
  const [showArchived, setShowArchived] = React.useState(false);

  const currentMonthKey = useCurrentMonthKey();
  const currentMonthLabel = React.useMemo(
    () => (currentMonthKey ? formatMonthLabel(currentMonthKey) : "bulan ini"),
    [currentMonthKey]
  );

  const walletStatsMap = React.useMemo(() => {
    const map = new Map<string, WalletStats>();

    for (const wallet of wallets) {
      map.set(wallet.id, {
        txCount: 0,
        isReferenced: false,
        monthlyIncome: 0,
        monthlyExpense: 0,
      });
    }

    for (const tx of transactions) {
      const source = map.get(tx.wallet_id);
      const isCurrentMonth =
        currentMonthKey !== null && tx.date.startsWith(currentMonthKey);

      if (source) {
        source.txCount += 1;
        source.isReferenced = true;
        if (isCurrentMonth) {
          if (tx.type === "income") {
            source.monthlyIncome += tx.amount;
          } else if (tx.type === "expense") {
            source.monthlyExpense += tx.amount;
          }
        }
      }

      if (tx.type === "transfer" && tx.to_wallet_id) {
        const target = map.get(tx.to_wallet_id);
        if (target) {
          target.txCount += 1;
          target.isReferenced = true;
        }
      }
    }

    for (const schedule of recurringSchedules) {
      const stat = map.get(schedule.wallet_id);
      if (stat) {
        stat.isReferenced = true;
      }
    }

    return map;
  }, [wallets, transactions, recurringSchedules, currentMonthKey]);

  const activeWallets = React.useMemo(
    () => wallets.filter((w) => !w.is_archived),
    [wallets]
  );

  const archivedWallets = React.useMemo(
    () => wallets.filter((w) => w.is_archived),
    [wallets]
  );

  const summary = React.useMemo(() => {
    let totalBalance = 0;
    const byType: Record<WalletType, { count: number; balance: number }> = {
      bank: { count: 0, balance: 0 },
      ewallet: { count: 0, balance: 0 },
      cash: { count: 0, balance: 0 },
    };

    for (const wallet of activeWallets) {
      totalBalance += wallet.balance;
      byType[wallet.type].count += 1;
      byType[wallet.type].balance += wallet.balance;
    }

    return { totalBalance, byType };
  }, [activeWallets]);

  const filteredWallets = React.useMemo(() => {
    if (filterType === "all") return activeWallets;
    return activeWallets.filter((w) => w.type === filterType);
  }, [activeWallets, filterType]);

  const canTransfer = activeWallets.length >= 2;

  const handleOpenCreate = () => {
    setEditingWallet(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (wallet: Wallet) => {
    setEditingWallet(wallet);
    setFormOpen(true);
  };

  const handleConfirmDeleteOrArchive = async () => {
    if (!confirmWallet) return;
    setIsProcessing(true);
    try {
      const result = await deleteWallet(confirmWallet.id);
      if (result.action === "archived") {
        toast.success(`Dompet "${confirmWallet.name}" telah diarsipkan.`, {
          description:
            "Riwayat transaksi terkait tetap aman dan bisa dipulihkan kapan saja.",
        });
      } else {
        toast.success(`Dompet "${confirmWallet.name}" berhasil dihapus.`);
      }
      setConfirmWallet(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memproses dompet."
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestore = async (wallet: Wallet) => {
    setRestoringId(wallet.id);
    try {
      await updateWallet(wallet.id, { is_archived: false });
      toast.success(`Dompet "${wallet.name}" berhasil dipulihkan.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal memulihkan dompet."
      );
    } finally {
      setRestoringId(null);
    }
  };

  const confirmStats = confirmWallet
    ? walletStatsMap.get(confirmWallet.id)
    : undefined;
  const confirmWillArchive = Boolean(confirmStats?.isReferenced);

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Dompet
          </h1>
          <p className="text-sm text-muted-foreground">
            Kelola akun tunai, rekening bank, dan e-wallet Anda dalam satu tempat.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:flex-wrap sm:items-center sm:gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            disabled={!canTransfer}
            onClick={() => openTransactionModal({ defaultType: "transfer" })}
            title={
              canTransfer
                ? "Catat transfer antar dompet"
                : "Tambahkan minimal 2 dompet aktif untuk transfer"
            }
            className="rounded-full border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low hover:bg-surface-container-high h-10 px-3 sm:px-4 cursor-pointer"
          >
            <ArrowLeftRight className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="sm:hidden">Transfer</span>
            <span className="hidden sm:inline">Transfer Antar Dompet</span>
          </Button>

          <Button
            type="button"
            onClick={handleOpenCreate}
            className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-3 sm:px-5 cursor-pointer"
          >
            <Plus className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="sm:hidden">Tambah</span>
            <span className="hidden sm:inline">Tambah Dompet</span>
          </Button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger-container/60 px-4 py-3 text-sm text-on-danger-container"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <WalletsSkeleton />
      ) : (
        <>
          {/* Total Saldo Hero Banner (Adopsi Stitch + Responsif 3 Tipe) */}
          <section
            aria-label="Ringkasan total saldo"
            className="rounded-2xl bg-primary-container text-on-primary-container p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
          >
            <div className="flex flex-col gap-1">
              <p className="text-xs sm:text-sm font-medium opacity-90">
                Total Saldo Gabungan ({activeWallets.length} Dompet Aktif)
              </p>
              <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-white tracking-tight">
                <AnimatedRupiah
                  value={summary.totalBalance}
                  format={(v) => formatRupiah(v)}
                  hidden={isHidden}
                />
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-5 pt-3 border-t border-white/15 lg:pt-0 lg:border-t-0 lg:border-l lg:pl-6">
              {(["bank", "ewallet", "cash"] as WalletType[]).map((type) => (
                <div
                  key={type}
                  className={cn(
                    "flex flex-col gap-0.5",
                    type === "cash" && "col-span-2 sm:col-span-1"
                  )}
                >
                  <span className="text-xs opacity-85">
                    {WALLET_TYPE_LABELS[type]} ({summary.byType[type].count})
                  </span>
                  <span className="font-mono text-sm sm:text-base font-semibold tabular-nums text-white">
                    <AnimatedRupiah
                      value={summary.byType[type].balance}
                      format={(v) => formatRupiah(v)}
                      hidden={isHidden}
                    />
                  </span>
                </div>
              ))}
            </div>
          </section>

          {/* Filter Tipe Dompet */}
          {activeWallets.length > 0 && (
            <div
              role="group"
              aria-label="Filter tipe dompet"
              className="flex flex-wrap items-center gap-2"
            >
              {FILTER_ORDER.map((type) => {
                const count =
                  type === "all"
                    ? activeWallets.length
                    : summary.byType[type].count;
                const isActive = filterType === type;
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setFilterType(type)}
                    className={cn(
                      "relative inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                      isActive
                        ? "border-primary/40 text-primary-foreground"
                        : "border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-muted-foreground hover:bg-surface-container-high hover:text-foreground"
                    )}
                  >
                    {isActive && (
                      <SlidingPill
                        layoutId="wallets-type-filter-pill"
                        className="bg-primary"
                      />
                    )}
                    <span className="relative z-10">{FILTER_LABELS[type]}</span>
                    <span
                      className={cn(
                        "relative z-10 rounded-full px-1.5 py-0.5 text-[11px] font-mono tabular-nums leading-none",
                        isActive
                          ? "bg-white/20 text-primary-foreground"
                          : "bg-surface-container text-muted-foreground"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Grid Kartu Dompet Aktif */}
          {activeWallets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-8 sm:p-10 text-center flex flex-col items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-full bg-surface-container text-primary">
                <WalletIcon className="size-6" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-1 max-w-md">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  Belum ada dompet aktif
                </h2>
                <p className="text-sm text-muted-foreground">
                  Tambahkan dompet tunai, rekening bank, atau e-wallet pertamamu
                  untuk mulai memantau saldo.
                </p>
              </div>
              <Button
                type="button"
                onClick={handleOpenCreate}
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 mt-1"
              >
                <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                Tambah Dompet Pertama
              </Button>
            </div>
          ) : filteredWallets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-8 text-center flex flex-col items-center gap-3">
              <p className="text-sm text-muted-foreground">
                Belum ada dompet bertipe <strong>{FILTER_LABELS[filterType]}</strong>.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFilterType("all")}
                  className="rounded-full"
                >
                  Tampilkan Semua
                </Button>
                <Button
                  type="button"
                  onClick={handleOpenCreate}
                  className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                  Tambah Dompet
                </Button>
              </div>
            </div>
          ) : (
            <section
              aria-label="Daftar dompet aktif"
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-stretch"
            >
              <AnimatePresence mode="popLayout" initial={false}>
              {filteredWallets.map((wallet) => {
                const stats = walletStatsMap.get(wallet.id) ?? {
                  txCount: 0,
                  isReferenced: false,
                  monthlyIncome: 0,
                  monthlyExpense: 0,
                };
                const willArchive = stats.isReferenced;

                return (
                  <motion.article
                    key={wallet.id}
                    layout
                    initial={{ opacity: 0, y: 12, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.24, ease: WARM_EASE }}
                    className="card-lift h-full rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="flex flex-col gap-4">
                      {/* Header Kartu */}
                      <header className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="flex size-11 shrink-0 items-center justify-center rounded-xl text-white"
                            style={{ backgroundColor: wallet.color }}
                          >
                            <FinanceIcon
                              name={wallet.icon}
                              className="size-5"
                              aria-hidden="true"
                            />
                          </span>
                          <div className="min-w-0">
                            <h2 className="truncate font-sans text-base font-semibold text-foreground">
                              {wallet.name}
                            </h2>
                            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                              <Badge
                                variant="secondary"
                                className="rounded-full text-[11px] font-medium px-2 py-0"
                              >
                                {WALLET_TYPE_LABELS[wallet.type]}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {stats.txCount} transaksi
                              </span>
                            </div>
                          </div>
                        </div>
                      </header>

                      {/* Saldo Saat Ini */}
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-medium text-muted-foreground">
                          Saldo Saat Ini
                        </span>
                        <p
                          className={cn(
                            "font-mono text-xl font-semibold tabular-nums tracking-tight",
                            wallet.balance < 0
                              ? "text-danger"
                              : "text-foreground"
                          )}
                        >
                          {formatRupiah(wallet.balance)}
                        </p>
                      </div>

                      {/* Mini Arus Kas Bulan Ini (Adopsi Stitch) */}
                      <div
                        aria-label={`Arus kas ${currentMonthLabel} untuk ${wallet.name}`}
                        className="rounded-xl bg-surface-container-low dark:bg-surface-container p-3 grid grid-cols-2 gap-3"
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                            <ArrowDownLeft
                              className="size-3.5 text-income shrink-0"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            Masuk
                          </span>
                          <p
                            className={cn(
                              "font-mono text-xs sm:text-sm font-semibold tabular-nums truncate",
                              stats.monthlyIncome > 0
                                ? "text-income"
                                : "text-muted-foreground"
                            )}
                            title={
                              isHidden
                                ? undefined
                                : formatRupiah(stats.monthlyIncome, {
                                    showSign: true,
                                  })
                            }
                          >
                            {stats.monthlyIncome > 0
                              ? formatRupiah(stats.monthlyIncome, {
                                  showSign: true,
                                  compact: true,
                                })
                              : "Rp 0"}
                          </p>
                        </div>

                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                            <ArrowUpRight
                              className="size-3.5 text-danger shrink-0"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            Keluar
                          </span>
                          <p
                            className={cn(
                              "font-mono text-xs sm:text-sm font-semibold tabular-nums truncate",
                              stats.monthlyExpense > 0
                                ? "text-danger"
                                : "text-muted-foreground"
                            )}
                            title={
                              isHidden
                                ? undefined
                                : formatRupiah(-stats.monthlyExpense)
                            }
                          >
                            {stats.monthlyExpense > 0
                              ? formatRupiah(-stats.monthlyExpense, {
                                  compact: true,
                                })
                              : "Rp 0"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Footer Kartu: Lihat Mutasi + Aksi Sentuh Nyaman */}
                    <footer className="pt-3 border-t border-outline-variant/70 flex items-center justify-between gap-2">
                      <Link
                        href={`/transactions?walletId=${encodeURIComponent(wallet.id)}`}
                        className="text-xs sm:text-sm font-semibold text-primary hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
                      >
                        Lihat Mutasi
                      </Link>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!canTransfer}
                          onClick={() =>
                            openTransactionModal({
                              defaultType: "transfer",
                              defaultWalletId: wallet.id,
                            })
                          }
                          aria-label={`Transfer dari dompet ${wallet.name}`}
                          title={
                            canTransfer
                              ? `Transfer dari ${wallet.name}`
                              : "Perlu minimal 2 dompet aktif"
                          }
                          className="inline-flex size-10 sm:size-9 items-center justify-center rounded-full border border-outline-variant/70 text-tertiary hover:bg-tertiary-container/25 disabled:opacity-40 disabled:pointer-events-none transition-colors cursor-pointer"
                        >
                          <ArrowLeftRight
                            className="size-4"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleOpenEdit(wallet)}
                          aria-label={`Edit dompet ${wallet.name}`}
                          title={`Edit ${wallet.name}`}
                          className="inline-flex size-10 sm:size-9 items-center justify-center rounded-full border border-outline-variant/70 text-muted-foreground hover:bg-surface-container-high hover:text-foreground transition-colors cursor-pointer"
                        >
                          <Pencil
                            className="size-4"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmWallet(wallet)}
                          aria-label={
                            willArchive
                              ? `Arsipkan dompet ${wallet.name}`
                              : `Hapus dompet ${wallet.name}`
                          }
                          title={
                            willArchive
                              ? `Arsipkan ${wallet.name}`
                              : `Hapus ${wallet.name}`
                          }
                          className={cn(
                            "inline-flex size-10 sm:size-9 items-center justify-center rounded-full border border-outline-variant/70 transition-colors cursor-pointer",
                            willArchive
                              ? "text-warning hover:bg-warning-container/60"
                              : "text-danger hover:bg-danger-container/60"
                          )}
                        >
                          {willArchive ? (
                            <Archive
                              className="size-4"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          ) : (
                            <Trash2
                              className="size-4"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </div>
                    </footer>
                  </motion.article>
                );
              })}
              </AnimatePresence>
            </section>
          )}

          {/* Bagian Dompet Diarsipkan (Collapsible) */}
          {archivedWallets.length > 0 && (
            <section
              aria-label="Dompet diarsipkan"
              className="rounded-2xl border border-outline-variant bg-surface-container-low dark:bg-surface-container-low overflow-hidden"
            >
              <button
                type="button"
                aria-expanded={showArchived}
                onClick={() => setShowArchived((prev) => !prev)}
                className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-surface-container transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-container text-muted-foreground">
                    <Archive className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm sm:text-base font-semibold text-foreground">
                      Dompet Diarsipkan ({archivedWallets.length})
                    </h2>
                    <p className="text-xs text-muted-foreground truncate">
                      Riwayat transaksi tetap tersimpan dan dapat dipulihkan kapan saja.
                    </p>
                  </div>
                </div>
                {showArchived ? (
                  <ChevronUp className="size-4 text-muted-foreground shrink-0" aria-hidden="true" />
                ) : (
                  <ChevronDown className="size-4 text-muted-foreground shrink-0" aria-hidden="true" />
                )}
              </button>

              {showArchived && (
                <div className="border-t border-outline-variant divide-y divide-outline-variant/70">
                  {archivedWallets.map((wallet) => (
                    <div
                      key={wallet.id}
                      className="px-5 py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="flex size-9 shrink-0 items-center justify-center rounded-xl text-white opacity-70"
                          style={{ backgroundColor: wallet.color }}
                        >
                          <FinanceIcon
                            name={wallet.icon}
                            className="size-4"
                            aria-hidden="true"
                          />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-foreground">
                            {wallet.name}
                          </p>
                          <p className="text-xs text-muted-foreground font-mono tabular-nums">
                            {WALLET_TYPE_LABELS[wallet.type]} &bull;{" "}
                            {formatRupiah(wallet.balance)}
                          </p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={restoringId === wallet.id}
                        onClick={() => void handleRestore(wallet)}
                        className="rounded-full shrink-0 border-outline-variant"
                      >
                        <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                        <span>
                          {restoringId === wallet.id ? "Memulihkan..." : "Pulihkan"}
                        </span>
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </>
      )}

      {/* Dialog Tambah / Edit Dompet */}
      <WalletFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingWallet(null);
        }}
        wallet={editingWallet}
      />

      {/* Dialog Konfirmasi Arsip / Hapus (showCloseButton={false}) */}
      <ConfirmActionDialog
        open={Boolean(confirmWallet)}
        onOpenChange={(open) => {
          if (!open) setConfirmWallet(null);
        }}
        title={
          confirmWillArchive
            ? `Arsipkan dompet "${confirmWallet?.name ?? ""}"?`
            : `Hapus dompet "${confirmWallet?.name ?? ""}"?`
        }
        description={
          confirmWillArchive
            ? `Dompet ini sudah terhubung dengan ${
                confirmStats?.txCount ?? 0
              } transaksi atau jadwal rutin. Mengarsipkan akan menyembunyikannya dari daftar aktif, namun seluruh riwayat tetap aman dan dapat dipulihkan kapan saja.`
            : "Dompet ini belum memiliki transaksi maupun jadwal rutin sehingga akan dihapus secara permanen."
        }
        confirmLabel={confirmWillArchive ? "Arsipkan Dompet" : "Hapus Dompet"}
        variant={confirmWillArchive ? "warning" : "destructive"}
        isLoading={isProcessing}
        onConfirm={handleConfirmDeleteOrArchive}
      />
    </div>
  );
}
