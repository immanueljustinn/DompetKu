"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDownLeft, ArrowUpRight, Check, Loader2, Lock } from "lucide-react";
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
import { FinanceIcon } from "@/components/categories/category-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { CATEGORY_ICON_OPTIONS, COLOR_PALETTE } from "@/lib/constants";
import { interpolate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  createCategorySchema,
  type CategoryFormValues,
} from "@/lib/validations";
import type { Category, CategoryType } from "@/types/finance";

export interface CategoryFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Kategori yang sedang diedit; kosongkan untuk mode Tambah Kategori Baru */
  category?: Category | null;
  /** Tipe awal saat membuka modal tambah kategori (default: "expense") */
  defaultType?: CategoryType;
  /** Kunci perubahan tipe jika dipicu langsung dari form transaksi bertipe tertentu */
  lockType?: boolean;
  /** Dipanggil setelah kategori berhasil dibuat atau diperbarui */
  onSuccess?: (category: Category) => void;
}

export function CategoryFormDialog({
  open,
  onOpenChange,
  category = null,
  defaultType = "expense",
  lockType = false,
  onSuccess,
}: CategoryFormDialogProps) {
  const { createCategory, updateCategory } = useFinance();
  const { locale, messages } = useLanguage();
  const c = messages.categories;
  const isEditing = Boolean(category);
  const schema = React.useMemo(() => createCategorySchema(locale), [locale]);

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: category?.name ?? "",
      type: category?.type ?? defaultType,
      color:
        category?.color ??
        (defaultType === "income" ? "#006D30" : "#B4432C"),
      icon:
        category?.icon ??
        (defaultType === "income" ? "briefcase" : "utensils"),
    },
  });

  React.useEffect(() => {
    if (!open) return;

    const initialType = category?.type ?? defaultType;
    form.reset({
      name: category?.name ?? "",
      type: initialType,
      color:
        category?.color ??
        (initialType === "income" ? "#006D30" : "#B4432C"),
      icon:
        category?.icon ??
        (initialType === "income" ? "briefcase" : "utensils"),
    });
  }, [open, category, defaultType, form]);

  const watchedName = useWatch({ control: form.control, name: "name" });
  const watchedType = useWatch({ control: form.control, name: "type" });
  const watchedColor = useWatch({ control: form.control, name: "color" });
  const watchedIcon = useWatch({ control: form.control, name: "icon" });

  const handleTypeSelect = (nextType: CategoryType) => {
    if (lockType) return;
    form.setValue("type", nextType, { shouldValidate: true });

    // Jika sedang tambah baru dan warna/ikon masih default, sesuaikan secara halus
    if (!isEditing) {
      if (nextType === "income" && watchedColor === "#B4432C") {
        form.setValue("color", "#006D30");
      } else if (nextType === "expense" && watchedColor === "#006D30") {
        form.setValue("color", "#B4432C");
      }
      if (nextType === "income" && watchedIcon === "utensils") {
        form.setValue("icon", "briefcase");
      } else if (nextType === "expense" && watchedIcon === "briefcase") {
        form.setValue("icon", "utensils");
      }
    }
  };

  const onSubmit = async (values: CategoryFormValues) => {
    try {
      const saved = isEditing && category
        ? await updateCategory(category.id, values)
        : await createCategory(values);

      toast.success(
        interpolate(isEditing ? c.toastUpdated : c.toastCreated, {
          name: saved.name,
        })
      );
      onOpenChange(false);
      onSuccess?.(saved);
    } catch (err) {
      const message = err instanceof Error ? err.message : c.toastSaveError;
      form.setError("name", { message });
      toast.error(message);
    }
  };

  const isSubmitting = form.formState.isSubmitting;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-high p-6 max-h-[90dvh] overflow-y-auto">
        <DialogHeader className="gap-1">
          <DialogTitle className="font-display text-lg font-semibold text-foreground">
            {isEditing ? c.formEditTitle : c.formCreateTitle}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {c.formSubtitle}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Live Preview */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container px-3.5 py-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-white transition-colors"
                style={{ backgroundColor: watchedColor }}
              >
                <FinanceIcon name={watchedIcon} className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {watchedName?.trim() || c.nameFallback}
                </p>
                <p className="text-xs text-muted-foreground">
                  {watchedType === "income"
                    ? c.incomeCategorySubtitle
                    : c.expenseCategorySubtitle}
                </p>
              </div>
            </div>
            <span
              className={cn(
                "inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                watchedType === "income"
                  ? "bg-income-container text-on-income-container"
                  : "bg-danger-container text-on-danger-container"
              )}
            >
              {watchedType === "income" ? (
                <ArrowDownLeft className="size-3" aria-hidden="true" />
              ) : (
                <ArrowUpRight className="size-3" aria-hidden="true" />
              )}
              {messages.enums.categoryType[watchedType]}
            </span>
          </div>

          {/* Pilihan Tipe: Pengeluaran / Pemasukan */}
          <div className="space-y-1.5">
            <Label>{c.typeLabel}</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={lockType}
                aria-pressed={watchedType === "expense"}
                onClick={() => handleTypeSelect("expense")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold transition-colors cursor-pointer",
                  watchedType === "expense"
                    ? "border-danger/30 bg-danger-container text-on-danger-container"
                    : "border-outline-variant bg-background text-muted-foreground hover:bg-surface-container",
                  lockType && "cursor-not-allowed opacity-60"
                )}
              >
                <ArrowUpRight className="size-4" aria-hidden="true" />
                {messages.enums.categoryType.expense}
              </button>
              <button
                type="button"
                disabled={lockType}
                aria-pressed={watchedType === "income"}
                onClick={() => handleTypeSelect("income")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm font-semibold transition-colors cursor-pointer",
                  watchedType === "income"
                    ? "border-income/30 bg-income-container text-on-income-container"
                    : "border-outline-variant bg-background text-muted-foreground hover:bg-surface-container",
                  lockType && "cursor-not-allowed opacity-60"
                )}
              >
                <ArrowDownLeft className="size-4" aria-hidden="true" />
                {messages.enums.categoryType.income}
              </button>
            </div>
            {lockType && isEditing && (
              <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Lock className="size-3 shrink-0" aria-hidden="true" />
                {c.typeLockedHint}
              </p>
            )}
            {form.formState.errors.type && (
              <p className="text-xs text-danger">
                {form.formState.errors.type.message}
              </p>
            )}
          </div>

          {/* Nama Kategori */}
          <div className="space-y-1.5">
            <Label htmlFor="category-name">{c.nameLabel}</Label>
            <Input
              id="category-name"
              placeholder={
                watchedType === "income"
                  ? c.namePlaceholderIncome
                  : c.namePlaceholderExpense
              }
              aria-invalid={Boolean(form.formState.errors.name)}
              className="rounded-lg border-outline-variant"
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs text-danger">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          {/* Pemilih Warna */}
          <div className="space-y-1.5">
            <Label>{c.colorLabel}</Label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PALETTE.map((swatch) => {
                const isSelected =
                  watchedColor.toLowerCase() === swatch.value.toLowerCase();
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    title={swatch.label}
                    aria-label={interpolate(c.chooseColorAria, {
                      label: swatch.label,
                    })}
                    aria-pressed={isSelected}
                    onClick={() =>
                      form.setValue("color", swatch.value, {
                        shouldValidate: true,
                      })
                    }
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer",
                      isSelected &&
                        "ring-2 ring-foreground ring-offset-2 ring-offset-card dark:ring-offset-surface-container-high"
                    )}
                    style={{ backgroundColor: swatch.value }}
                  >
                    {isSelected && <Check className="size-3.5 text-white" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pemilih Ikon */}
          <div className="space-y-1.5">
            <Label>{c.iconLabel}</Label>
            <div className="grid max-h-40 grid-cols-6 gap-1.5 overflow-y-auto rounded-xl border border-outline-variant p-2">
              {CATEGORY_ICON_OPTIONS.map((item) => {
                const isSelected = watchedIcon === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    title={item.label}
                    aria-label={interpolate(c.chooseIconAria, {
                      label: item.label,
                    })}
                    aria-pressed={isSelected}
                    onClick={() =>
                      form.setValue("icon", item.value, {
                        shouldValidate: true,
                      })
                    }
                    className={cn(
                      "flex h-9 items-center justify-center rounded-lg border transition-colors cursor-pointer",
                      isSelected
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-transparent text-muted-foreground hover:bg-surface-container hover:text-foreground"
                    )}
                  >
                    <FinanceIcon name={item.value} className="size-4" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </div>

          <DialogFooter className="-mx-6 -mb-6 rounded-b-2xl border-t border-outline-variant bg-surface-container-low dark:bg-surface-container px-6 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-10 sm:h-9 rounded-full"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              {messages.common.cancel}
            </Button>
            <Button
              type="submit"
              className="h-10 sm:h-9 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
              disabled={isSubmitting}
            >
              {isSubmitting && (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              )}
              {isSubmitting
                ? messages.common.saving
                : isEditing
                  ? c.saveChanges
                  : c.saveCategory}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
