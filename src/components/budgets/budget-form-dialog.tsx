"use client";

import * as React from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  AlertOctagon,
  AlertTriangle,
  CheckCircle2,
  Loader2,
} from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FinanceIcon } from "@/components/categories/category-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { getBudgetHealthStatus } from "@/lib/data/repository";
import {
  formatMonthLabel,
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
} from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { createBudgetSchema, type BudgetFormValues } from "@/lib/validations";
import type { Budget, BudgetHealthStatus, Category } from "@/types/finance";

export interface BudgetFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Bulan kalender target ("YYYY-MM") */
  monthKey: string;
  /** Anggaran yang sedang diedit; kosongkan untuk mode Tambah */
  budget?: Budget | null;
  /** Kategori awal saat membuka modal tambah dari daftar cepat */
  defaultCategoryId?: string;
  /** Dipanggil setelah anggaran berhasil disimpan */
  onSuccess?: (budget: Budget) => void;
}

const STATUS_META: Record<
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
    label: "Mendekati Batas",
    barClass: "bg-warning",
    badgeClass: "bg-warning-container text-on-warning-container",
    icon: AlertTriangle,
  },
  exceeded: {
    label: "Melebihi Anggaran",
    barClass: "bg-danger",
    badgeClass: "bg-danger-container text-on-danger-container",
    icon: AlertOctagon,
  },
};

export function BudgetFormDialog({
  open,
  onOpenChange,
  monthKey,
  budget = null,
  defaultCategoryId,
  onSuccess,
}: BudgetFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-high p-6 max-h-[90dvh] overflow-y-auto">
        {open && (
          <BudgetFormBody
            key={`${budget?.id ?? "new"}-${monthKey}-${defaultCategoryId ?? ""}`}
            monthKey={monthKey}
            budget={budget}
            defaultCategoryId={defaultCategoryId}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function BudgetFormBody({
  monthKey,
  budget,
  defaultCategoryId,
  onClose,
  onSuccess,
}: {
  monthKey: string;
  budget: Budget | null;
  defaultCategoryId?: string;
  onClose: () => void;
  onSuccess?: (budget: Budget) => void;
}) {
  const { categories, budgets, transactions, upsertBudget } = useFinance();
  const { locale, messages } = useLanguage();
  const b = messages.budgets;
  const isEditing = Boolean(budget);
  const schema = React.useMemo(() => createBudgetSchema(locale), [locale]);

  // Kategori pengeluaran yang sudah punya anggaran pada bulan ini
  const budgetedCategoryIds = React.useMemo(() => {
    const ids = new Set<string>();
    for (const b of budgets) {
      if (b.month === monthKey && b.id !== budget?.id) {
        ids.add(b.category_id);
      }
    }
    return ids;
  }, [budgets, monthKey, budget?.id]);

  // Kategori pengeluaran yang dapat dipilih pada mode tambah
  const availableCategories = React.useMemo(() => {
    return categories.filter(
      (c) =>
        c.type === "expense" &&
        !c.is_archived &&
        !budgetedCategoryIds.has(c.id)
    );
  }, [categories, budgetedCategoryIds]);

  const categoryMap = React.useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const initialCategoryId = React.useMemo(() => {
    if (budget?.category_id) return budget.category_id;
    if (
      defaultCategoryId &&
      availableCategories.some((c) => c.id === defaultCategoryId)
    ) {
      return defaultCategoryId;
    }
    return availableCategories[0]?.id ?? "";
  }, [budget, defaultCategoryId, availableCategories]);

  const [amountText, setAmountText] = React.useState(() =>
    budget ? formatRupiahInput(budget.amount, false) : ""
  );

  const form = useForm<BudgetFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      category_id: initialCategoryId,
      month: monthKey,
      amount: budget?.amount ?? 0,
    },
  });

  const watchedCategoryId = useWatch({
    control: form.control,
    name: "category_id",
  });
  const watchedAmount = useWatch({
    control: form.control,
    name: "amount",
  });

  const selectedCategory = watchedCategoryId
    ? categoryMap.get(watchedCategoryId)
    : undefined;

  // Total pengeluaran aktual kategori terpilih pada bulan ini (tidak termasuk transfer/income)
  const actualSpent = React.useMemo(() => {
    if (!watchedCategoryId) return 0;
    let total = 0;
    for (const tx of transactions) {
      if (tx.type !== "expense") continue;
      if (tx.category_id !== watchedCategoryId) continue;
      if (!tx.date.startsWith(monthKey)) continue;
      total += tx.amount;
    }
    return total;
  }, [transactions, watchedCategoryId, monthKey]);

  const previewPercentage =
    watchedAmount > 0 ? Math.round((actualSpent / watchedAmount) * 100) : 0;
  const previewStatus = getBudgetHealthStatus(previewPercentage);
  const previewMeta = STATUS_META[previewStatus];
  const PreviewIcon = previewMeta.icon;
  const previewStatusLabel =
    previewStatus === "safe"
      ? b.statusSafe
      : previewStatus === "warning"
        ? b.statusWarning
        : b.statusExceeded;

  const hasNoAvailableCategories = !isEditing && availableCategories.length === 0;

  const handleAmountChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatRupiahInput(event.target.value, false);
    setAmountText(formatted);
    const parsed = parseRupiahInput(formatted);
    form.setValue("amount", parsed, { shouldValidate: true });
  };

  const onSubmit = async (values: BudgetFormValues) => {
    try {
      const saved = await upsertBudget({
        category_id: values.category_id,
        month: values.month,
        amount: values.amount,
      });

      const catName =
        categoryMap.get(values.category_id)?.name ?? b.categoryFallback;

      toast.success(
        interpolate(isEditing ? b.toastUpdated : b.toastCreated, {
          name: catName,
        })
      );
      onClose();
      onSuccess?.(saved);
    } catch (err) {
      const message = err instanceof Error ? err.message : b.toastSaveError;
      toast.error(message);
    }
  };

  const isSubmitting = form.formState.isSubmitting;
  const monthLabel = formatMonthLabel(monthKey, locale);

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="font-display text-lg font-semibold text-foreground">
          {isEditing ? b.formEditTitle : b.formCreateTitle}
        </DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          {b.formDescPrefix}{" "}
          <span className="font-semibold text-foreground">{monthLabel}</span>.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {/* Kategori Pengeluaran */}
        {isEditing ? (
          <div className="flex items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container px-3.5 py-3">
            <span
              className="flex size-10 shrink-0 items-center justify-center rounded-full text-white"
              style={{ backgroundColor: selectedCategory?.color ?? "#6E655F" }}
            >
              <FinanceIcon
                name={selectedCategory?.icon ?? "tag"}
                className="size-5"
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">
                {selectedCategory?.name ?? messages.nav.categories.label}
                {selectedCategory?.is_archived
                  ? messages.transactions.archivedSuffix
                  : ""}
              </p>
              <p className="text-xs text-muted-foreground">
                {interpolate(b.expenseCategoryMeta, { month: monthLabel })}
              </p>
            </div>
          </div>
        ) : hasNoAvailableCategories ? (
          <div
            role="alert"
            className="rounded-xl border border-warning/30 bg-warning-container/60 p-3 text-xs text-on-warning-container flex items-start gap-2.5"
          >
            <AlertCircle
              className="size-4 shrink-0 mt-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p className="leading-relaxed">
              {b.allBudgetedPrefix} {monthLabel}
              {b.allBudgetedMiddle}{" "}
              <Link
                href="/categories"
                onClick={onClose}
                className="font-semibold underline underline-offset-2"
              >
                {b.allBudgetedLink}
              </Link>
              .
            </p>
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor="budget-category">{b.categoryLabel}</Label>
            <Select
              value={watchedCategoryId || null}
              onValueChange={(nextId) =>
                form.setValue("category_id", nextId ?? "", {
                  shouldValidate: true,
                })
              }
            >
              <SelectTrigger
                id="budget-category"
                aria-invalid={Boolean(form.formState.errors.category_id)}
                className="w-full h-10 rounded-lg border-outline-variant bg-background px-3"
              >
                <SelectValue>
                  {selectedCategory ? (
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="flex size-5 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: selectedCategory.color }}
                      >
                        <FinanceIcon
                          name={selectedCategory.icon}
                          className="size-3"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="truncate font-medium text-foreground">
                        {selectedCategory.name}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      {b.selectCategory}
                    </span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false}>
                {availableCategories.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="flex size-5 shrink-0 items-center justify-center rounded-full text-white"
                        style={{ backgroundColor: c.color }}
                      >
                        <FinanceIcon
                          name={c.icon}
                          className="size-3"
                          aria-hidden="true"
                        />
                      </span>
                      <span className="truncate">{c.name}</span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.category_id && (
              <p className="text-xs text-danger">
                {form.formState.errors.category_id.message}
              </p>
            )}
          </div>
        )}

        {/* Batas Nominal Anggaran */}
        <div className="space-y-1.5">
          <Label htmlFor="budget-amount">{b.monthlyLimitLabel}</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-base font-semibold text-muted-foreground">
              Rp
            </span>
            <Input
              id="budget-amount"
              type="text"
              inputMode="numeric"
              autoFocus={isEditing}
              value={amountText}
              onChange={handleAmountChange}
              placeholder="0"
              aria-invalid={Boolean(form.formState.errors.amount)}
              className="h-12 rounded-xl border-outline-variant pl-11 pr-3.5 font-mono text-lg font-semibold tabular-nums"
            />
          </div>
          {form.formState.errors.amount && (
            <p className="text-xs text-danger">
              {form.formState.errors.amount.message}
            </p>
          )}
        </div>

        {/* Pratinjau Realisasi Langsung */}
        {watchedCategoryId && (
          <div className="rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container p-3.5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                {interpolate(b.currentRealization, { month: monthLabel })}
              </span>
              {watchedAmount > 0 && (
                <span
                  className={cn(
                    "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                    previewMeta.badgeClass
                  )}
                >
                  <PreviewIcon
                    className="size-3 shrink-0"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>
                    {previewStatusLabel} • {previewPercentage}%
                  </span>
                </span>
              )}
            </div>

            <div className="flex items-baseline justify-between gap-2 font-mono text-xs tabular-nums">
              <span className="font-semibold text-foreground">
                {formatRupiah(actualSpent)}
              </span>
              <span className="text-muted-foreground">
                {watchedAmount > 0
                  ? interpolate(b.ofAmount, {
                      amount: formatRupiah(watchedAmount),
                    })
                  : b.enterLimitHint}
              </span>
            </div>

            {watchedAmount > 0 && (
              <div className="h-2 w-full overflow-hidden rounded-full bg-surface-container-highest">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-200",
                    previewMeta.barClass
                  )}
                  style={{ width: `${Math.min(100, previewPercentage)}%` }}
                />
              </div>
            )}
          </div>
        )}

        <DialogFooter className="-mx-6 -mb-6 rounded-b-2xl border-t border-outline-variant bg-surface-container-low dark:bg-surface-container px-6 py-4">
          <Button
            type="button"
            variant="outline"
            className="h-10 sm:h-9 rounded-full"
            onClick={onClose}
            disabled={isSubmitting}
          >
            {messages.common.cancel}
          </Button>
          <Button
            type="submit"
            className="h-10 sm:h-9 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={isSubmitting || hasNoAvailableCategories}
          >
            {isSubmitting && (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            )}
            {isSubmitting
              ? messages.common.saving
              : isEditing
                ? b.saveChanges
                : b.saveBudget}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
