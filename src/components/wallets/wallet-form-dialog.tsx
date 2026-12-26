"use client";

import * as React from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2 } from "lucide-react";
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
import {
  COLOR_PALETTE,
  DEFAULT_WALLET_META_BY_TYPE,
  WALLET_ICON_OPTIONS,
  WALLET_TYPE_OPTIONS,
} from "@/lib/constants";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
} from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { createWalletSchema, type WalletFormValues } from "@/lib/validations";
import type { Wallet, WalletType } from "@/types/finance";

export interface WalletFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Dompet yang sedang diedit; kosongkan untuk mode Tambah Dompet Baru */
  wallet?: Wallet | null;
  /** Tipe awal saat membuka modal tambah dompet */
  defaultType?: WalletType;
  /** Dipanggil setelah dompet berhasil dibuat atau diperbarui */
  onSuccess?: (wallet: Wallet) => void;
}

export function WalletFormDialog({
  open,
  onOpenChange,
  wallet = null,
  defaultType = "bank",
  onSuccess,
}: WalletFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-high p-6 max-h-[90dvh] overflow-y-auto">
        {open && (
          <WalletFormBody
            key={`${wallet?.id ?? "new"}-${defaultType}`}
            wallet={wallet}
            defaultType={defaultType}
            onClose={() => onOpenChange(false)}
            onSuccess={onSuccess}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function WalletFormBody({
  wallet,
  defaultType,
  onClose,
  onSuccess,
}: {
  wallet: Wallet | null;
  defaultType: WalletType;
  onClose: () => void;
  onSuccess?: (wallet: Wallet) => void;
}) {
  const { createWallet, updateWallet } = useFinance();
  const { locale, messages } = useLanguage();
  const w = messages.wallets;
  const isEditing = Boolean(wallet);
  const schema = React.useMemo(() => createWalletSchema(locale), [locale]);

  const initialType = wallet?.type ?? defaultType;
  const initialMeta = DEFAULT_WALLET_META_BY_TYPE[initialType];
  const initialBalance = wallet?.balance ?? 0;

  const [balanceText, setBalanceText] = React.useState(() =>
    initialBalance === 0 && !wallet
      ? ""
      : formatRupiahInput(initialBalance, true)
  );
  const hasManualColorRef = React.useRef(Boolean(wallet));
  const hasManualIconRef = React.useRef(Boolean(wallet));

  const form = useForm<WalletFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: wallet?.name ?? "",
      type: initialType,
      balance: initialBalance,
      color: wallet?.color ?? initialMeta.color,
      icon: wallet?.icon ?? initialMeta.icon,
    },
  });

  const watchedName = useWatch({ control: form.control, name: "name" });
  const watchedType = useWatch({ control: form.control, name: "type" });
  const watchedBalance = useWatch({ control: form.control, name: "balance" });
  const watchedColor = useWatch({ control: form.control, name: "color" });
  const watchedIcon = useWatch({ control: form.control, name: "icon" });

  const handleTypeSelect = (nextType: WalletType) => {
    form.setValue("type", nextType, { shouldValidate: true });

    if (!isEditing) {
      const meta = DEFAULT_WALLET_META_BY_TYPE[nextType];
      if (!hasManualColorRef.current) {
        form.setValue("color", meta.color, { shouldValidate: true });
      }
      if (!hasManualIconRef.current) {
        form.setValue("icon", meta.icon, { shouldValidate: true });
      }
    }
  };

  const handleBalanceChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const rawValue = event.target.value;
    const hasNegativeSign = rawValue.includes("-");
    const formatted = formatRupiahInput(rawValue, false);
    setBalanceText(formatted);
    const parsed = parseRupiahInput(formatted);

    if (hasNegativeSign) {
      form.setValue("balance", parsed, { shouldValidate: false });
      form.setError("balance", {
        type: "manual",
        message: messages.validation.balanceMin,
      });
      return;
    }

    form.setValue("balance", parsed, { shouldValidate: true });
  };

  const onSubmit = async (values: WalletFormValues) => {
    try {
      const saved =
        isEditing && wallet
          ? await updateWallet(wallet.id, values)
          : await createWallet(values);

      toast.success(
        interpolate(isEditing ? w.toastUpdated : w.toastCreated, {
          name: saved.name,
        })
      );
      onClose();
      onSuccess?.(saved);
    } catch (err) {
      const message = err instanceof Error ? err.message : w.toastSaveError;
      toast.error(message);
    }
  };

  const isSubmitting = form.formState.isSubmitting;

  return (
    <>
        <DialogHeader className="gap-1">
          <DialogTitle className="font-display text-lg font-semibold text-foreground">
            {isEditing ? w.formEditTitle : w.formCreateTitle}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {isEditing ? w.formEditDesc : w.formCreateDesc}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          {/* Live Preview */}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container px-3.5 py-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white transition-colors"
                style={{ backgroundColor: watchedColor }}
              >
                <FinanceIcon name={watchedIcon} className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-foreground">
                  {watchedName?.trim() || w.nameFallback}
                </p>
                <p className="text-xs text-muted-foreground">
                  {messages.enums.walletType[watchedType]}
                </p>
              </div>
            </div>
            <p
              className={cn(
                "shrink-0 font-mono text-sm font-semibold tabular-nums",
                watchedBalance < 0 ? "text-danger" : "text-foreground"
              )}
            >
              {formatRupiah(watchedBalance)}
            </p>
          </div>

          {/* Pilihan Tipe Dompet */}
          <div className="space-y-1.5">
            <Label>{w.typeLabel}</Label>
            <div className="grid grid-cols-3 gap-2">
              {WALLET_TYPE_OPTIONS.map((option) => {
                const isSelected = watchedType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => handleTypeSelect(option.value)}
                    className={cn(
                      "rounded-full border px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer",
                      isSelected
                        ? "border-primary/40 bg-primary-container text-on-primary-container"
                        : "border-outline-variant bg-background text-muted-foreground hover:bg-surface-container hover:text-foreground"
                    )}
                  >
                    {messages.enums.walletType[option.value]}
                  </button>
                );
              })}
            </div>
            {form.formState.errors.type && (
              <p className="text-xs text-danger">
                {form.formState.errors.type.message}
              </p>
            )}
          </div>

          {/* Nama Dompet */}
          <div className="space-y-1.5">
            <Label htmlFor="wallet-name">{w.nameLabel}</Label>
            <Input
              id="wallet-name"
              placeholder={messages.enums.walletPlaceholder[watchedType]}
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

          {/* Saldo */}
          <div className="space-y-1.5">
            <Label htmlFor="wallet-balance">
              {isEditing ? w.currentBalance : w.initialBalanceLabel}
            </Label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-sm font-medium text-muted-foreground">
                Rp
              </span>
              <Input
                id="wallet-balance"
                type="text"
                inputMode="numeric"
                value={balanceText}
                onChange={handleBalanceChange}
                placeholder="0"
                aria-invalid={Boolean(form.formState.errors.balance)}
                className="rounded-lg border-outline-variant pl-10 font-mono tabular-nums"
              />
            </div>
            {isEditing ? (
              <p className="text-xs text-muted-foreground">
                {w.editBalanceHint}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                {w.createBalanceHint}
              </p>
            )}
            {form.formState.errors.balance && (
              <p className="text-xs text-danger">
                {form.formState.errors.balance.message}
              </p>
            )}
          </div>

          {/* Pemilih Warna */}
          <div className="space-y-1.5">
            <Label>{w.colorLabel}</Label>
            <div className="flex flex-wrap gap-2">
              {COLOR_PALETTE.map((swatch) => {
                const isSelected =
                  watchedColor.toLowerCase() === swatch.value.toLowerCase();
                return (
                  <button
                    key={swatch.value}
                    type="button"
                    title={swatch.label}
                    aria-label={interpolate(w.chooseColorAria, {
                      label: swatch.label,
                    })}
                    aria-pressed={isSelected}
                    onClick={() => {
                      hasManualColorRef.current = true;
                      form.setValue("color", swatch.value, {
                        shouldValidate: true,
                      });
                    }}
                    className={cn(
                      "flex size-7 items-center justify-center rounded-full transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer",
                      isSelected &&
                        "ring-2 ring-foreground ring-offset-2 ring-offset-card dark:ring-offset-surface-container-high"
                    )}
                    style={{ backgroundColor: swatch.value }}
                  >
                    {isSelected && (
                      <Check className="size-3.5 text-white" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Pemilih Ikon */}
          <div className="space-y-1.5">
            <Label>{w.iconLabel}</Label>
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 rounded-xl border border-outline-variant p-2">
              {WALLET_ICON_OPTIONS.map((item) => {
                const isSelected = watchedIcon === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    title={item.label}
                    aria-label={interpolate(w.chooseIconAria, {
                      label: item.label,
                    })}
                    aria-pressed={isSelected}
                    onClick={() => {
                      hasManualIconRef.current = true;
                      form.setValue("icon", item.value, {
                        shouldValidate: true,
                      });
                    }}
                    className={cn(
                      "flex h-9 items-center justify-center rounded-lg border transition-colors cursor-pointer",
                      isSelected
                        ? "border-primary bg-primary/10 text-primary"
                        : "border-transparent text-muted-foreground hover:bg-surface-container hover:text-foreground"
                    )}
                  >
                    <FinanceIcon
                      name={item.value}
                      className="size-4"
                      aria-hidden="true"
                    />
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
              onClick={onClose}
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
                  ? w.saveChanges
                  : w.saveWallet}
            </Button>
          </DialogFooter>
        </form>
    </>
  );
}
