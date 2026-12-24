"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowDownLeft, ArrowUpRight, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "cn";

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
import { CATEGORY_ICON_OPTIONS, COLOR_PALETTE } from "@/lib/constants";
import {
  categorySchema,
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
  const isEditing = Boolean(category);

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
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
        isEditing
          ? `Kategori "${saved.name}" berhasil diperbarui.`
          : `Kategori "${saved.name}" berhasil ditambahkan.`
      );
      onOpenChange(false);
      onSuccess?.(saved);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Gagal menyimpan kategori.";
      form.setError("name", { message });
      toast.error(message);
    }
  };

  const isSubmitting = form.formState.isSubmitting;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Edit Kategori" : "Tambah Kategori Baru"}
          </DialogTitle>
          <DialogDescription>
            Buat kategori sesuai kebutuhanmu
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Live Preview */}
          <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-3.5 py-2.5">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-full text-white shadow-xs transition-colors"
                style={{ backgroundColor: watchedColor }}
              >
                <FinanceIcon name={watchedIcon} className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {watchedName?.trim() || "Nama Kategori"}
                </p>
                <p className="text-xs text-muted-foreground">
                  {watchedType === "income"
                    ? "Kategori Pemasukan"
                    : "Kategori Pengeluaran"}
                </p>
              </div>
            </div>
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
                watchedType === "income"
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-rose-500/15 text-rose-700 dark:text-rose-300"
              )}
            >
              {watchedType === "income" ? (
                <ArrowDownLeft className="size-3" />
              ) : (
                <ArrowUpRight className="size-3" />
              )}
              {watchedType === "income" ? "Pemasukan" : "Pengeluaran"}
            </span>
          </div>

          {/* Pilihan Tipe: Pengeluaran / Pemasukan */}
          <div className="space-y-1.5">
            <Label>Tipe Kategori</Label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={lockType}
                onClick={() => handleTypeSelect("expense")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm font-medium transition-colors",
                  watchedType === "expense"
                    ? "border-destructive/40 bg-destructive/10 text-destructive"
                    : "border-border bg-background text-muted-foreground hover:bg-muted",
                  lockType && "cursor-not-allowed opacity-60"
                )}
              >
                <ArrowUpRight className="size-4" />
                Pengeluaran
              </button>
              <button
                type="button"
                disabled={lockType}
                onClick={() => handleTypeSelect("income")}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-sm font-medium transition-colors",
                  watchedType === "income"
                    ? "border-emerald-600/40 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300"
                    : "border-border bg-background text-muted-foreground hover:bg-muted",
                  lockType && "cursor-not-allowed opacity-60"
                )}
              >
                <ArrowDownLeft className="size-4" />
                Pemasukan
              </button>
            </div>
            {form.formState.errors.type && (
              <p className="text-xs text-destructive">
                {form.formState.errors.type.message}
              </p>
            )}
          </div>

          {/* Nama Kategori */}
          <div className="space-y-1.5">
            <Label htmlFor="category-name">Nama Kategori</Label>
            <Input
              id="category-name"
              placeholder={
                watchedType === "income"
                  ? "Contoh: Dividen, Komisi, Uang Saku"
                  : "Contoh: Pendidikan, Donasi, Langganan AI"
              }
              aria-invalid={Boolean(form.formState.errors.name)}
              {...form.register("name")}
            />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">
                {form.formState.errors.name.message}
              </p>
            )}
          </div>

          {/* Pemilih Warna */}
          <div className="space-y-1.5">
            <Label>Warna</Label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PALETTE.map((swatch) => {
                const isSelected =
                  watchedColor.toLowerCase() === swatch.value.toLowerCase();
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    title={swatch.label}
                    aria-label={`Pilih warna ${swatch.label}`}
                    onClick={() =>
                      form.setValue("color", swatch.value, {
                        shouldValidate: true,
                      })
                    }
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                      isSelected && "ring-2 ring-foreground ring-offset-2 ring-offset-background"
                    )}
                    style={{ backgroundColor: swatch.value }}
                  >
                    {isSelected && <Check className="size-3.5 text-white" />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pemilih Ikon */}
          <div className="space-y-1.5">
            <Label>Ikon</Label>
            <div className="grid max-h-40 grid-cols-6 gap-1.5 overflow-y-auto rounded-xl border border-border p-2">
              {CATEGORY_ICON_OPTIONS.map((item) => {
                const isSelected = watchedIcon === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    title={item.label}
                    aria-label={`Pilih ikon ${item.label}`}
                    onClick={() =>
                      form.setValue("icon", item.value, {
                        shouldValidate: true,
                      })
                    }
                    className={cn(
                      "flex h-9 items-center justify-center rounded-lg border transition-colors",
                      isSelected
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-transparent text-muted-foreground hover:bg-muted hover:text-foreground"
                    )}
                  >
                    <FinanceIcon name={item.value} className="size-4" />
                  </button>
                );
              })}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? "Menyimpan..."
                : isEditing
                  ? "Simpan Perubahan"
                  : "Simpan Kategori"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
