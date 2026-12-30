"use client";

import * as React from "react";
import Link from "next/link";
import { subDays } from "date-fns";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  AlertTriangle,
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  Loader2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { motion } from "motion/react";

import { SNAPPY_SPRING } from "@/components/motion/motion-primitives";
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
import { TransactionScanDialog } from "@/components/transactions/transaction-scan-dialog";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { useFormatRupiah } from "@/components/shared/use-balance-visibility";
import {
  formatDateISO,
  formatRupiahInput,
  parseRupiahInput,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import {
  createTransactionSchema,
  type TransactionFormValues,
} from "@/lib/validations";
import type {
  ScannedFieldKey,
  ScannedTransactionResult,
} from "@/lib/scan-transaction";
import type { Category, Transaction, TransactionType, Wallet } from "@/types/finance";

export interface TransactionFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Transaksi yang sedang diedit; kosongkan untuk mode Tambah Transaksi Baru */
  transaction?: Transaction | null;
  /** Tipe awal saat membuka modal tambah transaksi */
  defaultType?: TransactionType;
  /** Dompet awal saat membuka modal tambah transaksi */
  defaultWalletId?: string;
  /** Tanggal awal (YYYY-MM-DD) saat membuka modal tambah transaksi */
  defaultDate?: string;
  /** Dipanggil setelah transaksi berhasil disimpan */
  onSuccess?: (transaction: Transaction) => void;
}

const TYPE_TABS: {
  value: TransactionType;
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
  {
    value: "transfer",
    label: "Transfer",
    icon: ArrowLeftRight,
    activeClass:
      "bg-tertiary-container text-on-tertiary-container border-tertiary/30",
  },
];

interface FormDraftState {
  values: TransactionFormValues;
  scanSource: "gemini" | "demo_preset" | null;
  fieldsToReview: ScannedFieldKey[];
}

export function TransactionFormDialog({
  open,
  onOpenChange,
  transaction = null,
  defaultType = "expense",
  defaultWalletId,
  defaultDate,
  onSuccess,
}: TransactionFormDialogProps) {
  const { wallets, categories } = useFinance();
  const { messages } = useLanguage();
  const isEditing = Boolean(transaction);

  const [scanDialogOpen, setScanDialogOpen] = React.useState(false);
  const [draftState, setDraftState] = React.useState<FormDraftState | null>(
    null
  );
  const [pendingScanResult, setPendingScanResult] =
    React.useState<ScannedTransactionResult | null>(null);
  const [scanVersion, setScanVersion] = React.useState(0);

  const resetScanFlow = React.useCallback(() => {
    setScanDialogOpen(false);
    setDraftState(null);
    setPendingScanResult(null);
  }, []);

  const handleCloseAll = React.useCallback(() => {
    resetScanFlow();
    onOpenChange(false);
  }, [resetScanFlow, onOpenChange]);

  const handleFormDialogOpenChange = React.useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        // Jangan tutup seluruh alur jika dialog form sedang disembunyikan demi Modal Scan
        if (scanDialogOpen) return;
        resetScanFlow();
        onOpenChange(false);
        return;
      }
      onOpenChange(true);
    },
    [scanDialogOpen, resetScanFlow, onOpenChange]
  );

  const handleOpenScan = React.useCallback((draft: FormDraftState) => {
    setDraftState(draft);
    setPendingScanResult(null);
    setScanDialogOpen(true);
  }, []);

  const handleScanDialogOpenChange = React.useCallback((nextOpen: boolean) => {
    setScanDialogOpen(nextOpen);
  }, []);

  const handleApplyScanResult = React.useCallback(
    (result: ScannedTransactionResult) => {
      setPendingScanResult(result);
      setScanVersion((v) => v + 1);
      setScanDialogOpen(false);
      toast.success(messages.transactions.scanToastFilled);
    },
    [messages.transactions.scanToastFilled]
  );

  const isFormDialogOpen = open && !scanDialogOpen;
  const isScanDialogOpen = open && !isEditing && scanDialogOpen;

  return (
    <>
      <Dialog open={isFormDialogOpen} onOpenChange={handleFormDialogOpenChange}>
        <DialogContent className="sm:max-w-lg rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-high p-6 max-h-[90dvh] overflow-y-auto">
          {isFormDialogOpen && (
            <TransactionFormBody
              key={`${transaction?.id ?? "new"}-${defaultType}-${defaultWalletId ?? ""}-${scanVersion}`}
              transaction={transaction}
              defaultType={defaultType}
              defaultWalletId={defaultWalletId}
              defaultDate={defaultDate}
              draftState={draftState}
              scanResult={pendingScanResult}
              onOpenScan={handleOpenScan}
              onClose={handleCloseAll}
              onSuccess={onSuccess}
            />
          )}
        </DialogContent>
      </Dialog>

      {!isEditing && (
        <TransactionScanDialog
          open={isScanDialogOpen}
          onOpenChange={handleScanDialogOpenChange}
          wallets={wallets}
          categories={categories}
          onApplyScanResult={handleApplyScanResult}
        />
      )}
    </>
  );
}

function TransactionFormBody({
  transaction,
  defaultType,
  defaultWalletId,
  defaultDate,
  draftState,
  scanResult,
  onOpenScan,
  onClose,
  onSuccess,
}: {
  transaction: Transaction | null;
  defaultType: TransactionType;
  defaultWalletId?: string;
  defaultDate?: string;
  draftState: FormDraftState | null;
  scanResult: ScannedTransactionResult | null;
  onOpenScan: (draft: FormDraftState) => void;
  onClose: () => void;
  onSuccess?: (transaction: Transaction) => void;
}) {
  const { wallets, categories, createTransaction, updateTransaction } =
    useFinance();
  const { locale, messages } = useLanguage();
  const t = messages.transactions;
  const { formatAmount } = useFormatRupiah();

  const schema = React.useMemo(() => createTransactionSchema(locale), [locale]);
  const notePlaceholders: Record<TransactionType, string> = {
    expense: t.notePlaceholderExpense,
    income: t.notePlaceholderIncome,
    transfer: t.notePlaceholderTransfer,
  };

  const isEditing = Boolean(transaction);

  const todayISO = React.useMemo(() => formatDateISO(new Date()), []);
  const yesterdayISO = React.useMemo(
    () => formatDateISO(subDays(new Date(), 1)),
    []
  );

  // Dompet aktif + dompet arsip yang direferensikan oleh transaksi saat mode edit
  const selectableWallets = React.useMemo(() => {
    const active = wallets.filter((w) => !w.is_archived);
    if (!transaction) return active;

    const extras: Wallet[] = [];
    for (const id of [transaction.wallet_id, transaction.to_wallet_id]) {
      if (!id) continue;
      if (!active.some((w) => w.id === id)) {
        const archived = wallets.find((w) => w.id === id);
        if (archived && !extras.some((e) => e.id === archived.id)) {
          extras.push(archived);
        }
      }
    }
    return [...active, ...extras];
  }, [wallets, transaction]);

  // Hitung nilai awal secara sinkron dari mode edit, hasil scan baru, atau draft sebelum membuka Modal Scan
  const resolvedInitialState = React.useMemo(() => {
    const baseWalletId =
      transaction?.wallet_id ||
      (defaultWalletId &&
      selectableWallets.some((w) => w.id === defaultWalletId)
        ? defaultWalletId
        : (selectableWallets[0]?.id ?? ""));

    if (!transaction && scanResult) {
      const nextReview = new Set<ScannedFieldKey>(scanResult.fields_to_review);
      let targetType: TransactionType = scanResult.type;
      if (targetType === "transfer" && selectableWallets.length < 2) {
        targetType = "expense";
        nextReview.add("type");
      }

      let resolvedWalletId =
        draftState?.values.wallet_id || baseWalletId || "";
      if (
        scanResult.wallet_id &&
        selectableWallets.some((w) => w.id === scanResult.wallet_id)
      ) {
        resolvedWalletId = scanResult.wallet_id;
      } else {
        nextReview.add("wallet_id");
      }

      let resolvedToWalletId: string | null = null;
      let resolvedCategoryId: string | null = null;

      if (targetType === "transfer") {
        nextReview.delete("category_id");
        if (
          scanResult.to_wallet_id &&
          scanResult.to_wallet_id !== resolvedWalletId &&
          selectableWallets.some((w) => w.id === scanResult.to_wallet_id)
        ) {
          resolvedToWalletId = scanResult.to_wallet_id;
        } else {
          const alternative = selectableWallets.find(
            (w) => w.id !== resolvedWalletId
          );
          resolvedToWalletId = alternative?.id ?? null;
          nextReview.add("to_wallet_id");
        }
      } else {
        nextReview.delete("to_wallet_id");
        const matchedCategory = scanResult.category_id
          ? categories.find(
              (c) =>
                c.id === scanResult.category_id &&
                !c.is_archived &&
                c.type === targetType
            )
          : undefined;
        if (matchedCategory) {
          resolvedCategoryId = matchedCategory.id;
        } else {
          resolvedCategoryId = "";
          nextReview.add("category_id");
        }
      }

      const resolvedDate =
        scanResult.date ?? draftState?.values.date ?? defaultDate ?? todayISO;
      if (!scanResult.date) {
        nextReview.add("date");
      }

      return {
        values: {
          type: targetType,
          amount: scanResult.amount,
          wallet_id: resolvedWalletId,
          to_wallet_id: resolvedToWalletId,
          category_id: resolvedCategoryId,
          date: resolvedDate,
          note: scanResult.note ?? "",
        } satisfies TransactionFormValues,
        amountText: formatRupiahInput(scanResult.amount, false),
        scanSource: scanResult.source as "gemini" | "demo_preset" | null,
        fieldsToReview: Array.from(nextReview),
      };
    }

    if (!transaction && draftState) {
      return {
        values: draftState.values,
        amountText:
          draftState.values.amount > 0
            ? formatRupiahInput(draftState.values.amount, false)
            : "",
        scanSource: draftState.scanSource,
        fieldsToReview: draftState.fieldsToReview,
      };
    }

    const baseType: TransactionType = transaction?.type ?? defaultType;
    const baseToWalletId =
      transaction?.type === "transfer"
        ? (transaction.to_wallet_id ?? null)
        : baseType === "transfer"
          ? (selectableWallets.find((w) => w.id !== baseWalletId)?.id ?? null)
          : null;

    return {
      values: {
        type: baseType,
        amount: transaction?.amount ?? 0,
        wallet_id: baseWalletId,
        to_wallet_id: baseToWalletId,
        category_id:
          baseType === "transfer" ? null : (transaction?.category_id ?? ""),
        date: transaction?.date ?? defaultDate ?? todayISO,
        note: transaction?.note ?? "",
      } satisfies TransactionFormValues,
      amountText: transaction ? formatRupiahInput(transaction.amount, false) : "",
      scanSource: null as "gemini" | "demo_preset" | null,
      fieldsToReview: [] as ScannedFieldKey[],
    };
  }, [
    transaction,
    defaultType,
    defaultWalletId,
    defaultDate,
    todayISO,
    selectableWallets,
    categories,
    scanResult,
    draftState,
  ]);

  const [amountText, setAmountText] = React.useState(
    () => resolvedInitialState.amountText
  );
  const [scanSource, setScanSource] = React.useState<
    "gemini" | "demo_preset" | null
  >(() => resolvedInitialState.scanSource);
  const [fieldsToReview, setFieldsToReview] = React.useState<
    Set<ScannedFieldKey>
  >(() => new Set(resolvedInitialState.fieldsToReview));

  const clearFieldReview = React.useCallback((field: ScannedFieldKey) => {
    setFieldsToReview((prev) => {
      if (!prev.has(field)) return prev;
      const next = new Set(prev);
      next.delete(field);
      return next;
    });
  }, []);

  const form = useForm<TransactionFormValues>({
    resolver: zodResolver(schema),
    defaultValues: resolvedInitialState.values,
  });

  const watchedType = useWatch({ control: form.control, name: "type" });
  const watchedAmount = useWatch({ control: form.control, name: "amount" });
  const watchedWalletId = useWatch({ control: form.control, name: "wallet_id" });
  const watchedToWalletId = useWatch({
    control: form.control,
    name: "to_wallet_id",
  });
  const watchedCategoryId = useWatch({
    control: form.control,
    name: "category_id",
  });
  const watchedDate = useWatch({ control: form.control, name: "date" });

  // Kategori aktif sesuai tipe + kategori arsip jika transaksi lama memakainya
  const selectableCategories = React.useMemo(() => {
    if (watchedType === "transfer") return [];
    const active = categories.filter(
      (c) => !c.is_archived && c.type === watchedType
    );

    if (transaction?.category_id) {
      const existing = categories.find(
        (c) => c.id === transaction.category_id && c.type === watchedType
      );
      if (existing && !active.some((c) => c.id === existing.id)) {
        return [...active, existing];
      }
    }

    return active;
  }, [categories, watchedType, transaction]);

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

  const selectedSourceWallet = watchedWalletId
    ? walletMap.get(watchedWalletId)
    : undefined;
  const selectedTargetWallet = watchedToWalletId
    ? walletMap.get(watchedToWalletId)
    : undefined;
  const selectedCategory = watchedCategoryId
    ? categoryMap.get(watchedCategoryId)
    : undefined;

  const isTransfer = watchedType === "transfer";
  const isOutgoing = watchedType === "expense" || isTransfer;
  const hasNoWallets = selectableWallets.length === 0;
  const cannotTransfer = isTransfer && selectableWallets.length < 2;
  const hasNoCategories = !isTransfer && selectableCategories.length === 0;

  // Hitung saldo tersedia (pada mode edit, kembalikan dulu efek transaksi lama pada dompet asal)
  const availableSourceBalance = React.useMemo(() => {
    if (!selectedSourceWallet) return null;
    let available = selectedSourceWallet.balance;

    if (transaction) {
      if (
        (transaction.type === "expense" || transaction.type === "transfer") &&
        transaction.wallet_id === selectedSourceWallet.id
      ) {
        available += transaction.amount;
      } else if (
        transaction.type === "income" &&
        transaction.wallet_id === selectedSourceWallet.id
      ) {
        available -= transaction.amount;
      } else if (
        transaction.type === "transfer" &&
        transaction.to_wallet_id === selectedSourceWallet.id
      ) {
        available -= transaction.amount;
      }
    }

    return available;
  }, [selectedSourceWallet, transaction]);

  const projectedBalance =
    isOutgoing &&
    availableSourceBalance !== null &&
    Number.isFinite(watchedAmount) &&
    watchedAmount > 0
      ? availableSourceBalance - watchedAmount
      : null;

  const isNegativeBalanceWarning =
    projectedBalance !== null && projectedBalance < 0;

  const handleTypeSelect = (nextType: TransactionType) => {
    clearFieldReview("type");
    if (nextType === watchedType) return;
    form.setValue("type", nextType, { shouldValidate: false });
    form.clearErrors(["category_id", "to_wallet_id"]);

    if (nextType === "transfer") {
      form.setValue("category_id", null, { shouldValidate: false });
      const currentTo = form.getValues("to_wallet_id");
      const currentFrom = form.getValues("wallet_id");
      if (!currentTo || currentTo === currentFrom) {
        const alternative = selectableWallets.find((w) => w.id !== currentFrom);
        form.setValue("to_wallet_id", alternative?.id ?? null, {
          shouldValidate: false,
        });
      }
    } else {
      form.setValue("to_wallet_id", null, { shouldValidate: false });
      const currentCatId = form.getValues("category_id");
      const currentCat = currentCatId
        ? categories.find((c) => c.id === currentCatId)
        : undefined;
      if (!currentCat || currentCat.type !== nextType) {
        form.setValue("category_id", "", { shouldValidate: false });
      }
    }
  };

  const handleAmountChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    clearFieldReview("amount");
    const formatted = formatRupiahInput(event.target.value, false);
    setAmountText(formatted);
    const parsed = parseRupiahInput(formatted);
    form.setValue("amount", parsed, { shouldValidate: true });
  };

  const handleSourceWalletChange = (nextId: string | null) => {
    clearFieldReview("wallet_id");
    const value = nextId ?? "";
    form.setValue("wallet_id", value, { shouldValidate: true });
    if (isTransfer && value && form.getValues("to_wallet_id") === value) {
      const other = selectableWallets.find((w) => w.id !== value);
      if (other) {
        form.setValue("to_wallet_id", other.id, { shouldValidate: true });
      }
    }
  };

  const handleTriggerScan = () => {
    onOpenScan({
      values: form.getValues(),
      scanSource,
      fieldsToReview: Array.from(fieldsToReview),
    });
  };

  const onSubmit = async (values: TransactionFormValues) => {
    try {
      const payload = {
        type: values.type,
        amount: values.amount,
        wallet_id: values.wallet_id,
        to_wallet_id:
          values.type === "transfer" ? (values.to_wallet_id ?? null) : null,
        category_id:
          values.type === "transfer" ? null : (values.category_id ?? null),
        date: values.date,
        note: values.note?.trim() ? values.note.trim() : null,
      };

      const saved =
        isEditing && transaction
          ? await updateTransaction(transaction.id, payload)
          : await createTransaction(payload);

      toast.success(
        isEditing
          ? t.toastUpdated
          : values.type === "transfer"
            ? t.toastTransferCreated
            : t.toastCreated
      );
      onClose();
      onSuccess?.(saved);
    } catch (err) {
      const message = err instanceof Error ? err.message : t.toastSaveError;
      toast.error(message);
    }
  };

  const isSubmitting = form.formState.isSubmitting;
  const isSubmitDisabled =
    isSubmitting || hasNoWallets || cannotTransfer || hasNoCategories;

  const renderReviewBadge = (field: ScannedFieldKey) => {
    if (!fieldsToReview.has(field)) return null;
    return (
      <span className="inline-flex items-center rounded-full bg-warning-container/80 px-2 py-0.5 text-[11px] font-semibold text-on-warning-container">
        {t.scanFieldNeedsReview}
      </span>
    );
  };

  const dateRegister = form.register("date", {
    onChange: () => clearFieldReview("date"),
  });
  const noteRegister = form.register("note", {
    onChange: () => clearFieldReview("note"),
  });

  return (
    <>
      <DialogHeader className="gap-1">
        <DialogTitle className="font-display text-lg font-semibold text-foreground">
          {isEditing ? t.formEditTitle : t.formCreateTitle}
        </DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          {isEditing ? t.formEditDesc : t.formCreateDesc}
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3.5">
        {/* Tombol Scan Struk / Screenshot & banner hasil scan (khusus mode tambah baru) */}
        {!isEditing && (
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={handleTriggerScan}
                disabled={hasNoWallets}
                aria-label={t.scanTriggerAria}
                className="h-10 sm:h-9 rounded-full border-outline-variant bg-surface-container-low dark:bg-surface-container px-4 text-xs sm:text-sm font-semibold text-foreground hover:border-primary/45 hover:bg-surface-container-high cursor-pointer"
              >
                <Camera
                  className="size-4 text-primary"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                {t.scanTriggerButton}
              </Button>
              {scanSource === "demo_preset" && (
                <span className="inline-flex items-center rounded-full border border-secondary/35 bg-secondary-container/50 px-2.5 py-0.5 text-[11px] font-semibold text-on-secondary-container">
                  {t.scanBannerDemoBadge}
                </span>
              )}
            </div>

            {scanSource !== null && (
              <div
                role="status"
                className={cn(
                  "rounded-xl border px-3 py-2 text-xs flex items-center justify-between gap-2",
                  fieldsToReview.size > 0
                    ? "border-warning/35 bg-warning-container/70 text-on-warning-container"
                    : "border-secondary/35 bg-secondary-container/60 text-on-secondary-container"
                )}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {fieldsToReview.size > 0 ? (
                    <AlertTriangle
                      className="size-4 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <CheckCircle2
                      className="size-4 shrink-0"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                  <p className="leading-snug font-medium">
                    {fieldsToReview.size > 0
                      ? t.scanBannerPartial
                      : t.scanBannerSuccess}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setScanSource(null);
                    setFieldsToReview(new Set());
                  }}
                  aria-label={t.scanBannerDismissAria}
                  className="shrink-0 rounded-md p-1 opacity-75 hover:opacity-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>
        )}
        {/* Pemilih Tipe Transaksi */}
        <div
          role="tablist"
          aria-label={t.formTypeTabsAria}
          className="grid grid-cols-3 gap-2"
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
                  "relative flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                  isActive
                    ? "border-transparent"
                    : "border-outline-variant bg-surface-container-low text-muted-foreground hover:bg-surface-container-high hover:text-foreground"
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId="tx-form-type-pill"
                    aria-hidden="true"
                    transition={SNAPPY_SPRING}
                    className={cn("absolute inset-0 rounded-full border", tab.activeClass)}
                  />
                )}
                <Icon
                  className={cn(
                    "relative z-10 size-3.5 shrink-0",
                    isActive && tab.value === "expense" && "text-on-danger-container",
                    isActive && tab.value === "income" && "text-on-income-container",
                    isActive && tab.value === "transfer" && "text-on-tertiary-container"
                  )}
                  strokeWidth={1.75}
                />
                <span
                  className={cn(
                    "relative z-10",
                    isActive && tab.value === "expense" && "text-on-danger-container",
                    isActive && tab.value === "income" && "text-on-income-container",
                    isActive && tab.value === "transfer" && "text-on-tertiary-container"
                  )}
                >
                  {messages.enums.transactionType[tab.value]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Peringatan jika dompet tidak mencukupi */}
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
              {t.noWalletsPrefix}{" "}
              <Link
                href="/wallets"
                onClick={onClose}
                className="font-semibold underline underline-offset-2"
              >
                {t.noWalletsLink}
              </Link>{" "}
              {t.noWalletsSuffix}
            </p>
          </div>
        )}

        {!hasNoWallets && cannotTransfer && (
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
              {t.cannotTransferPrefix}{" "}
              <Link
                href="/wallets"
                onClick={onClose}
                className="font-semibold underline underline-offset-2"
              >
                {t.cannotTransferLink}
              </Link>
              .
            </p>
          </div>
        )}

        {/* Nominal Rupiah */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="tx-amount">{t.amountLabel}</Label>
              {renderReviewBadge("amount")}
            </div>
            {isOutgoing && selectedSourceWallet && availableSourceBalance !== null && (
              <span className="text-[11px] text-muted-foreground tabular-nums">
                {t.availableBalance}{" "}
                <span
                  className={cn(
                    "font-mono font-medium",
                    availableSourceBalance < 0
                      ? "text-danger"
                      : "text-foreground"
                  )}
                >
                  {formatAmount(availableSourceBalance)}
                </span>
              </span>
            )}
          </div>
          <div className="relative">
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-base font-semibold text-muted-foreground">
              Rp
            </span>
            <Input
              id="tx-amount"
              type="text"
              inputMode="numeric"
              autoFocus={!isEditing}
              value={amountText}
              onChange={handleAmountChange}
              placeholder="0"
              aria-invalid={Boolean(form.formState.errors.amount)}
              className={cn(
                "h-12 rounded-xl border-outline-variant pl-11 pr-3.5 font-mono text-lg font-semibold tabular-nums",
                fieldsToReview.has("amount") && "border-warning/70 ring-1 ring-warning/35"
              )}
            />
          </div>
          {form.formState.errors.amount && (
            <p className="text-xs text-danger">
              {form.formState.errors.amount.message}
            </p>
          )}
          {isNegativeBalanceWarning &&
            projectedBalance !== null &&
            selectedSourceWallet && (
              <div
                role="status"
                className="rounded-xl border border-warning/35 bg-warning-container/70 px-3 py-2 text-xs text-on-warning-container flex items-start gap-2"
              >
                <AlertTriangle
                  className="size-3.5 shrink-0 mt-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  {t.overBalancePrefix}{" "}
                  <span className="font-semibold">
                    {selectedSourceWallet.name}
                  </span>
                  {t.overBalanceMiddle}{" "}
                  <span className="font-mono font-semibold tabular-nums">
                    {formatAmount(projectedBalance)}
                  </span>
                  {t.overBalanceSuffix}
                </p>
              </div>
            )}
        </div>

        {/* Dompet Asal / Dompet Utama */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="tx-wallet">
                {isTransfer ? t.sourceWalletFallback : t.walletLabel}
              </Label>
              {renderReviewBadge("wallet_id")}
            </div>
            <Select
              value={watchedWalletId || null}
              onValueChange={handleSourceWalletChange}
              disabled={hasNoWallets}
            >
              <SelectTrigger
                id="tx-wallet"
                aria-invalid={Boolean(form.formState.errors.wallet_id)}
                className={cn(
                  "w-full h-10 rounded-lg border-outline-variant bg-background px-3",
                  fieldsToReview.has("wallet_id") && "border-warning/70 ring-1 ring-warning/35"
                )}
              >
                <SelectValue>
                  {selectedSourceWallet ? (
                    <span className="flex items-center gap-2 min-w-0">
                      <span
                        className="size-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: selectedSourceWallet.color }}
                      />
                      <span className="truncate font-medium text-foreground">
                        {selectedSourceWallet.name}
                        {selectedSourceWallet.is_archived ? t.archivedSuffix : ""}
                      </span>
                    </span>
                  ) : (
                    <span className="text-muted-foreground">
                      {t.selectWallet}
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
                          {w.is_archived ? t.archivedSuffix : ""}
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

          {/* Dompet Tujuan (Transfer) ATAU Kategori (Income / Expense) */}
          {isTransfer ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="tx-to-wallet">{t.targetWalletFallback}</Label>
                {renderReviewBadge("to_wallet_id")}
              </div>
              <Select
                value={watchedToWalletId || null}
                onValueChange={(nextId) => {
                  clearFieldReview("to_wallet_id");
                  form.setValue("to_wallet_id", nextId ?? null, {
                    shouldValidate: true,
                  });
                }}
                disabled={cannotTransfer}
              >
                <SelectTrigger
                  id="tx-to-wallet"
                  aria-invalid={Boolean(form.formState.errors.to_wallet_id)}
                  className={cn(
                    "w-full h-10 rounded-lg border-outline-variant bg-background px-3",
                    fieldsToReview.has("to_wallet_id") &&
                      "border-warning/70 ring-1 ring-warning/35"
                  )}
                >
                  <SelectValue>
                    {selectedTargetWallet ? (
                      <span className="flex items-center gap-2 min-w-0">
                        <span
                          className="size-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: selectedTargetWallet.color }}
                        />
                        <span className="truncate font-medium text-foreground">
                          {selectedTargetWallet.name}
                          {selectedTargetWallet.is_archived
                            ? t.archivedSuffix
                            : ""}
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        {t.selectTargetWallet}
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
                    <SelectItem
                      key={w.id}
                      value={w.id}
                      disabled={w.id === watchedWalletId}
                      className="pr-9"
                    >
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
                            {w.is_archived ? " (Arsip)" : ""}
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
              {form.formState.errors.to_wallet_id && (
                <p className="text-xs text-danger">
                  {form.formState.errors.to_wallet_id.message}
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="tx-category">{t.categoryLabel}</Label>
                {renderReviewBadge("category_id")}
              </div>
              <Select
                value={watchedCategoryId || null}
                onValueChange={(nextId) => {
                  clearFieldReview("category_id");
                  form.setValue("category_id", nextId ?? "", {
                    shouldValidate: true,
                  });
                }}
                disabled={hasNoCategories}
              >
                <SelectTrigger
                  id="tx-category"
                  aria-invalid={Boolean(form.formState.errors.category_id)}
                  className={cn(
                    "w-full h-10 rounded-lg border-outline-variant bg-background px-3",
                    fieldsToReview.has("category_id") &&
                      "border-warning/70 ring-1 ring-warning/35"
                  )}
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
                          {selectedCategory.is_archived ? t.archivedSuffix : ""}
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted-foreground">
                        {t.selectCategory}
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
                          {c.is_archived ? t.archivedSuffix : ""}
                        </span>
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {hasNoCategories ? (
                <p className="text-xs text-warning">
                  {t.noCategoriesPrefix}{" "}
                  <Link
                    href="/categories"
                    onClick={onClose}
                    className="font-semibold underline underline-offset-2"
                  >
                    {t.noCategoriesLink}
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
          )}
        </div>

        {/* Info singkat Transfer Netral */}
        {isTransfer && (
          <p className="text-xs text-muted-foreground rounded-xl bg-surface-container-low dark:bg-surface-container px-3 py-2">
            {t.transferNeutralInfo}
          </p>
        )}

        {/* Tanggal + Pintasan Hari Ini / Kemarin */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Label htmlFor="tx-date">{t.dateLabel}</Label>
              {renderReviewBadge("date")}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  clearFieldReview("date");
                  form.setValue("date", todayISO, { shouldValidate: true });
                }}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer",
                  watchedDate === todayISO
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-outline-variant text-muted-foreground hover:text-foreground"
                )}
              >
                {messages.date.today}
              </button>
              <button
                type="button"
                onClick={() => {
                  clearFieldReview("date");
                  form.setValue("date", yesterdayISO, { shouldValidate: true });
                }}
                className={cn(
                  "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors cursor-pointer",
                  watchedDate === yesterdayISO
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-outline-variant text-muted-foreground hover:text-foreground"
                )}
              >
                {messages.date.yesterday}
              </button>
            </div>
          </div>
          <Input
            id="tx-date"
            type="date"
            aria-invalid={Boolean(form.formState.errors.date)}
            className={cn(
              "h-10 rounded-lg border-outline-variant font-mono text-sm",
              fieldsToReview.has("date") && "border-warning/70 ring-1 ring-warning/35"
            )}
            {...dateRegister}
          />
          {form.formState.errors.date && (
            <p className="text-xs text-danger">
              {form.formState.errors.date.message}
            </p>
          )}
        </div>

        {/* Catatan Opsional */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="tx-note">
              {t.noteLabel}{" "}
              <span className="text-xs font-normal text-muted-foreground">
                {t.noteOptional}
              </span>
            </Label>
            {renderReviewBadge("note")}
          </div>
          <Input
            id="tx-note"
            type="text"
            maxLength={250}
            placeholder={notePlaceholders[watchedType]}
            aria-invalid={Boolean(form.formState.errors.note)}
            className={cn(
              "h-10 rounded-lg border-outline-variant",
              fieldsToReview.has("note") && "border-warning/70 ring-1 ring-warning/35"
            )}
            {...noteRegister}
          />
          {form.formState.errors.note && (
            <p className="text-xs text-danger">
              {form.formState.errors.note.message}
            </p>
          )}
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
                ? t.saveChanges
                : t.saveTransaction}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
