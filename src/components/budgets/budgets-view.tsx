"use client";

import * as React from "react";
import {
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Copy,
  Loader2,
  Pencil,
  PieChart,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "motion/react";

import { AnimatedRupiah } from "@/components/motion/animated-rupiah";
import {
  AnimatedProgressBar,
  WARM_EASE,
} from "@/components/motion/motion-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { BudgetFormDialog } from "@/components/budgets/budget-form-dialog";
import { FinanceIcon } from "@/components/categories/category-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { ConfirmActionDialog } from "@/components/shared/confirm-action-dialog";
import { MonthSelector } from "@/components/shared/month-selector";
import { useCurrentMonthKey } from "@/components/shared/use-current-month";
import { useFormatRupiah } from "@/components/shared/use-balance-visibility";
import {
  computeBudgetProgress,
  getBudgetHealthStatus,
} from "@/lib/data/repository";
import {
  formatMonthLabel,
  formatRupiah as formatRupiahRaw,
  getPreviousMonthKey,
} from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type {
  Budget,
  BudgetHealthStatus,
  BudgetProgressItem,
  Category,
} from "@/types/finance";

const HEALTH_STYLE: Record<
  BudgetHealthStatus,
  {
    label: string;
    barClass: string;
    badgeClass: string;
    borderHoverClass: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }
> = {
  safe: {
    label: "Aman",
    barClass: "bg-income",
    badgeClass: "bg-income-container text-on-income-container",
    borderHoverClass: "hover:border-income/40",
    icon: CheckCircle2,
  },
  warning: {
    label: "Mendekati Batas",
    barClass: "bg-warning",
    badgeClass: "bg-warning-container text-on-warning-container",
    borderHoverClass: "hover:border-warning/40",
    icon: AlertTriangle,
  },
  exceeded: {
    label: "Melebihi Anggaran",
    barClass: "bg-danger",
    badgeClass: "bg-danger-container text-on-danger-container",
    borderHoverClass: "hover:border-danger/40",
    icon: AlertOctagon,
  },
};

export function BudgetsSkeleton() {
  const { messages } = useLanguage();
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label={messages.budgets.loadingAria}
    >
      <Skeleton className="h-36 w-full rounded-2xl" />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {[1, 2, 3].map((idx) => (
          <Skeleton key={idx} className="h-48 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

interface UnbudgetedCategoryItem {
  category: Category;
  spent: number;
  transactionCount: number;
}

export function BudgetsView() {
  const {
    budgets,
    transactions,
    categories,
    isLoading,
    error,
    deleteBudget,
    copyBudgetsFromMonth,
  } = useFinance();

  const currentMonthKey = useCurrentMonthKey();
  const { formatAmount: formatRupiah, isHidden } = useFormatRupiah();
  const { locale, messages } = useLanguage();
  const b = messages.budgets;
  const [selectedMonth, setSelectedMonth] = React.useState<string | null>(null);

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingBudget, setEditingBudget] = React.useState<Budget | null>(null);
  const [defaultCategoryId, setDefaultCategoryId] = React.useState<
    string | undefined
  >(undefined);

  const [confirmItem, setConfirmItem] =
    React.useState<BudgetProgressItem | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);
  const [isCopying, setIsCopying] = React.useState(false);

  const effectiveMonth = selectedMonth ?? currentMonthKey ?? "2026-12";
  const previousMonthKey = React.useMemo(
    () => getPreviousMonthKey(effectiveMonth),
    [effectiveMonth]
  );

  const monthLabel = React.useMemo(
    () => formatMonthLabel(effectiveMonth, locale),
    [effectiveMonth, locale]
  );
  const previousMonthLabel = React.useMemo(
    () => formatMonthLabel(previousMonthKey, locale),
    [previousMonthKey, locale]
  );

  const budgetProgressItems = React.useMemo(
    () =>
      computeBudgetProgress(budgets, transactions, categories, effectiveMonth),
    [budgets, transactions, categories, effectiveMonth]
  );

  // Hitung berapa anggaran bulan lalu yang belum ada di bulan terpilih
  const copyableCount = React.useMemo(() => {
    const existingIds = new Set(
      budgetProgressItems.map((item) => item.budget.category_id)
    );
    return budgets.filter(
      (b) => b.month === previousMonthKey && !existingIds.has(b.category_id)
    ).length;
  }, [budgets, previousMonthKey, budgetProgressItems]);

  const previousMonthTotalCount = React.useMemo(
    () => budgets.filter((b) => b.month === previousMonthKey).length,
    [budgets, previousMonthKey]
  );

  // Ringkasan total anggaran vs total realisasi
  const summary = React.useMemo(() => {
    let totalBudget = 0;
    let totalSpent = 0;
    let safeCount = 0;
    let warningCount = 0;
    let exceededCount = 0;

    for (const item of budgetProgressItems) {
      totalBudget += item.budget.amount;
      totalSpent += item.spent;
      if (item.status === "safe") safeCount += 1;
      else if (item.status === "warning") warningCount += 1;
      else exceededCount += 1;
    }

    const remaining = totalBudget - totalSpent;
    const percentage =
      totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0;

    return {
      totalBudget,
      totalSpent,
      remaining,
      percentage,
      status: getBudgetHealthStatus(percentage),
      safeCount,
      warningCount,
      exceededCount,
    };
  }, [budgetProgressItems]);

  // Kategori pengeluaran aktif yang memiliki transaksi bulan ini tetapi belum dianggarkan
  const unbudgetedExpenses = React.useMemo<UnbudgetedCategoryItem[]>(() => {
    const budgetedIds = new Set(
      budgetProgressItems.map((item) => item.budget.category_id)
    );
    const categoryMap = new Map(categories.map((c) => [c.id, c]));
    const statsMap = new Map<string, { spent: number; count: number }>();

    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      if (!tx.date.startsWith(effectiveMonth)) continue;
      if (!tx.category_id || budgetedIds.has(tx.category_id)) continue;

      const cat = categoryMap.get(tx.category_id);
      if (!cat || cat.is_archived || cat.type !== "expense") continue;

      const prev = statsMap.get(tx.category_id) ?? { spent: 0, count: 0 };
      statsMap.set(tx.category_id, {
        spent: prev.spent + tx.amount,
        count: prev.count + 1,
      });
    }

    const items: UnbudgetedCategoryItem[] = [];
    for (const [categoryId, stats] of statsMap.entries()) {
      const category = categoryMap.get(categoryId);
      if (!category) continue;
      items.push({
        category,
        spent: stats.spent,
        transactionCount: stats.count,
      });
    }

    return items.sort((a, b) => b.spent - a.spent);
  }, [budgetProgressItems, categories, transactions, effectiveMonth]);

  const handleOpenCreate = (categoryId?: string) => {
    setEditingBudget(null);
    setDefaultCategoryId(categoryId);
    setFormOpen(true);
  };

  const handleOpenEdit = (budget: Budget) => {
    setEditingBudget(budget);
    setDefaultCategoryId(undefined);
    setFormOpen(true);
  };

  const handleCopyFromPreviousMonth = async () => {
    if (isCopying) return;
    if (previousMonthTotalCount === 0) {
      toast.info(
        interpolate(b.toastNoPrevBudgets, { prevMonth: previousMonthLabel })
      );
      return;
    }
    if (copyableCount === 0) {
      toast.info(
        interpolate(b.toastAllCopied, {
          prevMonth: previousMonthLabel,
          month: monthLabel,
        })
      );
      return;
    }

    setIsCopying(true);
    try {
      const copied = await copyBudgetsFromMonth(
        previousMonthKey,
        effectiveMonth
      );
      if (copied.length > 0) {
        toast.success(
          interpolate(b.toastCopiedCount, {
            count: copied.length,
            prevMonth: previousMonthLabel,
          })
        );
      } else {
        toast.info(b.toastNoneToCopy);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : b.toastCopyError);
    } finally {
      setIsCopying(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmItem) return;
    setIsDeleting(true);
    try {
      await deleteBudget(confirmItem.budget.id);
      const name = confirmItem.category?.name ?? messages.nav.categories.label;
      toast.success(
        interpolate(b.toastDeleted, { name, month: monthLabel })
      );
      setConfirmItem(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : b.toastDeleteError);
    } finally {
      setIsDeleting(false);
    }
  };

  const getHealthLabel = (status: BudgetHealthStatus) =>
    status === "safe"
      ? b.statusSafe
      : status === "warning"
        ? b.statusWarning
        : b.statusExceeded;

  const summaryHealth = HEALTH_STYLE[summary.status];
  const SummaryIcon = summaryHealth.icon;

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            {b.title}
          </h1>
          <p className="text-sm text-muted-foreground">{b.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {!isLoading &&
            currentMonthKey &&
            budgetProgressItems.length === 0 &&
            copyableCount > 0 && (
              <Button
                type="button"
                variant="outline"
                disabled={isCopying}
                onClick={() => void handleCopyFromPreviousMonth()}
                title={interpolate(b.copyFromPrevTitle, {
                  prevMonth: previousMonthLabel,
                  month: monthLabel,
                })}
                className="rounded-full border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low hover:bg-surface-container-high h-10 px-4 cursor-pointer"
              >
                {isCopying ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Copy
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
                <span>{b.copyFromPrev}</span>
              </Button>
            )}

          <Button
            type="button"
            disabled={isLoading || !currentMonthKey}
            onClick={() => handleOpenCreate()}
            className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-5 cursor-pointer"
          >
            <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
            <span>{b.addBudget}</span>
          </Button>
        </div>
      </header>

      {/* Month Navigation */}
      {currentMonthKey && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <MonthSelector
            value={effectiveMonth}
            onChange={setSelectedMonth}
            currentMonthKey={currentMonthKey}
            allowAll={false}
          />
          <div className="hidden sm:flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            <span className="inline-flex items-center gap-1 rounded-full bg-income-container/70 text-on-income-container px-2.5 py-1">
              <CheckCircle2 className="size-3" strokeWidth={2} aria-hidden="true" />
              {b.legendSafe}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-warning-container/80 text-on-warning-container px-2.5 py-1">
              <AlertTriangle className="size-3" strokeWidth={2} aria-hidden="true" />
              {b.legendWarning}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-danger-container/80 text-on-danger-container px-2.5 py-1">
              <AlertOctagon className="size-3" strokeWidth={2} aria-hidden="true" />
              {b.legendExceeded}
            </span>
          </div>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger-container/60 px-4 py-3 text-sm text-on-danger-container"
        >
          {error}
        </div>
      )}

      {isLoading || !currentMonthKey ? (
        <BudgetsSkeleton />
      ) : budgetProgressItems.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low/60 px-6 py-12 flex flex-col items-center text-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-container/15 text-primary">
            <PieChart className="size-7" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <div className="space-y-1 max-w-md">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {interpolate(b.emptyTitle, { month: monthLabel })}
            </h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              {b.emptyDesc}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Button
              type="button"
              onClick={() => handleOpenCreate()}
              className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-5 cursor-pointer"
            >
              <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
              <span>{b.addBudget}</span>
            </Button>
            {copyableCount > 0 && (
              <Button
                type="button"
                variant="outline"
                disabled={isCopying}
                onClick={() => void handleCopyFromPreviousMonth()}
                className="rounded-full border-outline-variant h-10 px-4 cursor-pointer"
              >
                <Copy className="size-4" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {interpolate(b.copyFromMonthCta, {
                    prevMonth: previousMonthLabel,
                  })}
                </span>
              </Button>
            )}
          </div>
        </section>
      ) : (
        <>
          {/* Ringkasan Total Anggaran */}
          <section
            aria-label={b.summaryAria}
            className="rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 sm:p-6 flex flex-col gap-3.5 sm:gap-5"
          >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs sm:text-sm font-medium text-muted-foreground">
                    {interpolate(b.totalSpentLabel, { month: monthLabel })}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                      summaryHealth.badgeClass
                    )}
                  >
                    <SummaryIcon
                      className="size-3 shrink-0"
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <span>
                      {getHealthLabel(summary.status)} • {summary.percentage}%
                    </span>
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-foreground tracking-tight">
                    <AnimatedRupiah
                      value={summary.totalSpent}
                      format={(v) => formatRupiah(v)}
                      hidden={isHidden}
                    />
                  </p>
                  <span className="font-mono text-sm text-muted-foreground tabular-nums">
                    / {formatRupiah(summary.totalBudget)}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 lg:gap-6">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-muted-foreground">
                    {summary.remaining >= 0
                      ? b.remainingLabel
                      : b.exceededLabel}
                  </span>
                  <span
                    className={cn(
                      "font-mono text-base sm:text-lg font-semibold tabular-nums",
                      summary.remaining >= 0 ? "text-income" : "text-danger"
                    )}
                  >
                    <AnimatedRupiah
                      value={Math.abs(summary.remaining)}
                      format={(v) => formatRupiah(v)}
                      hidden={isHidden}
                    />
                  </span>
                </div>

                <div className="h-9 w-px bg-outline-variant hidden sm:block" />

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 text-xs font-semibold tabular-nums">
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-1 text-foreground">
                    <span className="size-2 rounded-full bg-income" />
                    {interpolate(b.safeCount, { count: summary.safeCount })}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-1 text-foreground">
                    <span className="size-2 rounded-full bg-warning" />
                    {interpolate(b.warningCount, {
                      count: summary.warningCount,
                    })}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-1 text-foreground">
                    <span className="size-2 rounded-full bg-danger" />
                    {interpolate(b.exceededCount, {
                      count: summary.exceededCount,
                    })}
                  </span>
                </div>
              </div>
            </div>

            {/* Overall Progress Bar */}
            <div className="flex flex-col gap-1.5">
              <AnimatedProgressBar
                value={summary.percentage}
                label={b.overallProgressAria}
                className="h-3 bg-surface-container-highest"
                barClassName={summaryHealth.barClass}
              />
              <p className="hidden sm:block text-xs text-muted-foreground">
                {b.realizationNotePrefix}{" "}
                <span className="font-medium text-foreground">
                  {messages.enums.transactionType.expense}
                </span>{" "}
                {b.realizationNoteMiddle} {monthLabel} {b.realizationNoteSuffix}
              </p>
            </div>
          </section>

          {/* Grid Kartu Anggaran per Kategori */}
          <section
            aria-label={b.listAria}
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
          >
            <AnimatePresence mode="popLayout" initial={false}>
            {budgetProgressItems.map((item) => {
              const health = HEALTH_STYLE[item.status];
              const StatusIcon = health.icon;
              const categoryName = item.category?.name ?? b.deletedCategory;
              const categoryColor = item.category?.color ?? "#6E655F";
              const categoryIcon = item.category?.icon ?? "tag";

              return (
                <motion.article
                  key={item.budget.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ duration: 0.24, ease: WARM_EASE }}
                  className={cn(
                    "card-lift rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col gap-4",
                    health.borderHoverClass
                  )}
                >
                  {/* Card Top: Icon + Category Name + Status Badge */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white"
                        style={{ backgroundColor: categoryColor }}
                      >
                        <FinanceIcon
                          name={categoryIcon}
                          className="size-5"
                          aria-hidden="true"
                        />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-semibold text-foreground">
                          {categoryName}
                        </h3>
                        {item.category?.is_archived && (
                          <Badge
                            variant="outline"
                            className="mt-0.5 text-[10px] border-outline-variant text-muted-foreground"
                          >
                            {b.archivedBadge}
                          </Badge>
                        )}
                      </div>
                    </div>

                    <span
                      className={cn(
                        "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold",
                        health.badgeClass
                      )}
                    >
                      <StatusIcon
                        className="size-3 shrink-0"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">{item.percentage}%</span>
                    </span>
                  </div>

                  {/* Nominal Spent vs Budget */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-mono text-base font-semibold text-foreground tabular-nums">
                        {formatRupiah(item.spent)}
                      </span>
                      <span className="font-mono text-xs text-muted-foreground tabular-nums">
                        {interpolate(b.ofAmount, {
                          amount: formatRupiah(item.budget.amount),
                        })}
                      </span>
                    </div>

                    <AnimatedProgressBar
                      value={item.percentage}
                      label={interpolate(b.categoryProgressAria, {
                        name: categoryName,
                      })}
                      className="h-2.5 bg-surface-container-highest"
                      barClassName={health.barClass}
                    />

                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-muted-foreground">
                        {getHealthLabel(item.status)}
                      </span>
                      <span
                        className={cn(
                          "font-mono font-semibold tabular-nums",
                          item.remaining >= 0 ? "text-income" : "text-danger"
                        )}
                      >
                        {item.remaining >= 0
                          ? interpolate(b.remainingAmount, {
                              amount: formatRupiah(item.remaining),
                            })
                          : interpolate(b.overAmount, {
                              amount: formatRupiah(Math.abs(item.remaining)),
                            })}
                      </span>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="mt-auto pt-3 border-t border-outline-variant/70 flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenEdit(item.budget)}
                      className="rounded-full border-outline-variant h-9 sm:h-8 px-3 text-xs cursor-pointer"
                    >
                      <Pencil
                        className="size-3.5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>{messages.common.edit}</span>
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmItem(item)}
                      aria-label={interpolate(b.deleteBudgetAria, {
                        name: categoryName,
                      })}
                      className="rounded-full h-9 sm:h-8 px-3 text-xs text-danger hover:bg-danger-container/60 hover:text-on-danger-container cursor-pointer"
                    >
                      <Trash2
                        className="size-3.5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                      <span>{messages.common.delete}</span>
                    </Button>
                  </div>
                </motion.article>
              );
            })}
            </AnimatePresence>
          </section>
        </>
      )}

      {/* Kategori Pengeluaran Aktif Belum Dianggarkan */}
      {!isLoading && currentMonthKey && unbudgetedExpenses.length > 0 && (
        <section
          aria-label={b.unbudgetedAria}
          className="rounded-2xl border border-outline-variant bg-surface-container-low/70 p-5 flex flex-col gap-4"
        >
          <div className="flex flex-col gap-0.5">
            <h2 className="font-display text-base font-semibold text-foreground">
              {interpolate(b.unbudgetedTitle, {
                count: unbudgetedExpenses.length,
              })}
            </h2>
            <p className="text-xs text-muted-foreground">
              {interpolate(b.unbudgetedDesc, { month: monthLabel })}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {unbudgetedExpenses.map((entry) => (
              <div
                key={entry.category.id}
                className="rounded-xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container px-3.5 py-3 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-white"
                    style={{ backgroundColor: entry.category.color }}
                  >
                    <FinanceIcon
                      name={entry.category.icon}
                      className="size-4"
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-semibold text-foreground">
                      {entry.category.name}
                    </p>
                    <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {formatRupiah(entry.spent)} • {entry.transactionCount}x
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => handleOpenCreate(entry.category.id)}
                  className="shrink-0 rounded-full border-outline-variant h-9 sm:h-8 px-3 text-xs cursor-pointer"
                >
                  {b.setAction}
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Dialog Tambah / Edit Anggaran */}
      <BudgetFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        monthKey={effectiveMonth}
        budget={editingBudget}
        defaultCategoryId={defaultCategoryId}
      />

      {/* Dialog Konfirmasi Hapus Anggaran (tanpa tombol X sesuai AGENTS.md) */}
      <ConfirmActionDialog
        open={Boolean(confirmItem)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setConfirmItem(null);
        }}
        title={b.confirmDeleteTitle}
        description={
          confirmItem ? (
            <>
              {b.confirmDeleteDescPrefix}{" "}
              <span className="font-semibold text-foreground">
                {confirmItem.category?.name ?? b.thisCategoryFallback}
              </span>{" "}
              {b.confirmDeleteDescMonth}{" "}
              <span className="font-semibold text-foreground">
                {monthLabel}
              </span>{" "}
              ({formatRupiahRaw(confirmItem.budget.amount)}){" "}
              {b.confirmDeleteDescSuffix}
            </>
          ) : (
            ""
          )
        }
        confirmLabel={messages.common.delete}
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
