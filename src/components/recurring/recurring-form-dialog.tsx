"use client";

import * as React from "react";
import Link from "next/link";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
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
import { Switch } from "@/components/ui/switch";
import { FinanceIcon } from "@/components/categories/category-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { RECURRING_FREQUENCY_OPTIONS } from "@/lib/constants";
import { useFormatRupiah } from "@/components/shared/use-balance-visibility";
import {
  formatDateISO,
  formatRupiahInput,
  parseRupiahInput,
} from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import {
  createRecurringScheduleSchema,
  type RecurringScheduleFormValues,
} from "@/lib/validations";
import type {
  Category,
  CategoryType,
  RecurringFrequency,
  RecurringSchedule,
  Wallet,
} from "@/types/finance";

export interface RecurringFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Jadwal yang sedang diedit; kosongkan untuk mode Tambah */
  schedule?: RecurringSchedule | null;
  /** Dipanggil setelah jadwal berhasil disimpan */
  onSuccess?: (schedule: RecurringSchedule) => void;
}

const TYPE_TABS: {
  value: CategoryType;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  activeClass: string;
}[] = [
  {
    value: "expense",
    label: "Pengeluaran",
    icon: ArrowUpRight,
    activeClass:
      "bg-danger-container text-on-danger-container border-danger/30",
  },
  {
    value: "income",
    label: "Pemasukan",
    icon: ArrowDownLeft,
    activeClass:
      "bg-income-container text-on-income-container border-income/30",
  },
];

export function RecurringFormDialog({
  open,
  onOpenChange,
  schedule = null,
  onSuccess,
}: RecurringFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-high p-6 max-h-[90dvh] overflow-y-auto">
        {open && (
          <RecurringFormBody
            key={schedule?.id ?? "new"}
            schedule={schedule}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function RecurringFormBody({
  schedule,
  onClose,
  onSuccess,
}: {
  schedule: RecurringSchedule | null;
  onClose: () => void;
  onSuccess?: (schedule: RecurringSchedule) => void;
}) {
  const {
    wallets,
    categories,
    createRecurringSchedule,
    updateRecurringSchedule,
  } = useFinance();
  const { locale, messages } = useLanguage();
  const r = messages.recurring;
  const { formatAmount } = useFormatRupiah();
  const schema = React.useMemo(
    () => createRecurringScheduleSchema(locale),
    [locale]
  );

  const isEditing = Boolean(schedule);
  const todayISO = React.useMemo(() => formatDateISO(new Date()), []);

  const selectableWallets = React.useMemo(() => {
    const active = wallets.filter((w) => !w.is_archived);
    if (!schedule) return active;

    if (!active.some((w) => w.id === schedule.wallet_id)) {
      const archived = wallets.find((w) => w.id === schedule.wallet_id);
      if (archived) return [...active, archived];
    }
    return active;
  }, [wallets, schedule]);

  const initialType: CategoryType = schedule?.type ?? "expense";
  const initialWalletId =
    schedule?.wallet_id ?? selectableWallets[0]?.id ?? "";

  const [amountText, setAmountText] = React.useState(() =>
    schedule ? formatRupiahInput(schedule.amount, false) : ""
  );

  const form = useForm<RecurringScheduleFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: schedule?.title ?? "",
      type: initialType,
      amount: schedule?.amount ?? 0,
      wallet_id: initialWalletId,
      category_id: schedule?.category_id ?? "",
      frequency: schedule?.frequency ?? "monthly",
      next_due_date: schedule?.next_due_date ?? todayISO,
      note: schedule?.note ?? "",
      is_active: schedule?.is_active ?? true,
    },
  });

  const watchedType = useWatch({ control: form.control, name: "type" });
  const watchedWalletId = useWatch({
    control: form.control,
    name: "wallet_id",
  });
  const watchedCategoryId = useWatch({
    control: form.control,
    name: "category_id",
  });
  const watchedFrequency = useWatch({
    control: form.control,
    name: "frequency",
  });
  const watchedIsActive = useWatch({
    control: form.control,
    name: "is_active",
  });

  const selectableCategories = React.useMemo(() => {
    const active = categories.filter(
      (c) => !c.is_archived && c.type === watchedType
    );

    if (schedule?.category_id) {
      const existing = categories.find(
        (c) => c.id === schedule.category_id && c.type === watchedType
      );
      if (existing && !active.some((c) => c.id === existing.id)) {
        return [...active, existing];
      }
    }

    return active;
  }, [categories, watchedType, schedule]);

  const walletMap = React.useMemo(() => {
    const map = new Map<string, Wallet>();
    for (const w of selectableWallets) map.set(w.id, w);
    return map;
  }, [selectableWallets]);

  const categoryMap = React.useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of selectableCategories) map.set(c.id, c);
    return map;
  }, [selectableCategories]);

  const selectedWallet = watchedWalletId
    ? walletMap.get(watchedWalletId)
    : undefined;
  const selectedCategory = watchedCategoryId
    ? categoryMap.get(watchedCategoryId)
    : undefined;

  const hasNoWallets = selectableWallets.length === 0;
  const hasNoCategories = selectableCategories.length === 0;

  const handleTypeSelect = (nextType: CategoryType) => {
    if (nextType === watchedType) return;
    form.setValue("type", nextType, { shouldValidate: false });
    form.clearErrors("category_id");

    const currentCatId = form.getValues("category_id");
    const currentCat = currentCatId
      ? categories.find((c) => c.id === currentCatId)
      : undefined;
    if (!currentCat || currentCat.type !== nextType) {
      form.setValue("category_id", "", { shouldValidate: false });
    }
  };

  const handleAmountChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatRupiahInput(event.target.value, false);
    setAmountText(formatted);
    const parsed = parseRupiahInput(formatted);
    form.setValue("amount", parsed, { shouldValidate: true });
  };

  const handleFrequencySelect = (freq: RecurringFrequency) => {
    form.setValue("frequency", freq, { shouldValidate: true });
  };

  const onSubmit = async (values: RecurringScheduleFormValues) => {
    try {
      const payload = {
        title: values.title.trim(),
        type: values.type,
        amount: values.amount,
        wallet_id: values.wallet_id,
        category_id: values.category_id,
        frequency: values.frequency,
        next_due_date: values.next_due_date,
        note: values.note?.trim() ? values.note.trim() : null,
        is_active: values.is_active,
      };

      const saved =
        isEditing && schedule
          ? await updateRecurringSchedule(schedule.id, payload)
          : await createRecurringSchedule(payload);

      toast.success(
        interpolate(isEditing ? r.toastUpdated : r.toastCreated, {
          title: saved.title,
        })
      );
      onClose();
      onSuccess?.(saved);
    } catch (err) {
      const message = err instanceof Error ? err.message : r.toastSaveError;
      toast.error(message);
    }
  };

  const isSubmitting = form.formState.isSubmitting;
  const isSubmitDisabled = isSubmitting || hasNoWallets || hasNoCategories;

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="font-display text-lg font-semibold text-foreground">
          {isEditing ? r.formEditTitle : r.formCreateTitle}
        </DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          {r.formDesc}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {/* Tipe Transaksi */}
        <div
          role="tablist"
          aria-label={r.formTypeTabsAria}
          className="grid grid-cols-2 gap-2"
        >
          {TYPE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = watchedType === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => handleTypeSelect(tab.value)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                  isActive
                    ? tab.activeClass
                    : "border-outline-variant bg-surface-container-low text-muted-foreground hover:bg-surface-container-high hover:text-foreground"
                )}
              >
                <Icon className="size-3.5 shrink-0" strokeWidth={1.75} />
                <span>{messages.enums.categoryType[tab.value]}</span>
              </button>
            );
          })}
        </div>

        {hasNoWallets && (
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
              {r.noWalletsPrefix}{" "}
              <Link
                href="/wallets"
                onClick={onClose}
                className="font-semibold underline underline-offset-2"
              >
                {r.noWalletsLink}
              </Link>
              .
            </p>
          </div>
        )}

        {/* Judul Jadwal */}
        <div className="space-y-1.5">
          <Label htmlFor="rec-title">{r.titleLabel}</Label>
          <Input
            id="rec-title"
            type="text"
            maxLength={80}
            placeholder={
              watchedType === "income"
                ? r.titlePlaceholderIncome
                : r.titlePlaceholderExpense
            }
            aria-invalid={Boolean(form.formState.errors.title)}
            className="h-10 rounded-lg border-outline-variant"
            {...form.register("title")}
          />
          {form.formState.errors.title && (
            <p className="text-xs text-danger">
              {form.formState.errors.title.message}
            </p>
          )}
        </div>

        {/* Nominal */}
        <div className="space-y-1.5">
          <Label htmlFor="rec-amount">{r.amountLabel}</Label>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-base font-semibold text-muted-foreground">
              Rp
            </span>
            <Input
              id="rec-amount"
              type="text"
              inputMode="numeric"
              value={amountText}
              onChange={handleAmountChange}
              placeholder="0"
              aria-invalid={Boolean(form.formState.errors.amount)}
              className="h-11 rounded-xl border-outline-variant pl-11 pr-3.5 font-mono text-base font-semibold tabular-nums"
            />
          </div>
          {form.formState.errors.amount && (
            <p className="text-xs text-danger">
              {form.formState.errors.amount.message}
            </p>
          )}
        </div>

        {/* Dompet & Kategori */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <Label htmlFor="rec-wallet">{r.walletLabel}</Label>
            <Select
              value={watchedWalletId || null}
              onValueChange={(nextId) =>
                form.setValue("wallet_id", nextId ?? "", {
                  shouldValidate: true,
                })
              }
              disabled={hasNoWallets}
            >
              <SelectTrigger
                id="rec-wallet"
                aria-invalid={Boolean(form.formState.errors.wallet_id)}
                className="w-full h-10 rounded-lg border-outline-variant bg-background px-3"
              >
                <SelectValue>
                  {selectedWallet ? (
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="size-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: selectedWallet.color }}
                      />
                      <span className="truncate font-medium text-foreground">
                        {selectedWallet.name}
                        {selectedWallet.is_archived
                          ? messages.transactions.archivedSuffix
                          : ""}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      {r.selectWallet}
                    </span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent
                align="start"
                alignItemWithTrigger={false}
                className="min-w-64"
              >
                {selectableWallets.map((w) => (
                  <SelectItem key={w.id} value={w.id} className="pr-9">
                    <span className="flex w-full min-w-0 items-center justify-between gap-3">
                      <span className="flex min-w-0 flex-1 items-center gap-2">
                        <span
                          className="flex size-5 shrink-0 items-center justify-center rounded-md text-white"
                          style={{ backgroundColor: w.color }}
                        >
                          <FinanceIcon
                            name={w.icon}
                            className="size-3"
                            aria-hidden="true"
                          />
                        </span>
                        <span className="truncate">
                          {w.name}
                          {w.is_archived
                            ? messages.transactions.archivedSuffix
                            : ""}
                        </span>
                      </span>
                      <span className="shrink-0 text-right font-mono text-xs text-muted-foreground tabular-nums">
                        {formatAmount(w.balance, { compact: true })}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {form.formState.errors.wallet_id && (
              <p className="text-xs text-danger">
                {form.formState.errors.wallet_id.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="rec-category">{r.categoryLabel}</Label>
            <Select
              value={watchedCategoryId || null}
              onValueChange={(nextId) =>
                form.setValue("category_id", nextId ?? "", {
                  shouldValidate: true,
                })
              }
              disabled={hasNoCategories}
            >
              <SelectTrigger
                id="rec-category"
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
                        {selectedCategory.is_archived
                          ? messages.transactions.archivedSuffix
                          : ""}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      {r.selectCategory}
                    </span>
                  )}
                </SelectValue>
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false}>
                {selectableCategories.map((c) => (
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
                      <span className="truncate">
                        {c.name}
                        {c.is_archived
                          ? messages.transactions.archivedSuffix
                          : ""}
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasNoCategories ? (
              <p className="text-xs text-warning">
                {r.noCategoriesPrefix}{" "}
                <Link
                  href="/categories"
                  onClick={onClose}
                  className="font-semibold underline underline-offset-2"
                >
                  {r.noCategoriesLink}
                </Link>
              </p>
            ) : (
              form.formState.errors.category_id && (
                <p className="text-xs text-danger">
                  {form.formState.errors.category_id.message}
                </p>
              )
            )}
          </div>
        </div>

        {/* Frekuensi */}
        <div className="space-y-1.5">
          <Label>{r.frequencyLabel}</Label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {RECURRING_FREQUENCY_OPTIONS.map((option) => {
              const isSelected = watchedFrequency === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleFrequencySelect(option.value)}
                  className={cn(
                    "rounded-full border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer",
                    isSelected
                      ? "border-primary/40 bg-primary-container text-on-primary-container"
                      : "border-outline-variant bg-background text-muted-foreground hover:bg-surface-container hover:text-foreground"
                  )}
                >
                  {messages.enums.recurringFrequency[option.value]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tanggal Jatuh Tempo Berikutnya */}
        <div className="space-y-1.5">
          <Label htmlFor="rec-next-date">{r.nextDueDateLabel}</Label>
          <Input
            id="rec-next-date"
            type="date"
            aria-invalid={Boolean(form.formState.errors.next_due_date)}
            className="h-10 rounded-lg border-outline-variant font-mono text-sm"
            {...form.register("next_due_date")}
          />
          {form.formState.errors.next_due_date && (
            <p className="text-xs text-danger">
              {form.formState.errors.next_due_date.message}
            </p>
          )}
        </div>

        {/* Catatan Opsional */}
        <div className="space-y-1.5">
          <Label htmlFor="rec-note">
            {r.noteLabel}{" "}
            <span className="text-xs font-normal text-muted-foreground">
              {r.noteOptional}
            </span>
          </Label>
          <Input
            id="rec-note"
            type="text"
            maxLength={250}
            placeholder={r.notePlaceholder}
            aria-invalid={Boolean(form.formState.errors.note)}
            className="h-10 rounded-lg border-outline-variant"
            {...form.register("note")}
          />
          {form.formState.errors.note && (
            <p className="text-xs text-danger">
              {form.formState.errors.note.message}
            </p>
          )}
        </div>

        {/* Status Aktif */}
        <div className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container px-3.5 py-3">
          <div className="space-y-0.5">
            <Label htmlFor="rec-active" className="cursor-pointer">
              {r.activeSwitchLabel}
            </Label>
            <p className="text-xs text-muted-foreground">
              {r.activeSwitchDesc}
            </p>
          </div>
          <Switch
            id="rec-active"
            checked={watchedIsActive}
            onCheckedChange={(checked) =>
              form.setValue("is_active", Boolean(checked), {
                shouldValidate: true,
              })
            }
          />
        </div>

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
            disabled={isSubmitDisabled}
          >
            {isSubmitting && (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            )}
            {isSubmitting
              ? messages.common.saving
              : isEditing
                ? r.saveChanges
                : r.saveSchedule}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
