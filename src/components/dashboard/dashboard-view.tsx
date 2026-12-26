"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertOctagon,
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BellRing,
  Check,
  CheckCircle2,
  Loader2,
  PieChart,
  Plus,
  ReceiptText,
  RefreshCw,
  SkipForward,
  TrendingDown,
  TrendingUp,
  Wallet as WalletIcon,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "motion/react";

import { AnimatedRupiah } from "@/components/motion/animated-rupiah";
import {
  AnimatedProgressBar,
  SlidingPill,
  WARM_EASE,
} from "@/components/motion/motion-primitives";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { FinanceIcon } from "@/components/categories/category-icon";
import { CashflowTrendChart } from "@/components/dashboard/cashflow-trend-chart";
import { CategorySpendingChart } from "@/components/dashboard/category-spending-chart";
import { useTransactionModal } from "@/components/layout/transaction-modal-context";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { MonthSelector } from "@/components/shared/month-selector";
import { TransactionDetailDialog } from "@/components/transactions/transaction-detail-dialog";
import {
  useCurrentMonthKey,
  useTodayISO,
} from "@/components/shared/use-current-month";
import {
  computeBudgetProgress,
  computeCategorySpending,
  computeDashboardSummary,
  computeMonthlyCashflow,
  filterTransactions,
} from "@/lib/data/repository";
import { useFormatRupiah } from "@/components/shared/use-balance-visibility";
import {
  advanceRecurringDate,
  formatDateShort,
  formatMonthLabel,
  formatRelativeDateGroup,
  getDueDateMeta,
} from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type {
  BudgetHealthStatus,
  Category,
  RecurringSchedule,
  Transaction,
  Wallet,
} from "@/types/finance";

type MobileChartTab = "trend" | "category";

const BUDGET_STATUS_STYLE: Record<
  BudgetHealthStatus,
  {
    label: string;
    barClass: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }
> = {
  safe: {
    label: "Aman",
    barClass: "bg-income",
    badgeClass: "bg-income-container text-on-income-container",
    icon: CheckCircle2,
  },
  warning: {
    label: "Mendekati",
    barClass: "bg-warning",
    badgeClass: "bg-warning-container text-on-warning-container",
    icon: AlertTriangle,
  },
  exceeded: {
    label: "Melebihi",
    barClass: "bg-danger",
    badgeClass: "bg-danger-container text-on-danger-container",
    icon: AlertOctagon,
  },
};

export function DashboardSkeleton() {
  const { messages } = useLanguage();
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label={messages.dashboard.loadingAria}
    >
      {/* Header skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-col gap-2">
          <Skeleton className="h-8 w-40 rounded-lg" />
          <Skeleton className="h-4 w-72 rounded-md" />
        </div>
        <Skeleton className="h-10 w-52 rounded-full" />
      </div>

      {/* KPI skeleton */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((idx) => (
          <Skeleton key={idx} className="h-32 w-full rounded-2xl" />
        ))}
      </div>

      {/* Charts skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Skeleton className="lg:col-span-7 h-80 w-full rounded-2xl" />
        <Skeleton className="lg:col-span-5 h-80 w-full rounded-2xl" />
      </div>

      {/* Bottom row skeleton */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Skeleton className="lg:col-span-5 h-72 w-full rounded-2xl" />
        <Skeleton className="lg:col-span-7 h-72 w-full rounded-2xl" />
      </div>
    </div>
  );
}

export function DashboardView() {
  const {
    wallets,
    categories,
    transactions,
    budgets,
    recurringSchedules,
    isLoading,
    error,
    refresh,
    confirmRecurringSchedule,
    skipRecurringSchedule,
  } = useFinance();
  const { openTransactionModal } = useTransactionModal();
  const { formatAmount: formatRupiah, isHidden } = useFormatRupiah();
  const { locale, messages } = useLanguage();
  const d = messages.dashboard;
  const numLocale = locale === "en" ? "en-US" : "id-ID";

  const currentMonthKey = useCurrentMonthKey();
  const todayISO = useTodayISO();

  const [selectedMonthOverride, setSelectedMonthOverride] = React.useState<
    string | null
  >(null);
  const selectedMonth = selectedMonthOverride ?? currentMonthKey;

  const [mobileChartTab, setMobileChartTab] =
    React.useState<MobileChartTab>("trend");
  const [busyRecurringId, setBusyRecurringId] = React.useState<string | null>(
    null
  );
  const [busyAction, setBusyAction] = React.useState<"confirm" | "skip" | null>(
    null
  );
  const [detailTx, setDetailTx] = React.useState<Transaction | null>(null);

  const walletMap = React.useMemo(
    () => new Map<string, Wallet>(wallets.map((w) => [w.id, w])),
    [wallets]
  );

  const categoryMap = React.useMemo(
    () => new Map<string, Category>(categories.map((c) => [c.id, c])),
    [categories]
  );

  const recurringMap = React.useMemo(
    () =>
      new Map<string, RecurringSchedule>(
        recurringSchedules.map((r) => [r.id, r])
      ),
    [recurringSchedules]
  );

  const activeWalletCount = React.useMemo(
    () => wallets.filter((w) => !w.is_archived).length,
    [wallets]
  );

  const summary = React.useMemo(() => {
    if (!selectedMonth) {
      return {
        totalBalance: 0,
        monthlyIncome: 0,
        monthlyExpense: 0,
        netCashflow: 0,
        transactionCount: 0,
      };
    }
    return computeDashboardSummary(wallets, transactions, selectedMonth);
  }, [wallets, transactions, selectedMonth]);

  const { incomeCount, expenseCount } = React.useMemo(() => {
    if (!selectedMonth) return { incomeCount: 0, expenseCount: 0 };
    let inc = 0;
    let exp = 0;
    for (const tx of transactions) {
      if (!tx.date.startsWith(selectedMonth)) continue;
      if (tx.type === "income") inc += 1;
      else if (tx.type === "expense") exp += 1;
    }
    return { incomeCount: inc, expenseCount: exp };
  }, [transactions, selectedMonth]);

  const netCashflowMeta = React.useMemo(() => {
    const isSurplus = summary.netCashflow >= 0;
    if (summary.monthlyIncome === 0 && summary.monthlyExpense === 0) {
      return {
        isSurplus: true,
        subtitle: d.noCashflowSubtitle,
        compactTag: d.noCashflowTag,
      };
    }
    if (summary.monthlyIncome === 0 && summary.monthlyExpense > 0) {
      return {
        isSurplus: false,
        subtitle: d.noIncomeSubtitle,
        compactTag: d.deficitTag,
      };
    }

    const ratio = (Math.abs(summary.netCashflow) / summary.monthlyIncome) * 100;
    const formattedRatio = ratio.toLocaleString(numLocale, {
      maximumFractionDigits: 1,
    });

    if (isSurplus) {
      return {
        isSurplus: true,
        subtitle: interpolate(d.surplusSubtitle, { ratio: formattedRatio }),
        compactTag: interpolate(d.surplusTag, { ratio: formattedRatio }),
      };
    }
    return {
      isSurplus: false,
      subtitle: interpolate(d.deficitSubtitle, { ratio: formattedRatio }),
      compactTag: interpolate(d.deficitRatioTag, { ratio: formattedRatio }),
    };
  }, [summary, d, numLocale]);

  const dueSchedules = React.useMemo(() => {
    if (!todayISO) return [];
    return recurringSchedules
      .filter((item) => item.is_active && item.next_due_date <= todayISO)
      .sort((a, b) => a.next_due_date.localeCompare(b.next_due_date));
  }, [recurringSchedules, todayISO]);

  const cashflowTrend = React.useMemo(() => {
    if (!selectedMonth) return [];
    return computeMonthlyCashflow(transactions, selectedMonth, 6, locale);
  }, [transactions, selectedMonth, locale]);

  const categorySpending = React.useMemo(() => {
    if (!selectedMonth) return [];
    return computeCategorySpending(transactions, categories, selectedMonth);
  }, [transactions, categories, selectedMonth]);

  const budgetProgress = React.useMemo(() => {
    if (!selectedMonth) return [];
    return computeBudgetProgress(budgets, transactions, categories, selectedMonth);
  }, [budgets, transactions, categories, selectedMonth]);

  const recentTransactions = React.useMemo(() => {
    if (!selectedMonth) return [];
    return filterTransactions(transactions, { month: selectedMonth }).slice(
      0,
      5
    );
  }, [transactions, selectedMonth]);

  const handleConfirmSchedule = async (schedule: RecurringSchedule) => {
    setBusyRecurringId(schedule.id);
    setBusyAction("confirm");
    try {
      const result = await confirmRecurringSchedule(schedule.id);
      const nextFormatted = formatDateShort(
        result.schedule.next_due_date,
        locale
      );
      toast.success(interpolate(d.confirmSuccessTitle, { title: schedule.title }), {
        description: interpolate(d.confirmSuccessDesc, { date: nextFormatted }),
      });
    } catch (err) {
      toast.error(d.confirmErrorTitle, {
        description: err instanceof Error ? err.message : d.tryAgainLater,
      });
    } finally {
      setBusyRecurringId(null);
      setBusyAction(null);
    }
  };

  const handleSkipSchedule = async (schedule: RecurringSchedule) => {
    setBusyRecurringId(schedule.id);
    setBusyAction("skip");
    try {
      const nextDatePreview = advanceRecurringDate(
        schedule.next_due_date,
        schedule.frequency
      );
      await skipRecurringSchedule(schedule.id);
      toast.info(interpolate(d.skipSuccessTitle, { title: schedule.title }), {
        description: interpolate(d.skipSuccessDesc, {
          date: formatDateShort(nextDatePreview, locale),
        }),
      });
    } catch (err) {
      toast.error(d.skipErrorTitle, {
        description: err instanceof Error ? err.message : d.tryAgainLater,
      });
    } finally {
      setBusyRecurringId(null);
      setBusyAction(null);
    }
  };

  if (isLoading || !selectedMonth) {
    return <DashboardSkeleton />;
  }

  const visibleDueSchedules = dueSchedules.slice(0, 4);
  const remainingDueCount = dueSchedules.length - visibleDueSchedules.length;
  const topBudgets = budgetProgress.slice(0, 4);

  return (
    <div className="flex flex-col gap-6">
      {/* Error Banner */}
      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger-container/60 text-on-danger-container px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2.5 text-sm">
            <AlertTriangle className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span>{error}</span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void refresh()}
            className="rounded-full bg-background/80 cursor-pointer"
          >
            <RefreshCw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>{d.reload}</span>
          </Button>
        </div>
      )}

      {/* Page Header + Month Selector (Bersih tanpa duplikasi CTA + Catat Transaksi) */}
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            {d.title}
          </h1>
          <p className="text-sm text-muted-foreground">{d.subtitle}</p>
        </div>

        <MonthSelector
          value={selectedMonth}
          onChange={setSelectedMonthOverride}
          currentMonthKey={currentMonthKey}
        />
      </header>

      {/* Mobile KPI Layout (< sm): Hero Card Total Saldo + Grid 2 Kolom Pemasukan/Pengeluaran */}
      <section
        aria-label={d.mobileMetricsAria}
        className="flex flex-col gap-3 sm:hidden"
      >
        <article className="rounded-2xl bg-primary-container text-white p-5 flex flex-col gap-1.5 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-white/90">
              {interpolate(d.totalBalanceActiveWallets, {
                count: activeWalletCount,
              })}
            </span>
            <WalletIcon
              className="size-4 text-white/90 shrink-0"
              strokeWidth={1.75}
              aria-hidden="true"
            />
          </div>
          <p
            className="font-display text-3xl font-bold tracking-tight tabular-nums text-white truncate"
            title={isHidden ? undefined : formatRupiah(summary.totalBalance)}
          >
            <AnimatedRupiah
              value={summary.totalBalance}
              format={(v) => formatRupiah(v)}
              hidden={isHidden}
            />
          </p>
          <div className="pt-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/25 text-white px-3 py-1 text-xs font-medium">
              {netCashflowMeta.isSurplus ? (
                <TrendingUp className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              ) : (
                <TrendingDown className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
              )}
              <span className="font-mono tabular-nums">
                {interpolate(d.cashflowChip, {
                  amount: formatRupiah(summary.netCashflow, {
                    showSign: true,
                    compact: true,
                  }),
                })}
              </span>
            </span>
          </div>
        </article>

        <div className="motion-stagger grid grid-cols-2 gap-3 items-stretch">
          <article className="card-lift h-full rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                {d.income}
              </span>
              <ArrowDownLeft
                className="size-4 text-income shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <div>
              <p
                className="font-mono text-sm font-semibold tabular-nums text-income truncate"
                title={isHidden ? undefined : formatRupiah(summary.monthlyIncome, { showSign: true })}
              >
                <AnimatedRupiah
                  value={summary.monthlyIncome}
                  format={(v) =>
                    v > 0 ? formatRupiah(v, { showSign: true }) : formatRupiah(0)
                  }
                  hidden={isHidden}
                />
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {interpolate(d.txCount, { count: incomeCount })}
              </p>
            </div>
          </article>

          <article className="card-lift h-full rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                {d.expense}
              </span>
              <ArrowUpRight
                className="size-4 text-danger shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </div>
            <div>
              <p
                className="font-mono text-sm font-semibold tabular-nums text-danger truncate"
                title={
                  isHidden
                    ? undefined
                    : summary.monthlyExpense > 0
                      ? `-${formatRupiah(summary.monthlyExpense)}`
                      : formatRupiah(0)
                }
              >
                <AnimatedRupiah
                  value={summary.monthlyExpense}
                  format={(v) => (v > 0 ? `-${formatRupiah(v)}` : formatRupiah(0))}
                  hidden={isHidden}
                />
              </p>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                {interpolate(d.txCount, { count: expenseCount })}
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* Tablet & Desktop KPI Layout (>= sm): 4 KPI Cards Sejajar */}
      <section
        aria-label={d.metricsAria}
        className="motion-stagger hidden sm:grid sm:grid-cols-2 xl:grid-cols-4 gap-4 items-stretch"
      >
        {/* KPI 1: Total Saldo */}
        <article className="card-lift h-full rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-medium text-muted-foreground">
              {d.totalBalance}
            </h2>
            <span className="size-8 rounded-full bg-surface-container text-primary inline-flex items-center justify-center shrink-0">
              <WalletIcon className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </div>
          <div className="min-w-0">
            <p
              className="font-mono text-lg 2xl:text-xl font-semibold tabular-nums text-foreground truncate"
              title={isHidden ? undefined : formatRupiah(summary.totalBalance)}
            >
              <AnimatedRupiah
                value={summary.totalBalance}
                format={(v) => formatRupiah(v)}
                hidden={isHidden}
              />
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {interpolate(d.activeWalletsCount, { count: activeWalletCount })}
            </p>
          </div>
        </article>

        {/* KPI 2: Pemasukan */}
        <article className="card-lift h-full rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-medium text-muted-foreground">
              {d.monthlyIncome}
            </h2>
            <span className="size-8 rounded-full bg-income-container text-on-income-container inline-flex items-center justify-center shrink-0">
              <ArrowDownLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </div>
          <div className="min-w-0">
            <p
              className="font-mono text-lg 2xl:text-xl font-semibold tabular-nums text-income truncate"
              title={isHidden ? undefined : formatRupiah(summary.monthlyIncome, { showSign: true })}
            >
              <AnimatedRupiah
                value={summary.monthlyIncome}
                format={(v) =>
                  v > 0 ? formatRupiah(v, { showSign: true }) : formatRupiah(0)
                }
                hidden={isHidden}
              />
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {interpolate(d.incomeTxCount, { count: incomeCount })}
            </p>
          </div>
        </article>

        {/* KPI 3: Pengeluaran */}
        <article className="card-lift h-full rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-medium text-muted-foreground">
              {d.monthlyExpense}
            </h2>
            <span className="size-8 rounded-full bg-danger-container text-on-danger-container inline-flex items-center justify-center shrink-0">
              <ArrowUpRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
          </div>
          <div className="min-w-0">
            <p
              className="font-mono text-lg 2xl:text-xl font-semibold tabular-nums text-danger truncate"
              title={
                isHidden
                  ? undefined
                  : summary.monthlyExpense > 0
                    ? `-${formatRupiah(summary.monthlyExpense)}`
                    : formatRupiah(0)
              }
            >
              <AnimatedRupiah
                value={summary.monthlyExpense}
                format={(v) => (v > 0 ? `-${formatRupiah(v)}` : formatRupiah(0))}
                hidden={isHidden}
              />
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {interpolate(d.expenseTxCount, { count: expenseCount })}
            </p>
          </div>
        </article>

        {/* KPI 4: Arus Kas Bersih */}
        <article className="card-lift h-full rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-medium text-muted-foreground">
              {d.netCashflow}
            </h2>
            <span
              className={cn(
                "size-8 rounded-full inline-flex items-center justify-center shrink-0",
                netCashflowMeta.isSurplus
                  ? "bg-secondary-container text-on-secondary-container"
                  : "bg-danger-container text-on-danger-container"
              )}
            >
              {netCashflowMeta.isSurplus ? (
                <TrendingUp className="size-4" strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <TrendingDown className="size-4" strokeWidth={1.75} aria-hidden="true" />
              )}
            </span>
          </div>
          <div className="min-w-0">
            <p
              className={cn(
                "font-mono text-lg 2xl:text-xl font-semibold tabular-nums truncate",
                summary.netCashflow === 0
                  ? "text-foreground"
                  : netCashflowMeta.isSurplus
                    ? "text-secondary dark:text-income"
                    : "text-danger"
              )}
              title={isHidden ? undefined : formatRupiah(summary.netCashflow, { showSign: true })}
            >
              <AnimatedRupiah
                value={summary.netCashflow}
                format={(v) => formatRupiah(v, { showSign: true })}
                hidden={isHidden}
              />
            </p>
            <p className="text-xs text-muted-foreground mt-1 truncate">
              {netCashflowMeta.subtitle}
            </p>
          </div>
        </article>
      </section>

      {/* Banner/Widget Pengingat Jadwal Rutin Jatuh Tempo */}
      <AnimatePresence initial={false}>
      {dueSchedules.length > 0 && todayISO && (
        <motion.section
          key="dashboard-due-reminders"
          layout
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ duration: 0.25, ease: WARM_EASE }}
          aria-label={d.dueSectionAria}
          className="rounded-2xl border border-outline-variant bg-surface-container-low dark:bg-surface-container-low p-4 sm:p-5 flex flex-col gap-4"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <span className="size-9 rounded-full bg-warning-container text-on-warning-container inline-flex items-center justify-center shrink-0 mt-0.5">
                <BellRing className="size-4" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-semibold text-foreground">
                  {interpolate(d.dueHeading, { count: dueSchedules.length })}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  {d.dueSubtitle}
                </p>
              </div>
            </div>

            <Link
              href="/recurring"
              className="inline-flex items-center rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-primary hover:bg-surface-container-high transition-colors shrink-0"
            >
              {d.manageSchedules}
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <AnimatePresence mode="popLayout" initial={false}>
            {visibleDueSchedules.map((schedule, idx) => {
              const wallet = walletMap.get(schedule.wallet_id);
              const dueMeta = getDueDateMeta(
                schedule.next_due_date,
                todayISO,
                locale
              );
              const isBusy = busyRecurringId === schedule.id;
              const isIncome = schedule.type === "income";

              return (
                <motion.article
                  key={schedule.id}
                  layout
                  initial={{ opacity: 0, scale: 0.97 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95, y: -6 }}
                  transition={{ duration: 0.22, ease: WARM_EASE }}
                  className={cn(
                    "rounded-xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3",
                    idx >= 2 && "hidden md:flex"
                  )}
                >
                  <div className="min-w-0 flex flex-col gap-0.5">
                    <h3 className="text-sm font-semibold text-foreground truncate">
                      {schedule.title}
                    </h3>
                    <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
                      <span
                        className={cn(
                          "font-medium",
                          dueMeta.isOverdue
                            ? "text-danger"
                            : "text-warning dark:text-warning"
                        )}
                      >
                        {dueMeta.label}
                      </span>
                      <span aria-hidden="true">•</span>
                      <span className="truncate">
                        {wallet?.name ?? d.fallbackWallet}
                      </span>
                      <span aria-hidden="true">•</span>
                      <span
                        className={cn(
                          "font-mono font-semibold tabular-nums",
                          isIncome ? "text-income" : "text-danger"
                        )}
                      >
                        {formatRupiah(schedule.amount)}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      disabled={busyRecurringId !== null}
                      onClick={() => void handleConfirmSchedule(schedule)}
                      className="flex-1 sm:flex-initial min-h-9 rounded-full bg-primary text-primary-foreground hover:opacity-90 cursor-pointer text-xs"
                    >
                      {isBusy && busyAction === "confirm" ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Check className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
                      )}
                      <span>{d.confirmAndRecord}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={busyRecurringId !== null}
                      onClick={() => void handleSkipSchedule(schedule)}
                      className="min-h-9 rounded-full bg-surface-container text-foreground hover:bg-surface-container-high cursor-pointer text-xs"
                    >
                      {isBusy && busyAction === "skip" ? (
                        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <SkipForward className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      )}
                      <span>{d.skip}</span>
                    </Button>
                  </div>
                </motion.article>
              );
            })}
            </AnimatePresence>
          </div>

          {dueSchedules.length > 2 && (
            <Link
              href="/recurring"
              className="md:hidden inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold text-primary hover:bg-surface-container-high transition-colors shrink-0 self-start focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {interpolate(d.seeAllDue, { count: dueSchedules.length })}
            </Link>
          )}

          {remainingDueCount > 0 && (
            <p className="hidden md:block text-xs text-muted-foreground">
              {d.moreDuePrefix}{" "}
              <Link
                href="/recurring"
                className="font-semibold text-primary hover:underline"
              >
                {interpolate(d.moreDueLink, { count: remainingDueCount })}
              </Link>{" "}
              {d.moreDueSuffix}
            </p>
          )}
        </motion.section>
      )}
      </AnimatePresence>

      {/* Charts Section: Tab Switcher di Mobile/Tablet (< lg), Grid 7/5 di Desktop (>= lg) */}
      <section aria-label={d.chartsSectionAria} className="flex flex-col gap-3">
        {/* Mobile & Tablet Tab Switcher */}
        <div
          role="tablist"
          aria-label={d.mobileChartTabsAria}
          className="inline-flex lg:hidden self-start rounded-full border border-outline-variant bg-surface-container-low p-1 gap-1"
        >
          {(
            [
              { id: "trend", label: d.tabTrend },
              { id: "category", label: d.tabCategory },
            ] as const
          ).map((tab) => {
            const active = mobileChartTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMobileChartTab(tab.id)}
                className={cn(
                  "relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                  active
                    ? "text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {active && (
                  <SlidingPill
                    layoutId="dashboard-mobile-chart-tab"
                    className="bg-primary"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Mobile/Tablet Active Chart */}
        <div className="lg:hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={mobileChartTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: WARM_EASE }}
            >
              {mobileChartTab === "trend" ? (
                <CashflowTrendChart
                  data={cashflowTrend}
                  selectedMonth={selectedMonth}
                />
              ) : (
                <CategorySpendingChart
                  items={categorySpending}
                  selectedMonth={selectedMonth}
                  onAddExpense={() => openTransactionModal({ defaultType: "expense" })}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Desktop Side-by-Side Grid (7 / 5) */}
        <div className="hidden lg:grid lg:grid-cols-12 gap-4 items-stretch">
          <CashflowTrendChart
            data={cashflowTrend}
            selectedMonth={selectedMonth}
            className="lg:col-span-7"
          />
          <CategorySpendingChart
            items={categorySpending}
            selectedMonth={selectedMonth}
            onAddExpense={() => openTransactionModal({ defaultType: "expense" })}
            className="lg:col-span-5"
          />
        </div>
      </section>

      {/* Bottom Row: Ringkasan Anggaran (5) + 5 Transaksi Terbaru (7) */}
      <section
        aria-label={d.bottomSectionAria}
        className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
      >
        {/* Ringkasan Anggaran Bulan Ini */}
        <article className="order-2 lg:order-1 lg:col-span-5 rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 sm:p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-sans text-base sm:text-lg font-semibold text-foreground">
                {d.budgetSummaryTitle}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {interpolate(d.budgetProgressSubtitle, {
                  month: formatMonthLabel(selectedMonth, locale),
                })}
              </p>
            </div>
            <Link
              href="/budgets"
              className="inline-flex items-center rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-primary hover:bg-surface-container-high transition-colors shrink-0"
            >
              {d.manage}
            </Link>
          </header>

          {topBudgets.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 gap-3 rounded-xl bg-surface-container-low/60 dark:bg-surface-container/40 border border-dashed border-outline-variant">
              <span className="size-10 rounded-full bg-surface-container text-muted-foreground inline-flex items-center justify-center">
                <PieChart className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-semibold text-foreground">
                  {d.emptyBudgetTitle}
                </p>
                <p className="text-xs text-muted-foreground max-w-xs">
                  {d.emptyBudgetDesc}
                </p>
              </div>
              <Link
                href="/budgets"
                className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-lowest dark:bg-surface-container px-4 py-2 text-xs font-semibold text-foreground hover:bg-surface-container-high transition-colors"
              >
                <span>{d.setBudgetCta}</span>
              </Link>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {topBudgets.map((item) => {
                const style = BUDGET_STATUS_STYLE[item.status];
                const StatusIcon = style.icon;
                const statusLabel =
                  item.status === "safe"
                    ? d.budgetSafe
                    : item.status === "warning"
                      ? d.budgetWarning
                      : d.budgetExceeded;
                const clampedWidth = Math.min(Math.max(item.percentage, 0), 100);
                const isExceeded = item.remaining < 0;

                return (
                  <div key={item.budget.id} className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-foreground truncate">
                        {item.category?.name ?? d.fallbackCategory}
                      </span>
                      <span
                        role="status"
                        className={cn(
                          "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold shrink-0",
                          style.badgeClass
                        )}
                      >
                        <StatusIcon className="size-3" strokeWidth={2} aria-hidden="true" />
                        <span>
                          {statusLabel} ({item.percentage}%)
                        </span>
                      </span>
                    </div>

                    <AnimatedProgressBar
                      value={clampedWidth}
                      label={interpolate(d.budgetProgressAria, {
                        category: item.category?.name ?? d.fallbackCategory,
                      })}
                      className="h-2 bg-surface-container"
                      barClassName={style.barClass}
                    />

                    <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                      <span className="font-mono tabular-nums truncate">
                        {formatRupiah(item.spent)} / {formatRupiah(item.budget.amount)}
                      </span>
                      <span
                        className={cn(
                          "font-medium shrink-0",
                          isExceeded && "text-danger"
                        )}
                      >
                        {isExceeded
                          ? interpolate(d.budgetOver, {
                              amount: formatRupiah(Math.abs(item.remaining), {
                                compact: true,
                              }),
                            })
                          : interpolate(d.budgetRemaining, {
                              amount: formatRupiah(item.remaining, {
                                compact: true,
                              }),
                            })}
                      </span>
                    </div>
                  </div>
                );
              })}

              {budgetProgress.length > topBudgets.length && (
                <Link
                  href="/budgets"
                  className="text-xs font-semibold text-primary hover:underline self-start pt-1"
                >
                  {interpolate(d.seeAllBudgets, {
                    count: budgetProgress.length,
                  })}
                </Link>
              )}
            </div>
          )}
        </article>

        {/* 5 Transaksi Terbaru */}
        <article className="order-1 lg:order-2 lg:col-span-7 rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 sm:p-6 flex flex-col gap-4">
          <header className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-sans text-base sm:text-lg font-semibold text-foreground">
                {d.recentTxTitle}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {interpolate(d.recentTxSubtitle, {
                  month: formatMonthLabel(selectedMonth, locale),
                })}
              </p>
            </div>
            <Link
              href="/transactions"
              className="inline-flex items-center rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold text-primary hover:bg-surface-container-high transition-colors shrink-0"
            >
              {d.seeAll}
            </Link>
          </header>

          {recentTransactions.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 px-4 gap-3 rounded-xl bg-surface-container-low/60 dark:bg-surface-container/40 border border-dashed border-outline-variant">
              <span className="size-10 rounded-full bg-surface-container text-muted-foreground inline-flex items-center justify-center">
                <ReceiptText className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-0.5">
                <p className="text-sm font-semibold text-foreground">
                  {d.emptyTxTitle}
                </p>
                <p className="text-xs text-muted-foreground max-w-xs">
                  {d.emptyTxDesc}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => openTransactionModal()}
                className="rounded-full bg-primary text-primary-foreground hover:opacity-90 cursor-pointer"
              >
                <Plus className="size-3.5" strokeWidth={2.25} aria-hidden="true" />
                <span>{messages.shell.recordTransaction}</span>
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-outline-variant/70">
              {recentTransactions.map((tx: Transaction) => {
                const wallet = walletMap.get(tx.wallet_id);
                const toWallet = tx.to_wallet_id
                  ? walletMap.get(tx.to_wallet_id)
                  : null;
                const category = tx.category_id
                  ? categoryMap.get(tx.category_id)
                  : null;

                const isTransfer = tx.type === "transfer";
                const isIncome = tx.type === "income";

                const title =
                  tx.note?.trim() ||
                  (isTransfer
                    ? interpolate(d.transferTo, {
                        wallet: toWallet?.name ?? d.fallbackWallet,
                      })
                    : category?.name ?? d.fallbackTx);

                const walletText = isTransfer
                  ? `${wallet?.name ?? d.fallbackWallet} → ${toWallet?.name ?? d.fallbackWallet}`
                  : wallet?.name ?? d.fallbackWallet;

                const categoryLabel = isTransfer
                  ? messages.enums.transactionType.transfer
                  : category?.name ?? messages.common.uncategorized;

                const amountText = isTransfer
                  ? formatRupiah(tx.amount)
                  : isIncome
                    ? formatRupiah(tx.amount, { showSign: true })
                    : `-${formatRupiah(tx.amount)}`;

                return (
                  <li key={tx.id} className="first:pt-0 last:pb-0 py-1">
                    <button
                      type="button"
                      onClick={() => setDetailTx(tx)}
                      className="w-full rounded-xl px-2.5 -mx-2.5 py-2.5 flex items-center justify-between gap-3 text-left transition-colors hover:bg-surface-container-low dark:hover:bg-surface-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {isTransfer ? (
                          <span className="size-10 rounded-full bg-surface-container text-transfer inline-flex items-center justify-center shrink-0">
                            <ArrowLeftRight
                              className="size-4"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </span>
                        ) : isIncome ? (
                          <span className="size-10 rounded-full bg-income-container text-on-income-container inline-flex items-center justify-center shrink-0">
                            <FinanceIcon
                              name={category?.icon ?? "briefcase"}
                              className="size-4"
                              aria-hidden="true"
                            />
                          </span>
                        ) : (
                          <span
                            className="size-10 rounded-full inline-flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: category?.color
                                ? `${category.color}1F`
                                : "var(--surface-container)",
                              color: category?.color ?? "var(--primary)",
                            }}
                          >
                            <FinanceIcon
                              name={category?.icon ?? "tag"}
                              className="size-4"
                              aria-hidden="true"
                            />
                          </span>
                        )}

                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {title}
                          </p>
                          <p className="text-xs text-muted-foreground truncate">
                            {formatRelativeDateGroup(tx.date, locale)} • {walletText} •{" "}
                            {categoryLabel}
                          </p>
                        </div>
                      </div>

                      <span
                        className={cn(
                          "font-mono text-sm font-semibold tabular-nums shrink-0",
                          isTransfer
                            ? "text-transfer"
                            : isIncome
                              ? "text-income"
                              : "text-danger"
                        )}
                      >
                        {amountText}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </article>
      </section>

      {/* Modal Detail Transaksi (Baca-saja) */}
      <TransactionDetailDialog
        transaction={detailTx}
        open={Boolean(detailTx)}
        onOpenChange={(open) => {
          if (!open) setDetailTx(null);
        }}
        walletMap={walletMap}
        categoryMap={categoryMap}
        recurringMap={recurringMap}
      />
    </div>
  );
}
