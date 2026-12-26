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
import { useLanguage } from "@/components/providers/language-provider";
import { ConfirmActionDialog } from "@/components/shared/confirm-action-dialog";
import { useFormatRupiah } from "@/components/shared/use-balance-visibility";
import { useCurrentMonthKey } from "@/components/shared/use-current-month";
import { WalletFormDialog } from "@/components/wallets/wallet-form-dialog";
import { formatMonthLabel } from "@/lib/format";
import { interpolate } from "@/lib/i18n";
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

function WalletsSkeleton() {
  const { messages } = useLanguage();
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label={messages.wallets.loadingAria}
    >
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
  const { locale, messages } = useLanguage();
  const w = messages.wallets;

  const filterLabels: Record<FilterType, string> = {
    all: messages.common.all,
    bank: messages.enums.walletType.bank,
    ewallet: messages.enums.walletType.ewallet,
    cash: messages.enums.walletType.cash,
  };

  const [filterType, setFilterType] = React.useState<FilterType>("all");
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingWallet, setEditingWallet] = React.useState<Wallet | null>(null);
  const [confirmWallet, setConfirmWallet] = React.useState<Wallet | null>(null);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [restoringId, setRestoringId] = React.useState<string | null>(null);
  const [showArchived, setShowArchived] = React.useState(false);

  const currentMonthKey = useCurrentMonthKey();
  const currentMonthLabel = React.useMemo(
    () =>
      currentMonthKey
        ? formatMonthLabel(currentMonthKey, locale)
        : w.thisMonthFallback,
    [currentMonthKey, locale, w.thisMonthFallback]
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
        toast.success(
          interpolate(w.toastArchived, { name: confirmWallet.name }),
          { description: w.toastArchivedDesc }
        );
      } else {
        toast.success(
          interpolate(w.toastDeleted, { name: confirmWallet.name })
        );
      }
      setConfirmWallet(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : w.toastProcessError);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestore = async (wallet: Wallet) => {
    setRestoringId(wallet.id);
    try {
      await updateWallet(wallet.id, { is_archived: false });
      toast.success(interpolate(w.toastRestored, { name: wallet.name }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : w.toastRestoreError);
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
            {w.title}
          </h1>
          <p className="text-sm text-muted-foreground">{w.subtitle}</p>
        </div>

        <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:flex-wrap sm:items-center sm:gap-2.5 shrink-0">
          <Button
            type="button"
            variant="outline"
            disabled={!canTransfer}
            onClick={() => openTransactionModal({ defaultType: "transfer" })}
            title={canTransfer ? w.transferTitleReady : w.transferTitleNeedTwo}
            className="rounded-full border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low hover:bg-surface-container-high h-10 px-3 sm:px-4 cursor-pointer"
          >
            <ArrowLeftRight className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="sm:hidden">{w.transferShort}</span>
            <span className="hidden sm:inline">{w.transferFull}</span>
          </Button>

          <Button
            type="button"
            onClick={handleOpenCreate}
            className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-3 sm:px-5 cursor-pointer"
          >
            <Plus className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
            <span className="sm:hidden">{w.addShort}</span>
            <span className="hidden sm:inline">{w.addFull}</span>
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
            aria-label={w.summaryAria}
            className="rounded-2xl bg-primary-container text-on-primary-container p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
          >
            <div className="flex flex-col gap-1">
              <p className="text-xs sm:text-sm font-medium opacity-90">
                {interpolate(w.totalBalanceHeader, {
                  count: activeWallets.length,
                })}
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
                    {messages.enums.walletType[type]} ({summary.byType[type].count})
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
              aria-label={w.filterAria}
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
                    <span className="relative z-10">{filterLabels[type]}</span>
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
                  {w.emptyTitle}
                </h2>
                <p className="text-sm text-muted-foreground">{w.emptyDesc}</p>
              </div>
              <Button
                type="button"
                onClick={handleOpenCreate}
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 mt-1"
              >
                <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                {w.addFirstCta}
              </Button>
            </div>
          ) : filteredWallets.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-8 text-center flex flex-col items-center gap-3">
              <p className="text-sm text-muted-foreground">
                {w.emptyTypePrefix} <strong>{filterLabels[filterType]}</strong>.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setFilterType("all")}
                  className="rounded-full"
                >
                  {w.showAll}
                </Button>
                <Button
                  type="button"
                  onClick={handleOpenCreate}
                  className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                  {w.addFull}
                </Button>
              </div>
            </div>
          ) : (
            <section
              aria-label={w.activeListAria}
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
                                {messages.enums.walletType[wallet.type]}
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {interpolate(w.txCount, {
                                  count: stats.txCount,
                                })}
                              </span>
                            </div>
                          </div>
                        </div>
                      </header>

                      {/* Saldo Saat Ini */}
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-medium text-muted-foreground">
                          {w.currentBalance}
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
                        aria-label={interpolate(w.cashflowAria, {
                          month: currentMonthLabel,
                          name: wallet.name,
                        })}
                        className="rounded-xl bg-surface-container-low dark:bg-surface-container p-3 grid grid-cols-2 gap-3"
                      >
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                            <ArrowDownLeft
                              className="size-3.5 text-income shrink-0"
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            {w.inLabel}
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
                            {w.outLabel}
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
                        className="inline-flex items-center rounded-full px-3.5 py-1.5 -ml-3.5 text-xs sm:text-sm font-semibold text-primary hover:bg-surface-container-high transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {w.viewHistory}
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
                          aria-label={interpolate(w.transferFromAria, {
                            name: wallet.name,
                          })}
                          title={
                            canTransfer
                              ? interpolate(w.transferFromTitle, {
                                  name: wallet.name,
                                })
                              : w.needTwoWalletsShort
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
                          aria-label={interpolate(w.editAria, {
                            name: wallet.name,
                          })}
                          title={interpolate(w.editTitle, {
                            name: wallet.name,
                          })}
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
                          aria-label={interpolate(
                            willArchive ? w.archiveAria : w.deleteAria,
                            { name: wallet.name }
                          )}
                          title={interpolate(
                            willArchive ? w.archiveTitle : w.deleteTitle,
                            { name: wallet.name }
                          )}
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
              aria-label={w.archivedSectionAria}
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
                      {interpolate(w.archivedHeading, {
                        count: archivedWallets.length,
                      })}
                    </h2>
                    <p className="text-xs text-muted-foreground truncate">
                      {w.archivedSubtitle}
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
                            {messages.enums.walletType[wallet.type]} &bull;{" "}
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
                          {restoringId === wallet.id ? w.restoring : w.restore}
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
        title={interpolate(
          confirmWillArchive ? w.confirmArchiveTitle : w.confirmDeleteTitle,
          { name: confirmWallet?.name ?? "" }
        )}
        description={
          confirmWillArchive
            ? interpolate(w.confirmArchiveDesc, {
                count: confirmStats?.txCount ?? 0,
              })
            : w.confirmDeleteDesc
        }
        confirmLabel={
          confirmWillArchive ? w.confirmArchiveBtn : w.confirmDeleteBtn
        }
        variant={confirmWillArchive ? "warning" : "destructive"}
        isLoading={isProcessing}
        onConfirm={handleConfirmDeleteOrArchive}
      />
    </div>
  );
}
