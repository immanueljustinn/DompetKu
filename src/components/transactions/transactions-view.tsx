"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Pencil,
  Plus,
  ReceiptText,
  Repeat,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  TrendingDown,
  TrendingUp,
  Wallet as WalletIcon,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { AnimatedRupiah } from "@/components/motion/animated-rupiah";
import { SlidingPill } from "@/components/motion/motion-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { FinanceIcon } from "@/components/categories/category-icon";
import { useTransactionModal } from "@/components/layout/transaction-modal-context";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { ConfirmActionDialog } from "@/components/shared/confirm-action-dialog";
import { MonthSelector } from "@/components/shared/month-selector";
import { useCurrentMonthKey } from "@/components/shared/use-current-month";
import { useFormatRupiah } from "@/components/shared/use-balance-visibility";
import { TransactionDetailDialog } from "@/components/transactions/transaction-detail-dialog";
import {
  formatDateShort,
  formatMonthLabel,
  formatRelativeDateGroup,
  formatRupiah as formatRupiahRaw,
} from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type {
  Category,
  RecurringSchedule,
  Transaction,
  TransactionType,
  Wallet,
} from "@/types/finance";

type TypeFilter = TransactionType | "all";

interface DateGroup {
  date: string;
  label: string;
  items: Transaction[];
  dailyIncome: number;
  dailyExpense: number;
  dailyNet: number;
}

export function TransactionsSkeleton() {
  const { messages } = useLanguage();
  return (
    <div
      className="flex flex-col gap-3.5 sm:gap-5"
      aria-busy="true"
      aria-label={messages.transactions.loadingAria}
    >
      {/* Mobile skeleton */}
      <div className="flex flex-col gap-2.5 sm:hidden">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-10 w-52 rounded-full" />
          <Skeleton className="h-10 w-24 rounded-full" />
        </div>
        <Skeleton className="h-10 w-full rounded-full" />
      </div>
      <Skeleton className="h-24 w-full rounded-2xl sm:hidden" />

      {/* Desktop skeleton */}
      <Skeleton className="hidden sm:block h-36 w-full rounded-2xl" />
      <div className="hidden sm:grid sm:grid-cols-3 gap-3.5">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>

      <div className="flex flex-col gap-3">
        <Skeleton className="h-6 w-32 rounded-full" />
        <Skeleton className="h-44 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function TransactionsView() {
  const searchParams = useSearchParams();
  const walletIdParam = searchParams.get("walletId");

  const {
    wallets,
    categories,
    transactions,
    recurringSchedules,
    isLoading,
    error,
    deleteTransaction,
  } = useFinance();
  const { openTransactionModal } = useTransactionModal();
  const { formatAmount: formatRupiah, isHidden } = useFormatRupiah();
  const { locale, messages } = useLanguage();
  const t = messages.transactions;

  const typeFilterOptions = React.useMemo<
    { value: TypeFilter; label: string }[]
  >(
    () => [
      { value: "all", label: messages.common.all },
      { value: "expense", label: messages.enums.transactionType.expense },
      { value: "income", label: messages.enums.transactionType.income },
      { value: "transfer", label: messages.enums.transactionType.transfer },
    ],
    [messages]
  );

  const currentMonthKey = useCurrentMonthKey();

  const [selectedMonth, setSelectedMonth] = React.useState<string | null>(null);
  const [typeFilter, setTypeFilter] = React.useState<TypeFilter>("all");
  const [walletFilterState, setWalletFilterState] = React.useState<{
    sourceParam: string | null;
    value: string;
  }>(() => ({
    sourceParam: walletIdParam,
    value: walletIdParam || "all",
  }));
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [searchQuery, setSearchQuery] = React.useState<string>("");

  const [confirmTx, setConfirmTx] = React.useState<Transaction | null>(null);
  const [detailTx, setDetailTx] = React.useState<Transaction | null>(null);
  const [filterSheetOpen, setFilterSheetOpen] = React.useState(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const walletFilter =
    walletFilterState.sourceParam === walletIdParam
      ? walletFilterState.value
      : walletIdParam || "all";

  const setWalletFilter = React.useCallback(
    (nextValue: string) => {
      setWalletFilterState({ sourceParam: walletIdParam, value: nextValue });
    },
    [walletIdParam]
  );

  const effectiveMonth = selectedMonth ?? currentMonthKey ?? "all";

  const walletMap = React.useMemo(() => {
    const map = new Map<string, Wallet>();
    for (const w of wallets) map.set(w.id, w);
    return map;
  }, [wallets]);

  const categoryMap = React.useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const recurringMap = React.useMemo(() => {
    const map = new Map<string, RecurringSchedule>();
    for (const r of recurringSchedules) map.set(r.id, r);
    return map;
  }, [recurringSchedules]);

  // Opsi dompet untuk filter (aktif + arsip yang punya transaksi)
  const filterableWallets = React.useMemo(() => {
    const usedIds = new Set<string>();
    for (const tx of transactions) {
      usedIds.add(tx.wallet_id);
      if (tx.to_wallet_id) usedIds.add(tx.to_wallet_id);
    }
    return wallets.filter(
      (w) => !w.is_archived || usedIds.has(w.id) || w.id === walletFilter
    );
  }, [wallets, transactions, walletFilter]);

  // Opsi kategori untuk filter (mengikuti tipe transaksi jika dipilih)
  const filterableCategories = React.useMemo(() => {
    if (typeFilter === "transfer") return [];
    const usedIds = new Set<string>();
    for (const tx of transactions) {
      if (tx.category_id) usedIds.add(tx.category_id);
    }
    return categories.filter((c) => {
      if (typeFilter !== "all" && c.type !== typeFilter) return false;
      return !c.is_archived || usedIds.has(c.id) || c.id === categoryFilter;
    });
  }, [categories, transactions, typeFilter, categoryFilter]);

  const handleTypeFilterChange = (nextType: TypeFilter) => {
    setTypeFilter(nextType);
    if (nextType === "transfer") {
      setCategoryFilter("all");
      return;
    }
    if (nextType !== "all" && categoryFilter !== "all") {
      const currentCat = categoryMap.get(categoryFilter);
      if (currentCat && currentCat.type !== nextType) {
        setCategoryFilter("all");
      }
    }
  };

  const handleResetFilters = () => {
    setSelectedMonth(null);
    setTypeFilter("all");
    setWalletFilter("all");
    setCategoryFilter("all");
    setSearchQuery("");
  };

  const hasActiveFilters =
    typeFilter !== "all" ||
    walletFilter !== "all" ||
    categoryFilter !== "all" ||
    searchQuery.trim().length > 0 ||
    (selectedMonth !== null && selectedMonth !== currentMonthKey);

  const activeSheetFilterCount =
    (effectiveMonth === "all" ? 1 : 0) +
    (typeFilter !== "all" ? 1 : 0) +
    (walletFilter !== "all" ? 1 : 0) +
    (categoryFilter !== "all" ? 1 : 0);

  const isNonCurrentSpecificMonth =
    selectedMonth !== null &&
    selectedMonth !== "all" &&
    currentMonthKey !== null &&
    selectedMonth !== currentMonthKey;

  const activeTypeLabel =
    typeFilterOptions.find((opt) => opt.value === typeFilter)?.label ?? "";

  // Filter & urutkan transaksi
  const filteredTransactions = React.useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return transactions
      .filter((tx) => {
        if (effectiveMonth !== "all" && !tx.date.startsWith(effectiveMonth)) {
          return false;
        }
        if (typeFilter !== "all" && tx.type !== typeFilter) {
          return false;
        }
        if (
          walletFilter !== "all" &&
          tx.wallet_id !== walletFilter &&
          tx.to_wallet_id !== walletFilter
        ) {
          return false;
        }
        if (categoryFilter !== "all" && tx.category_id !== categoryFilter) {
          return false;
        }
        if (query) {
          const noteMatch = tx.note?.toLowerCase().includes(query) ?? false;
          const catName = tx.category_id
            ? categoryMap.get(tx.category_id)?.name.toLowerCase() ?? ""
            : "";
          const fromWalletName =
            walletMap.get(tx.wallet_id)?.name.toLowerCase() ?? "";
          const toWalletName = tx.to_wallet_id
            ? walletMap.get(tx.to_wallet_id)?.name.toLowerCase() ?? ""
            : "";

          const transferMatch =
            tx.type === "transfer" && "transfer".includes(query);

          if (
            !noteMatch &&
            !catName.includes(query) &&
            !fromWalletName.includes(query) &&
            !toWalletName.includes(query) &&
            !transferMatch
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        const dateCmp = b.date.localeCompare(a.date);
        if (dateCmp !== 0) return dateCmp;
        return b.created_at.localeCompare(a.created_at);
      });
  }, [
    transactions,
    effectiveMonth,
    typeFilter,
    walletFilter,
    categoryFilter,
    searchQuery,
    categoryMap,
    walletMap,
  ]);

  // Ringkasan hasil filter (mengecualikan transfer sesuai aturan bisnis)
  const summary = React.useMemo(() => {
    let totalIncome = 0;
    let totalExpense = 0;
    let transferCount = 0;
    let transferTotal = 0;

    for (const tx of filteredTransactions) {
      if (tx.type === "income") {
        totalIncome += tx.amount;
      } else if (tx.type === "expense") {
        totalExpense += tx.amount;
      } else if (tx.type === "transfer") {
        transferCount += 1;
        transferTotal += tx.amount;
      }
    }

    return {
      totalIncome,
      totalExpense,
      netCashflow: totalIncome - totalExpense,
      transferCount,
      transferTotal,
      count: filteredTransactions.length,
    };
  }, [filteredTransactions]);

  // Pengelompokan per tanggal
  const dateGroups = React.useMemo<DateGroup[]>(() => {
    const groupMap = new Map<string, DateGroup>();

    for (const tx of filteredTransactions) {
      let group = groupMap.get(tx.date);
      if (!group) {
        group = {
          date: tx.date,
          label: formatRelativeDateGroup(tx.date, locale),
          items: [],
          dailyIncome: 0,
          dailyExpense: 0,
          dailyNet: 0,
        };
        groupMap.set(tx.date, group);
      }

      group.items.push(tx);
      if (tx.type === "income") {
        group.dailyIncome += tx.amount;
        group.dailyNet += tx.amount;
      } else if (tx.type === "expense") {
        group.dailyExpense += tx.amount;
        group.dailyNet -= tx.amount;
      }
    }

    return Array.from(groupMap.values());
  }, [filteredTransactions, locale]);

  const handleConfirmDelete = async () => {
    if (!confirmTx) return;
    setIsDeleting(true);
    try {
      await deleteTransaction(confirmTx.id);
      toast.success(t.deleteSuccessToast, {
        description: t.deleteSuccessDesc,
      });
      setConfirmTx(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : t.deleteErrorToast);
    } finally {
      setIsDeleting(false);
    }
  };

  const selectedWalletObj =
    walletFilter !== "all" ? walletMap.get(walletFilter) : undefined;
  const selectedCategoryObj =
    categoryFilter !== "all" ? categoryMap.get(categoryFilter) : undefined;

  const confirmSummaryText = React.useMemo(() => {
    if (!confirmTx) return "";
    const fromName =
      walletMap.get(confirmTx.wallet_id)?.name ?? t.sourceWalletFallback;
    if (confirmTx.type === "transfer") {
      const toName =
        (confirmTx.to_wallet_id
          ? walletMap.get(confirmTx.to_wallet_id)?.name
          : null) ?? t.targetWalletFallback;
      return interpolate(t.deleteTransferDesc, {
        amount: formatRupiahRaw(confirmTx.amount),
        from: fromName,
        to: toName,
        date: formatDateShort(confirmTx.date, locale),
      });
    }
    const catName =
      (confirmTx.category_id
        ? categoryMap.get(confirmTx.category_id)?.name
        : null) ?? t.title;
    const typeText = messages.enums.transactionType[confirmTx.type];
    return interpolate(t.deleteNormalDesc, {
      type: typeText,
      category: catName,
      amount: formatRupiahRaw(confirmTx.amount),
      wallet: fromName,
      date: formatDateShort(confirmTx.date, locale),
    });
  }, [confirmTx, walletMap, categoryMap, locale, t, messages.enums.transactionType]);

  const periodCaption =
    effectiveMonth === "all"
      ? messages.date.allMonths
      : formatMonthLabel(effectiveMonth, locale);

  return (
    <div className="flex flex-col gap-3.5 sm:gap-6">
      {/* Semantic heading untuk mobile (judul visual sudah tampil di MobileHeader) */}
      <h1 className="sr-only sm:hidden">{t.title}</h1>

      {/* Page Header (Tablet & Desktop >= sm) */}
      <header className="hidden sm:flex sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            {t.title}
          </h1>
          <p className="text-sm text-muted-foreground">{t.subtitle}</p>
        </div>

        <Button
          type="button"
          onClick={() =>
            openTransactionModal({
              defaultWalletId:
                walletFilter !== "all" ? walletFilter : undefined,
              defaultType:
                typeFilter !== "all" ? typeFilter : "expense",
            })
          }
          className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-5 self-start sm:self-auto shrink-0 cursor-pointer"
        >
          <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
          <span>{messages.shell.recordTransaction}</span>
        </Button>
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
        <TransactionsSkeleton />
      ) : (
        <>
          {/* Mobile Compact Filter Bar (< sm) */}
          <section
            aria-label={t.filterMobileAria}
            className="flex flex-col gap-2.5 sm:hidden"
          >
            {/* Baris 1: MonthSelector ringkas + Tombol Filter Sheet */}
            <div className="flex items-center justify-between gap-2">
              <MonthSelector
                value={effectiveMonth}
                onChange={(next) => setSelectedMonth(next)}
                currentMonthKey={null}
                allowAll={false}
                className="min-w-0"
              />

              <button
                type="button"
                onClick={() => setFilterSheetOpen(true)}
                aria-expanded={filterSheetOpen}
                aria-controls="mobile-tx-filter-sheet"
                className={cn(
                  "inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  activeSheetFilterCount > 0
                    ? "border-primary/40 bg-primary/10 text-primary dark:bg-primary/20"
                    : "border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-foreground hover:bg-surface-container-high"
                )}
              >
                <SlidersHorizontal
                  className="size-3.5 shrink-0"
                  strokeWidth={1.85}
                  aria-hidden="true"
                />
                <span>{t.filterButton}</span>
                {activeSheetFilterCount > 0 && (
                  <span className="inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-primary text-primary-foreground px-1 font-mono text-[11px] font-semibold tabular-nums leading-none">
                    {activeSheetFilterCount}
                  </span>
                )}
              </button>
            </div>

            {/* Baris 2: Input Pencarian */}
            <div className="relative w-full">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t.searchPlaceholder}
                aria-label={t.searchAria}
                className="h-10 rounded-full border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low pl-9 pr-9 text-sm"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={t.clearSearchAria}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-container-high hover:text-foreground cursor-pointer"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Baris 3 (Kondisional): Chip Filter Aktif & Pintasan Bulan Ini */}
            {(activeSheetFilterCount > 0 || isNonCurrentSpecificMonth) && (
              <div className="flex flex-wrap items-center gap-1.5">
                {isNonCurrentSpecificMonth && currentMonthKey && (
                  <button
                    type="button"
                    onClick={() => setSelectedMonth(currentMonthKey)}
                    className="inline-flex items-center gap-1 rounded-full border border-outline-variant bg-surface-container-low px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-surface-container-high cursor-pointer"
                  >
                    <span>{t.goToThisMonth}</span>
                  </button>
                )}

                {effectiveMonth === "all" && (
                  <button
                    type="button"
                    onClick={() => setSelectedMonth(null)}
                    aria-label={t.removeAllMonthsFilterAria}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary cursor-pointer"
                  >
                    <span>{messages.date.allMonths}</span>
                    <X className="size-3" aria-hidden="true" />
                  </button>
                )}

                {typeFilter !== "all" && (
                  <button
                    type="button"
                    onClick={() => handleTypeFilterChange("all")}
                    aria-label={interpolate(t.removeFilterAria, {
                      label: activeTypeLabel,
                    })}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary cursor-pointer"
                  >
                    <span>{activeTypeLabel}</span>
                    <X className="size-3" aria-hidden="true" />
                  </button>
                )}

                {selectedWalletObj && (
                  <button
                    type="button"
                    onClick={() => setWalletFilter("all")}
                    aria-label={interpolate(t.removeWalletFilterAria, {
                      name: selectedWalletObj.name,
                    })}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary cursor-pointer max-w-44"
                  >
                    <span className="truncate">{selectedWalletObj.name}</span>
                    <X className="size-3 shrink-0" aria-hidden="true" />
                  </button>
                )}

                {selectedCategoryObj && (
                  <button
                    type="button"
                    onClick={() => setCategoryFilter("all")}
                    aria-label={interpolate(t.removeCategoryFilterAria, {
                      name: selectedCategoryObj.name,
                    })}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary cursor-pointer max-w-44"
                  >
                    <span className="truncate">{selectedCategoryObj.name}</span>
                    <X className="size-3 shrink-0" aria-hidden="true" />
                  </button>
                )}

                {activeSheetFilterCount > 1 && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                  >
                    <RotateCcw className="size-3" aria-hidden="true" />
                    <span>{messages.common.reset}</span>
                  </button>
                )}
              </div>
            )}
          </section>

          {/* Filter Bar Tablet & Desktop (>= sm) */}
          <section
            aria-label={t.filterDesktopAria}
            className="hidden sm:flex rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-4 sm:p-5 flex-col gap-4"
          >
            {/* Baris 1: Bulan Kalender + Pencarian */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <MonthSelector
                value={effectiveMonth}
                onChange={(next) => setSelectedMonth(next)}
                currentMonthKey={currentMonthKey}
                allowAll
              />

              <div className="relative w-full lg:max-w-xs">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <Input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  aria-label={t.searchAria}
                  className="h-10 rounded-full border-outline-variant bg-background pl-9 pr-9 text-sm"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label={t.clearSearchAria}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-surface-container-high hover:text-foreground cursor-pointer"
                  >
                    <X className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>

            {/* Baris 2: Chip Tipe + Dropdown Dompet & Kategori + Reset */}
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pt-3 border-t border-outline-variant/60">
              <div
                role="group"
                aria-label={t.filterTypeAria}
                className="flex flex-wrap items-center gap-1.5"
              >
                {typeFilterOptions.map((opt) => {
                  const isActive = typeFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleTypeFilterChange(opt.value)}
                      className={cn(
                        "relative rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                        isActive
                          ? "border-primary/40 text-primary-foreground"
                          : "border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-muted-foreground hover:bg-surface-container-high hover:text-foreground"
                      )}
                    >
                      {isActive && (
                        <SlidingPill
                          layoutId="transactions-type-filter-pill"
                          className="bg-primary"
                        />
                      )}
                      <span className="relative z-10">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:flex xl:items-center gap-2.5">
                {/* Filter Dompet */}
                <Select
                  value={walletFilter}
                  onValueChange={(val) => setWalletFilter(val ?? "all")}
                >
                  <SelectTrigger
                    aria-label={t.filterWalletAria}
                    className="w-full xl:w-48 h-9 rounded-full border-outline-variant bg-background px-3.5 text-xs font-medium"
                  >
                    <SelectValue>
                      {selectedWalletObj ? (
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="size-2 rounded-full shrink-0"
                            style={{ backgroundColor: selectedWalletObj.color }}
                          />
                          <span className="truncate">
                            {selectedWalletObj.name}
                          </span>
                        </span>
                      ) : (
                        <span className="flex items-center gap-1.5 text-muted-foreground">
                          <WalletIcon
                            className="size-3.5 shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span>{t.allWallets}</span>
                        </span>
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent align="start" alignItemWithTrigger={false}>
                    <SelectItem value="all">{t.allWallets}</SelectItem>
                    {filterableWallets.map((w) => (
                      <SelectItem key={w.id} value={w.id}>
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="size-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: w.color }}
                          />
                          <span className="truncate">
                            {w.name}
                            {w.is_archived ? t.archivedSuffix : ""}
                          </span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Filter Kategori */}
                <Select
                  value={categoryFilter}
                  onValueChange={(val) => setCategoryFilter(val ?? "all")}
                  disabled={typeFilter === "transfer"}
                >
                  <SelectTrigger
                    aria-label={t.filterCategoryAria}
                    className="w-full xl:w-52 h-9 rounded-full border-outline-variant bg-background px-3.5 text-xs font-medium"
                  >
                    <SelectValue>
                      {selectedCategoryObj ? (
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="size-2 rounded-full shrink-0"
                            style={{
                              backgroundColor: selectedCategoryObj.color,
                            }}
                          />
                          <span className="truncate">
                            {selectedCategoryObj.name}
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">
                          {typeFilter === "transfer"
                            ? t.noCategoryTransfer
                            : t.allCategories}
                        </span>
                      )}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent align="start" alignItemWithTrigger={false}>
                    <SelectItem value="all">{t.allCategories}</SelectItem>
                    {filterableCategories.map((c) => (
                      <SelectItem key={c.id} value={c.id}>
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="flex size-4 shrink-0 items-center justify-center rounded-full text-white"
                            style={{ backgroundColor: c.color }}
                          >
                            <FinanceIcon
                              name={c.icon}
                              className="size-2.5"
                              aria-hidden="true"
                            />
                          </span>
                          <span className="truncate">
                            {c.name}
                            {c.is_archived ? t.archivedSuffix : ""}
                          </span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResetFilters}
                    className="rounded-full text-xs font-semibold text-primary hover:bg-primary/10 sm:col-span-2 xl:col-span-1 justify-center cursor-pointer"
                  >
                    <RotateCcw
                      className="size-3.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    <span>{t.resetFilter}</span>
                  </Button>
                )}
              </div>
            </div>
          </section>

          {/* Ringkasan Kompak Mobile (< sm): 1 Kartu Strip Tunggal */}
          <section
            aria-label={t.mobileSummaryAria}
            className="sm:hidden rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low px-4 py-3 flex flex-col gap-2.5"
          >
            <div className="grid grid-cols-2 divide-x divide-outline-variant/70">
              <div className="pr-3 min-w-0 flex flex-col gap-0.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <ArrowDownLeft
                    className="size-3.5 text-income shrink-0"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{t.inShort}</span>
                </span>
                <p
                  className="font-mono text-sm font-semibold tabular-nums text-income truncate"
                  title={
                    isHidden
                      ? undefined
                      : summary.totalIncome > 0
                        ? formatRupiah(summary.totalIncome, { showSign: true })
                        : "Rp 0"
                  }
                >
                  {summary.totalIncome > 0
                    ? formatRupiah(summary.totalIncome, { showSign: true })
                    : "Rp 0"}
                </p>
              </div>

              <div className="pl-3 min-w-0 flex flex-col gap-0.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                  <ArrowUpRight
                    className="size-3.5 text-danger shrink-0"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{t.outShort}</span>
                </span>
                <p
                  className="font-mono text-sm font-semibold tabular-nums text-danger truncate"
                  title={
                    isHidden
                      ? undefined
                      : summary.totalExpense > 0
                        ? formatRupiah(-summary.totalExpense)
                        : "Rp 0"
                  }
                >
                  {summary.totalExpense > 0
                    ? formatRupiah(-summary.totalExpense)
                    : "Rp 0"}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-outline-variant/70 flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground font-medium truncate">
                {interpolate(t.netSummaryMobile, { count: summary.count })}
              </span>
              <span
                className={cn(
                  "font-mono font-semibold tabular-nums shrink-0",
                  summary.netCashflow > 0
                    ? "text-income"
                    : summary.netCashflow < 0
                      ? "text-danger"
                      : "text-foreground"
                )}
              >
                {formatRupiah(summary.netCashflow, {
                  showSign: summary.netCashflow > 0,
                })}
              </span>
            </div>
          </section>

          {/* Ringkasan Singkat Hasil Filter Tablet & Desktop (>= sm) */}
          <section
            aria-label={t.desktopSummaryAria}
            className="motion-stagger hidden sm:grid sm:grid-cols-3 gap-3.5"
          >
            {/* Total Pemasukan */}
            <div className="card-lift rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-4 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {t.totalIncome}
                </span>
                <span className="inline-flex size-7 items-center justify-center rounded-full bg-income-container text-on-income-container">
                  <ArrowDownLeft
                    className="size-3.5"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </span>
              </div>
              <p className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-income">
                <AnimatedRupiah
                  value={summary.totalIncome}
                  format={(v) =>
                    v > 0 ? formatRupiah(v, { showSign: true }) : "Rp 0"
                  }
                  hidden={isHidden}
                />
              </p>
              <p className="text-[11px] text-muted-foreground">
                {interpolate(t.nonTransferCaption, { period: periodCaption })}
              </p>
            </div>

            {/* Total Pengeluaran */}
            <div className="card-lift rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-4 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {t.totalExpense}
                </span>
                <span className="inline-flex size-7 items-center justify-center rounded-full bg-danger-container text-on-danger-container">
                  <ArrowUpRight
                    className="size-3.5"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </span>
              </div>
              <p className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-danger">
                <AnimatedRupiah
                  value={summary.totalExpense}
                  format={(v) => (v > 0 ? formatRupiah(-v) : "Rp 0")}
                  hidden={isHidden}
                />
              </p>
              <p className="text-[11px] text-muted-foreground">
                {interpolate(t.nonTransferCaption, { period: periodCaption })}
              </p>
            </div>

            {/* Arus Kas Bersih */}
            <div className="card-lift rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-4 flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {t.netCashflow}
                </span>
                <span
                  className={cn(
                    "inline-flex size-7 items-center justify-center rounded-full",
                    summary.netCashflow >= 0
                      ? "bg-secondary-container text-on-secondary-container"
                      : "bg-warning-container text-on-warning-container"
                  )}
                >
                  {summary.netCashflow >= 0 ? (
                    <TrendingUp
                      className="size-3.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  ) : (
                    <TrendingDown
                      className="size-3.5"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                  )}
                </span>
              </div>
              <p
                className={cn(
                  "font-mono text-lg sm:text-xl font-semibold tabular-nums",
                  summary.netCashflow > 0
                    ? "text-income"
                    : summary.netCashflow < 0
                      ? "text-danger"
                      : "text-foreground"
                )}
              >
                <AnimatedRupiah
                  value={summary.netCashflow}
                  format={(v) => formatRupiah(v, { showSign: v > 0 })}
                  hidden={isHidden}
                />
              </p>
              <p className="text-[11px] text-muted-foreground truncate">
                {interpolate(t.shownCount, { count: summary.count })}
                {summary.transferCount > 0
                  ? interpolate(t.excludedTransfers, {
                      count: summary.transferCount,
                    })
                  : ""}
              </p>
            </div>
          </section>

          {/* Daftar Transaksi Terkelompok per Tanggal */}
          {transactions.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-8 sm:p-10 text-center flex flex-col items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-full bg-surface-container text-primary">
                <ReceiptText
                  className="size-6"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <div className="flex flex-col gap-1 max-w-md">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  {t.emptyTitle}
                </h2>
                <p className="text-sm text-muted-foreground">{t.emptyDesc}</p>
              </div>
              <Button
                type="button"
                onClick={() => openTransactionModal({ defaultType: "expense" })}
                className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 mt-1"
              >
                <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                {t.recordFirstCta}
              </Button>
            </div>
          ) : dateGroups.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-8 sm:p-10 text-center flex flex-col items-center gap-3">
              <span className="flex size-12 items-center justify-center rounded-full bg-surface-container text-muted-foreground">
                <ReceiptText
                  className="size-6"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <div className="flex flex-col gap-1 max-w-md">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  {t.noMatchTitle}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {t.noMatchDescPrefix}{" "}
                  <strong className="text-foreground">{periodCaption}</strong>{" "}
                  {t.noMatchDescSuffix}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2 mt-1">
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetFilters}
                    className="rounded-full"
                  >
                    <RotateCcw
                      className="size-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                    {t.resetFilter}
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={() =>
                    openTransactionModal({
                      defaultWalletId:
                        walletFilter !== "all" ? walletFilter : undefined,
                      defaultType:
                        typeFilter !== "all" ? typeFilter : "expense",
                    })
                  }
                  className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                >
                  <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                  {messages.shell.recordTransaction}
                </Button>
              </div>
            </div>
          ) : (
            <section
              aria-label={t.listByDateAria}
              className="motion-stagger flex flex-col gap-5"
            >
              {dateGroups.map((group) => {
                const hasCashflowInGroup =
                  group.dailyIncome > 0 || group.dailyExpense > 0;

                return (
                  <div key={group.date} className="flex flex-col gap-2">
                    {/* Header Grup Tanggal */}
                    <div className="flex items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <h2 className="text-xs sm:text-sm font-semibold text-foreground">
                          {group.label}
                        </h2>
                        <span className="rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-mono tabular-nums text-muted-foreground">
                          {group.items.length}
                        </span>
                      </div>

                      {hasCashflowInGroup && (
                        <span
                          className={cn(
                            "font-mono text-xs font-semibold tabular-nums",
                            group.dailyNet > 0
                              ? "text-income"
                              : group.dailyNet < 0
                                ? "text-danger"
                                : "text-muted-foreground"
                          )}
                        >
                          {formatRupiah(group.dailyNet, {
                            showSign: group.dailyNet > 0,
                          })}
                        </span>
                      )}
                    </div>

                    {/* Kartu Daftar Transaksi Harian */}
                    <div className="rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low divide-y divide-outline-variant/70 overflow-hidden">
                      {group.items.map((tx) => {
                        const isTransfer = tx.type === "transfer";
                        const isIncome = tx.type === "income";
                        const category = tx.category_id
                          ? categoryMap.get(tx.category_id)
                          : undefined;
                        const sourceWallet = walletMap.get(tx.wallet_id);
                        const targetWallet = tx.to_wallet_id
                          ? walletMap.get(tx.to_wallet_id)
                          : undefined;

                        const title = isTransfer
                          ? t.transferTitle
                          : category?.name ?? messages.common.uncategorized;

                        const formattedAmount = isTransfer
                          ? formatRupiah(tx.amount)
                          : isIncome
                            ? formatRupiah(tx.amount, { showSign: true })
                            : formatRupiah(-tx.amount);

                        return (
                          <article
                            key={tx.id}
                            className="px-3.5 py-2.5 sm:px-5 sm:py-3.5 flex items-center justify-between gap-3 hover:bg-surface-container-low/60 dark:hover:bg-surface-container/60 transition-colors"
                          >
                            {/* Area Klik: Buka Modal Detail Transaksi */}
                            <button
                              type="button"
                              onClick={() => setDetailTx(tx)}
                              aria-label={interpolate(t.viewDetailAria, {
                                title,
                              })}
                              className="flex items-center justify-between gap-3 min-w-0 flex-1 min-h-12 text-left rounded-xl -my-1 -ml-1.5 px-1.5 py-1.5 active:bg-surface-container/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                            >
                              {/* Kiri: Ikon + Detail Transaksi */}
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                {isTransfer ? (
                                  <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-tertiary-container text-on-tertiary-container">
                                    <ArrowLeftRight
                                      className="size-4"
                                      strokeWidth={1.75}
                                      aria-hidden="true"
                                    />
                                  </span>
                                ) : (
                                  <span
                                    className="flex size-10 shrink-0 items-center justify-center rounded-full text-white"
                                    style={{
                                      backgroundColor:
                                        category?.color ?? "#6E655F",
                                    }}
                                  >
                                    <FinanceIcon
                                      name={category?.icon ?? "tag"}
                                      className="size-4"
                                      aria-hidden="true"
                                    />
                                  </span>
                                )}

                                <div className="min-w-0 flex-1">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <h3 className="truncate text-sm sm:text-[15px] font-semibold text-foreground">
                                      {title}
                                    </h3>

                                    {tx.recurring_id && (
                                      <Badge
                                        variant="secondary"
                                        className="rounded-full px-2 py-0 text-[10px] font-medium gap-1"
                                      >
                                        <Repeat
                                          className="size-2.5"
                                          aria-hidden="true"
                                        />
                                        {t.recurringBadge}
                                      </Badge>
                                    )}
                                  </div>

                                  {/* Baris Meta: Dompet + Catatan */}
                                  <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
                                    {isTransfer ? (
                                      <span className="inline-flex items-center gap-1 font-medium text-tertiary">
                                        <span>
                                          {sourceWallet?.name ??
                                            t.sourceWalletFallback}
                                        </span>
                                        <ArrowRight
                                          className="size-3 shrink-0"
                                          strokeWidth={2}
                                          aria-hidden="true"
                                        />
                                        <span>
                                          {targetWallet?.name ??
                                            t.targetWalletFallback}
                                        </span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 font-medium text-foreground/80">
                                        <span
                                          className="size-2 rounded-full shrink-0"
                                          style={{
                                            backgroundColor:
                                              sourceWallet?.color ?? "#8B716C",
                                          }}
                                        />
                                        <span className="truncate">
                                          {sourceWallet?.name ??
                                            t.walletFallback}
                                        </span>
                                      </span>
                                    )}

                                    {tx.note && (
                                      <>
                                        <span aria-hidden="true">&bull;</span>
                                        <span
                                          className="truncate max-w-50 sm:max-w-85"
                                          title={tx.note}
                                        >
                                          {tx.note}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              {/* Nominal */}
                              <div className="text-right shrink-0">
                                <p
                                  className={cn(
                                    "font-mono text-sm sm:text-[15px] font-semibold tabular-nums whitespace-nowrap",
                                    isTransfer
                                      ? "text-tertiary"
                                      : isIncome
                                        ? "text-income"
                                        : "text-danger"
                                  )}
                                >
                                  {formattedAmount}
                                </p>
                              </div>
                            </button>

                            {/* Kanan: Aksi Edit/Hapus (Desktop >= sm; di mobile tersedia di modal detail) */}
                            <div className="hidden sm:flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  openTransactionModal({ transaction: tx })
                                }
                                aria-label={interpolate(t.editTxAria, { title })}
                                title={t.editTxTitle}
                                className="inline-flex size-9 items-center justify-center rounded-full border border-outline-variant/70 text-muted-foreground hover:bg-surface-container-high hover:text-foreground transition-colors cursor-pointer"
                              >
                                <Pencil
                                  className="size-4"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                              </button>

                              <button
                                type="button"
                                onClick={() => setConfirmTx(tx)}
                                aria-label={interpolate(t.deleteTxAria, {
                                  title,
                                })}
                                title={t.deleteTxTitle}
                                className="inline-flex size-9 items-center justify-center rounded-full border border-outline-variant/70 text-danger hover:bg-danger-container/60 transition-colors cursor-pointer"
                              >
                                <Trash2
                                  className="size-4"
                                  strokeWidth={1.75}
                                  aria-hidden="true"
                                />
                              </button>
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </section>
          )}
        </>
      )}

      {/* Bottom Sheet Filter Mobile (< sm) */}
      <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
        <SheetContent
          id="mobile-tx-filter-sheet"
          side="bottom"
          showCloseButton={true}
          className="rounded-t-2xl border-t border-outline-variant bg-card dark:bg-surface-container-high px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] max-h-[85dvh] overflow-y-auto gap-4"
        >
          <div className="mx-auto h-1 w-10 rounded-full bg-outline-variant/80" />
          <SheetHeader className="p-0 text-left pr-8">
            <SheetTitle className="font-display text-base font-semibold text-foreground">
              {t.sheetTitle}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              {t.sheetDesc}
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-4">
            {/* Periode */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-foreground">
                {t.periodLabel}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {currentMonthKey && (
                  <button
                    type="button"
                    aria-pressed={effectiveMonth === currentMonthKey}
                    onClick={() => setSelectedMonth(currentMonthKey)}
                    className={cn(
                      "rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                      effectiveMonth === currentMonthKey
                        ? "border-primary/40 bg-primary text-primary-foreground"
                        : "border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-muted-foreground hover:bg-surface-container-high hover:text-foreground"
                    )}
                  >
                    {interpolate(t.thisMonthWithLabel, {
                      month: formatMonthLabel(currentMonthKey, locale),
                    })}
                  </button>
                )}
                <button
                  type="button"
                  aria-pressed={effectiveMonth === "all"}
                  onClick={() => setSelectedMonth("all")}
                  className={cn(
                    "rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                    effectiveMonth === "all"
                      ? "border-primary/40 bg-primary text-primary-foreground"
                      : "border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-muted-foreground hover:bg-surface-container-high hover:text-foreground"
                  )}
                >
                  {messages.date.allMonths}
                </button>
              </div>
            </div>

            {/* Tipe Transaksi (flex-wrap sesuai Chip Collection Reflow) */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-foreground">
                {t.txTypeLabel}
              </span>
              <div
                role="group"
                aria-label={t.filterTypeMobileAria}
                className="flex flex-wrap items-center gap-2"
              >
                {typeFilterOptions.map((opt) => {
                  const isActive = typeFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => handleTypeFilterChange(opt.value)}
                      className={cn(
                        "rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                        isActive
                          ? "border-primary/40 bg-primary text-primary-foreground"
                          : "border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-muted-foreground hover:bg-surface-container-high hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dompet */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-foreground">
                {t.walletLabel}
              </span>
              <Select
                value={walletFilter}
                onValueChange={(val) => setWalletFilter(val ?? "all")}
              >
                <SelectTrigger
                  aria-label={t.filterWalletMobileAria}
                  className="w-full h-10 rounded-xl border-outline-variant bg-background px-3.5 text-sm font-medium"
                >
                  <SelectValue>
                    {selectedWalletObj ? (
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="size-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: selectedWalletObj.color }}
                        />
                        <span className="truncate">
                          {selectedWalletObj.name}
                        </span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-muted-foreground">
                        <WalletIcon
                          className="size-4 shrink-0"
                          strokeWidth={1.75}
                          aria-hidden="true"
                        />
                        <span>{t.allWallets}</span>
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false}>
                  <SelectItem value="all">{t.allWallets}</SelectItem>
                  {filterableWallets.map((w) => (
                    <SelectItem key={w.id} value={w.id}>
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="size-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: w.color }}
                        />
                        <span className="truncate">
                          {w.name}
                          {w.is_archived ? t.archivedSuffix : ""}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Kategori */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-foreground">
                {t.categoryLabel}
              </span>
              <Select
                value={categoryFilter}
                onValueChange={(val) => setCategoryFilter(val ?? "all")}
                disabled={typeFilter === "transfer"}
              >
                <SelectTrigger
                  aria-label={t.filterCategoryMobileAria}
                  className="w-full h-10 rounded-xl border-outline-variant bg-background px-3.5 text-sm font-medium"
                >
                  <SelectValue>
                    {selectedCategoryObj ? (
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="size-2.5 rounded-full shrink-0"
                          style={{
                            backgroundColor: selectedCategoryObj.color,
                          }}
                        />
                        <span className="truncate">
                          {selectedCategoryObj.name}
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        {typeFilter === "transfer"
                          ? t.noCategoryTransfer
                          : t.allCategories}
                      </span>
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false}>
                  <SelectItem value="all">{t.allCategories}</SelectItem>
                  {filterableCategories.map((c) => (
                    <SelectItem key={c.id} value={c.id}>
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="flex size-4 shrink-0 items-center justify-center rounded-full text-white"
                          style={{ backgroundColor: c.color }}
                        >
                          <FinanceIcon
                            name={c.icon}
                            className="size-2.5"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="truncate">
                          {c.name}
                          {c.is_archived ? t.archivedSuffix : ""}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Footer Aksi Filter */}
            <div className="flex items-center gap-2.5 pt-2 border-t border-outline-variant/80">
              {hasActiveFilters && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetFilters}
                  className="h-10 rounded-full border-outline-variant px-4 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw
                    className="size-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{messages.common.reset}</span>
                </Button>
              )}
              <Button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="flex-1 h-10 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-semibold cursor-pointer"
              >
                {interpolate(t.showCountCta, { count: summary.count })}
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Modal Detail Transaksi (dengan aksi Edit & Hapus) */}
      <TransactionDetailDialog
        transaction={detailTx}
        open={Boolean(detailTx)}
        onOpenChange={(open) => {
          if (!open) setDetailTx(null);
        }}
        walletMap={walletMap}
        categoryMap={categoryMap}
        recurringMap={recurringMap}
        onEdit={(tx) => {
          setDetailTx(null);
          openTransactionModal({ transaction: tx });
        }}
        onDelete={(tx) => {
          setDetailTx(null);
          setConfirmTx(tx);
        }}
      />

      {/* Dialog Konfirmasi Hapus Transaksi (showCloseButton={false}) */}
      <ConfirmActionDialog
        open={Boolean(confirmTx)}
        onOpenChange={(open) => {
          if (!open) setConfirmTx(null);
        }}
        title={t.deleteDialogTitle}
        description={confirmSummaryText}
        confirmLabel={t.deleteDialogConfirm}
        variant="destructive"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
