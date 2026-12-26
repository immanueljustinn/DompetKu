"use client";

import * as React from "react";
import {
  Archive,
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Pencil,
  Plus,
  RotateCcw,
  Tags,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "motion/react";

import { WARM_EASE } from "@/components/motion/motion-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CategoryFormDialog } from "@/components/categories/category-form-dialog";
import { FinanceIcon } from "@/components/categories/category-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { ConfirmActionDialog } from "@/components/shared/confirm-action-dialog";
import { useFormatRupiah } from "@/components/shared/use-balance-visibility";
import { useCurrentMonthKey } from "@/components/shared/use-current-month";
import { formatMonthLabel } from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { Category, CategoryType } from "@/types/finance";

interface CategoryStats {
  monthlyCount: number;
  monthlyTotal: number;
  totalTxCount: number;
  isReferenced: boolean;
}

function CategoriesSkeleton() {
  const { messages } = useLanguage();
  return (
    <div
      className="flex flex-col gap-5"
      aria-busy="true"
      aria-label={messages.categories.loadingAria}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Skeleton className="h-10 w-64 rounded-full" />
        <Skeleton className="h-5 w-48 rounded-full" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5">
        {[1, 2, 3, 4, 5, 6].map((idx) => (
          <Skeleton key={idx} className="h-20 w-full rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

function CategoryItem({
  category,
  stats,
  formatAmount,
  onEdit,
  onRemove,
  variant,
}: {
  category: Category;
  stats: CategoryStats;
  formatAmount: (amount: number) => string;
  onEdit: (category: Category) => void;
  onRemove: (category: Category) => void;
  variant: "row" | "card";
}) {
  const { messages } = useLanguage();
  const c = messages.categories;
  const willArchive = stats.isReferenced;

  const caption =
    stats.monthlyCount > 0
      ? interpolate(c.captionMonthly, {
          count: stats.monthlyCount,
          total: formatAmount(stats.monthlyTotal),
        })
      : stats.totalTxCount > 0
        ? interpolate(c.captionHistory, { count: stats.totalTxCount })
        : c.captionUnused;

  const content = (
    <>
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <span
          className="flex size-10 shrink-0 items-center justify-center rounded-full text-white"
          style={{ backgroundColor: category.color }}
        >
          <FinanceIcon
            name={category.icon}
            className="size-4"
            aria-hidden="true"
          />
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <h3 className="truncate text-sm sm:text-[15px] font-semibold text-foreground">
              {category.name}
            </h3>
            {category.is_default && (
              <Badge
                variant="secondary"
                className="shrink-0 rounded-full px-2 py-0 text-[10px] font-medium"
              >
                {c.defaultBadge}
              </Badge>
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground font-mono tabular-nums mt-0.5">
            {caption}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() => onEdit(category)}
          aria-label={interpolate(c.editAria, { name: category.name })}
          title={interpolate(c.editTitle, { name: category.name })}
          className="inline-flex size-10 sm:size-9 items-center justify-center rounded-full border border-outline-variant/70 text-muted-foreground hover:bg-surface-container-high hover:text-foreground transition-colors cursor-pointer"
        >
          <Pencil className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onRemove(category)}
          aria-label={interpolate(willArchive ? c.archiveAria : c.deleteAria, {
            name: category.name,
          })}
          title={interpolate(willArchive ? c.archiveTitle : c.deleteTitle, {
            name: category.name,
          })}
          className={cn(
            "inline-flex size-10 sm:size-9 items-center justify-center rounded-full border border-outline-variant/70 transition-colors cursor-pointer",
            willArchive
              ? "text-warning hover:bg-warning-container/60"
              : "text-danger hover:bg-danger-container/60"
          )}
        >
          {willArchive ? (
            <Archive className="size-4" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Trash2 className="size-4" strokeWidth={1.75} aria-hidden="true" />
          )}
        </button>
      </div>
    </>
  );

  if (variant === "row") {
    return (
      <div className="px-4 py-3.5 flex items-center justify-between gap-3">
        {content}
      </div>
    );
  }

  return (
    <article className="card-lift rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-4 flex items-center justify-between gap-3">
      {content}
    </article>
  );
}

export function CategoriesView() {
  const {
    categories,
    transactions,
    budgets,
    recurringSchedules,
    isLoading,
    error,
    deleteCategory,
    updateCategory,
  } = useFinance();

  const [activeTab, setActiveTab] = React.useState<CategoryType>("expense");
  const [formOpen, setFormOpen] = React.useState(false);
  const [editingCategory, setEditingCategory] = React.useState<Category | null>(
    null
  );
  const [confirmCategory, setConfirmCategory] =
    React.useState<Category | null>(null);
  const [isProcessing, setIsProcessing] = React.useState(false);
  const [restoringId, setRestoringId] = React.useState<string | null>(null);
  const [showArchived, setShowArchived] = React.useState(false);

  const { locale, messages } = useLanguage();
  const c = messages.categories;
  const currentMonthKey = useCurrentMonthKey();
  const { formatAmount: formatRupiah } = useFormatRupiah();
  const currentMonthLabel = React.useMemo(
    () =>
      currentMonthKey
        ? formatMonthLabel(currentMonthKey, locale)
        : c.thisMonthFallback,
    [currentMonthKey, locale, c.thisMonthFallback]
  );

  const statsMap = React.useMemo(() => {
    const map = new Map<string, CategoryStats>();

    for (const cat of categories) {
      map.set(cat.id, {
        monthlyCount: 0,
        monthlyTotal: 0,
        totalTxCount: 0,
        isReferenced: false,
      });
    }

    for (const tx of transactions) {
      if (!tx.category_id) continue;
      const stat = map.get(tx.category_id);
      if (!stat) continue;
      stat.totalTxCount += 1;
      stat.isReferenced = true;
      if (currentMonthKey && tx.date.startsWith(currentMonthKey)) {
        stat.monthlyCount += 1;
        stat.monthlyTotal += tx.amount;
      }
    }

    for (const budget of budgets) {
      const stat = map.get(budget.category_id);
      if (stat) stat.isReferenced = true;
    }

    for (const schedule of recurringSchedules) {
      const stat = map.get(schedule.category_id);
      if (stat) stat.isReferenced = true;
    }

    return map;
  }, [categories, transactions, budgets, recurringSchedules, currentMonthKey]);

  const activeExpense = React.useMemo(
    () => categories.filter((c) => !c.is_archived && c.type === "expense"),
    [categories]
  );

  const activeIncome = React.useMemo(
    () => categories.filter((c) => !c.is_archived && c.type === "income"),
    [categories]
  );

  const archivedByTab = React.useMemo(
    () => categories.filter((c) => c.is_archived && c.type === activeTab),
    [categories, activeTab]
  );

  const monthlyTotals = React.useMemo(() => {
    let expense = 0;
    let income = 0;
    for (const tx of transactions) {
      if (!currentMonthKey || !tx.date.startsWith(currentMonthKey)) continue;
      if (tx.type === "expense") expense += tx.amount;
      if (tx.type === "income") income += tx.amount;
    }
    return { expense, income };
  }, [transactions, currentMonthKey]);

  const handleOpenCreate = () => {
    setEditingCategory(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (category: Category) => {
    setEditingCategory(category);
    setFormOpen(true);
  };

  const handleConfirmDeleteOrArchive = async () => {
    if (!confirmCategory) return;
    setIsProcessing(true);
    try {
      const result = await deleteCategory(confirmCategory.id);
      if (result.action === "archived") {
        toast.success(
          interpolate(c.toastArchived, { name: confirmCategory.name }),
          { description: c.toastArchivedDesc }
        );
      } else {
        toast.success(
          interpolate(c.toastDeleted, { name: confirmCategory.name })
        );
      }
      setConfirmCategory(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : c.toastProcessError);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRestore = async (category: Category) => {
    setRestoringId(category.id);
    try {
      await updateCategory(category.id, { is_archived: false });
      toast.success(interpolate(c.toastRestored, { name: category.name }));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : c.toastRestoreError);
    } finally {
      setRestoringId(null);
    }
  };

  const editingStats = editingCategory
    ? statsMap.get(editingCategory.id)
    : undefined;
  const confirmStats = confirmCategory
    ? statsMap.get(confirmCategory.id)
    : undefined;
  const confirmWillArchive = Boolean(confirmStats?.isReferenced);

  const renderTabPanel = (type: CategoryType, list: Category[]) => {
    const isIncome = type === "income";
    const totalAmount = isIncome ? monthlyTotals.income : monthlyTotals.expense;

    return (
      <TabsContent value={type} className="mt-5">
        <motion.div
          key={type}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: WARM_EASE }}
          className="flex flex-col gap-5"
        >
        {/* Ringkasan Total Bulan Berjalan (Adopsi Stitch) */}
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-outline-variant bg-surface-container-low dark:bg-surface-container px-4 py-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-foreground min-w-0">
            {isIncome ? (
              <ArrowDownLeft
                className="size-4 text-income shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            ) : (
              <ArrowUpRight
                className="size-4 text-danger shrink-0"
                strokeWidth={2}
                aria-hidden="true"
              />
            )}
            <span className="truncate">
              {interpolate(
                isIncome ? c.totalIncomeMonth : c.totalExpenseMonth,
                { month: currentMonthLabel }
              )}
            </span>
          </div>
          <span
            className={cn(
              "font-mono text-sm sm:text-base font-semibold tabular-nums shrink-0",
              isIncome ? "text-income" : "text-danger"
            )}
          >
            {isIncome
              ? totalAmount > 0
                ? formatRupiah(totalAmount, { showSign: true })
                : "Rp 0"
              : totalAmount > 0
                ? formatRupiah(-totalAmount)
                : "Rp 0"}
          </span>
        </div>

        {/* Empty State */}
        {list.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low p-8 sm:p-10 text-center flex flex-col items-center gap-3">
            <span className="flex size-12 items-center justify-center rounded-full bg-surface-container text-primary">
              <Tags className="size-6" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div className="flex flex-col gap-1 max-w-md">
              <h2 className="font-display text-lg font-semibold text-foreground">
                {isIncome ? c.emptyIncomeTitle : c.emptyExpenseTitle}
              </h2>
              <p className="text-sm text-muted-foreground">{c.emptyDesc}</p>
            </div>
            <Button
              type="button"
              onClick={handleOpenCreate}
              className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 mt-1"
            >
              <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
              {c.addFull}
            </Button>
          </div>
        ) : (
          <>
            {/* Mobile List Layout (Adopsi Stitch Mobile divide-y + Aksi) */}
            <div className="md:hidden rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low divide-y divide-outline-variant/70 overflow-hidden">
              {list.map((category) => (
                <CategoryItem
                  key={category.id}
                  category={category}
                  stats={
                    statsMap.get(category.id) ?? {
                      monthlyCount: 0,
                      monthlyTotal: 0,
                      totalTxCount: 0,
                      isReferenced: false,
                    }
                  }
                  formatAmount={formatRupiah}
                  onEdit={handleOpenEdit}
                  onRemove={setConfirmCategory}
                  variant="row"
                />
              ))}
            </div>

            {/* Desktop Grid Layout (Responsif md:2 xl:3) */}
            <div className="motion-stagger hidden md:grid md:grid-cols-2 xl:grid-cols-3 gap-3.5">
              {list.map((category) => (
                <CategoryItem
                  key={category.id}
                  category={category}
                  stats={
                    statsMap.get(category.id) ?? {
                      monthlyCount: 0,
                      monthlyTotal: 0,
                      totalTxCount: 0,
                      isReferenced: false,
                    }
                  }
                  formatAmount={formatRupiah}
                  onEdit={handleOpenEdit}
                  onRemove={setConfirmCategory}
                  variant="card"
                />
              ))}
            </div>
          </>
        )}

        {/* Bagian Kategori Diarsipkan (per tab aktif, collapsible) */}
        {archivedByTab.length > 0 && (
          <section
            aria-label={isIncome ? c.archivedIncomeAria : c.archivedExpenseAria}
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
                    {interpolate(c.archivedHeading, {
                      count: archivedByTab.length,
                    })}
                  </h2>
                  <p className="text-xs text-muted-foreground truncate">
                    {c.archivedSubtitle}
                  </p>
                </div>
              </div>
              {showArchived ? (
                <ChevronUp className="size-4 text-muted-foreground shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="size-4 text-muted-foreground shrink-0" aria-hidden="true" />
              )}
            </button>

            <AnimatePresence initial={false}>
            {showArchived && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.22, ease: WARM_EASE }}
                className="overflow-hidden border-t border-outline-variant divide-y divide-outline-variant/70"
              >
                {archivedByTab.map((category) => (
                  <div
                    key={category.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className="flex size-9 shrink-0 items-center justify-center rounded-full text-white opacity-70"
                        style={{ backgroundColor: category.color }}
                      >
                        <FinanceIcon
                          name={category.icon}
                          className="size-4"
                          aria-hidden="true"
                        />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-foreground">
                          {category.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {category.is_default
                            ? c.defaultCategoryLabel
                            : c.customCategoryLabel}
                        </p>
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={restoringId === category.id}
                      onClick={() => void handleRestore(category)}
                      className="rounded-full shrink-0 border-outline-variant"
                    >
                      <RotateCcw className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                      <span>
                        {restoringId === category.id ? c.restoring : c.restore}
                      </span>
                    </Button>
                  </div>
                ))}
              </motion.div>
            )}
            </AnimatePresence>
          </section>
        )}
        </motion.div>
      </TabsContent>
    );
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <header className="flex items-center justify-between gap-3">
        <div className="flex flex-col gap-0.5 sm:gap-1 min-w-0">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground truncate">
            {c.title}
          </h1>
          <p className="hidden sm:block text-sm text-muted-foreground">
            {c.subtitle}
          </p>
        </div>

        <Button
          type="button"
          onClick={handleOpenCreate}
          className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 sm:px-5 shrink-0 cursor-pointer"
        >
          <Plus className="size-4 shrink-0" strokeWidth={2} aria-hidden="true" />
          <span className="sm:hidden">{c.addShort}</span>
          <span className="hidden sm:inline">{c.addFull}</span>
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
        <CategoriesSkeleton />
      ) : (
        <Tabs
          value={activeTab}
          onValueChange={(value) => {
            if (value === "expense" || value === "income") {
              setActiveTab(value);
            }
          }}
        >
          <TabsList className="group-data-horizontal/tabs:h-auto h-auto w-full sm:w-fit grid grid-cols-2 sm:inline-flex rounded-full bg-surface-container border border-outline-variant p-1">
            <TabsTrigger
              value="expense"
              className="h-auto rounded-full px-4 py-2 text-xs sm:text-sm font-semibold data-active:bg-card dark:data-active:bg-surface-container-highest data-active:text-foreground data-active:border-outline-variant/60 cursor-pointer"
            >
              <ArrowUpRight className="size-4 text-danger" strokeWidth={1.75} aria-hidden="true" />
              <span>{messages.enums.categoryType.expense}</span>
              <span className="ml-0.5 rounded-full bg-surface-container-high dark:bg-surface-container-low px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground leading-none">
                {activeExpense.length}
              </span>
            </TabsTrigger>
            <TabsTrigger
              value="income"
              className="h-auto rounded-full px-4 py-2 text-xs sm:text-sm font-semibold data-active:bg-card dark:data-active:bg-surface-container-highest data-active:text-foreground data-active:border-outline-variant/60 cursor-pointer"
            >
              <ArrowDownLeft className="size-4 text-income" strokeWidth={1.75} aria-hidden="true" />
              <span>{messages.enums.categoryType.income}</span>
              <span className="ml-0.5 rounded-full bg-surface-container-high dark:bg-surface-container-low px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground leading-none">
                {activeIncome.length}
              </span>
            </TabsTrigger>
          </TabsList>

          {renderTabPanel("expense", activeExpense)}
          {renderTabPanel("income", activeIncome)}
        </Tabs>
      )}

      {/* Dialog Tambah / Edit Kategori */}
      <CategoryFormDialog
        open={formOpen}
        onOpenChange={(open) => {
          setFormOpen(open);
          if (!open) setEditingCategory(null);
        }}
        category={editingCategory}
        defaultType={activeTab}
        lockType={Boolean(editingCategory && editingStats?.isReferenced)}
      />

      {/* Dialog Konfirmasi Arsip / Hapus (showCloseButton={false}) */}
      <ConfirmActionDialog
        open={Boolean(confirmCategory)}
        onOpenChange={(open) => {
          if (!open) setConfirmCategory(null);
        }}
        title={interpolate(
          confirmWillArchive ? c.confirmArchiveTitle : c.confirmDeleteTitle,
          { name: confirmCategory?.name ?? "" }
        )}
        description={
          confirmWillArchive ? c.confirmArchiveDesc : c.confirmDeleteDesc
        }
        confirmLabel={
          confirmWillArchive ? c.confirmArchiveBtn : c.confirmDeleteBtn
        }
        variant={confirmWillArchive ? "warning" : "destructive"}
        isLoading={isProcessing}
        onConfirm={handleConfirmDeleteOrArchive}
      />
    </div>
  );
}
