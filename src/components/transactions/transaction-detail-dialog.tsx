"use client";

import * as React from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  FileText,
  Repeat,
  Tag,
  Wallet as WalletIcon,
} from "lucide-react";

import { FinanceIcon } from "@/components/categories/category-icon";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { formatDateLong, formatRupiah } from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  Category,
  RecurringSchedule,
  Transaction,
  Wallet,
} from "@/types/finance";

export interface TransactionDetailDialogProps {
  transaction: Transaction | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  walletMap: Map<string, Wallet>;
  categoryMap: Map<string, Category>;
  recurringMap?: Map<string, RecurringSchedule>;
}

/**
 * Modal detail baca-saja untuk transaksi.
 * Sesuai docs/DESIGN.md (Info / read-only detail): hanya memakai showCloseButton={true} (×)
 * tanpa tombol footer "Tutup" yang redundan.
 */
export function TransactionDetailDialog({
  transaction,
  open,
  onOpenChange,
  walletMap,
  categoryMap,
  recurringMap,
}: TransactionDetailDialogProps) {
  if (!transaction) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent
          showCloseButton={true}
          className="sm:max-w-md rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-high p-6"
        >
          <DialogHeader>
            <DialogTitle>Detail Transaksi</DialogTitle>
            <DialogDescription>Data transaksi tidak tersedia.</DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    );
  }

  const isTransfer = transaction.type === "transfer";
  const isIncome = transaction.type === "income";

  const sourceWallet = walletMap.get(transaction.wallet_id);
  const targetWallet = transaction.to_wallet_id
    ? walletMap.get(transaction.to_wallet_id)
    : undefined;
  const category = transaction.category_id
    ? categoryMap.get(transaction.category_id)
    : undefined;
  const recurring = transaction.recurring_id
    ? recurringMap?.get(transaction.recurring_id)
    : undefined;

  const typeLabel = isTransfer
    ? "Transfer"
    : isIncome
      ? "Pemasukan"
      : "Pengeluaran";

  const headingTitle = isTransfer
    ? "Transfer Antar Dompet"
    : category?.name ?? "Tanpa Kategori";

  const formattedAmount = isTransfer
    ? formatRupiah(transaction.amount)
    : isIncome
      ? formatRupiah(transaction.amount, { showSign: true })
      : `-${formatRupiah(transaction.amount)}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={true}
        className="sm:max-w-md rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-high p-6 gap-5"
      >
        <DialogHeader className="gap-3 text-left pr-6">
          <div className="flex items-center gap-3">
            {isTransfer ? (
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-tertiary-container text-on-tertiary-container">
                <ArrowLeftRight
                  className="size-5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
            ) : isIncome ? (
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-income-container text-on-income-container">
                <FinanceIcon
                  name={category?.icon ?? "briefcase"}
                  className="size-5"
                  aria-hidden="true"
                />
              </span>
            ) : (
              <span
                className="flex size-11 shrink-0 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: category?.color ?? "#6E655F" }}
              >
                <FinanceIcon
                  name={category?.icon ?? "tag"}
                  className="size-5"
                  aria-hidden="true"
                />
              </span>
            )}

            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  className={cn(
                    "rounded-full border-0 text-[11px] font-semibold gap-1",
                    isTransfer
                      ? "bg-tertiary-container text-on-tertiary-container"
                      : isIncome
                        ? "bg-income-container text-on-income-container"
                        : "bg-danger-container text-on-danger-container"
                  )}
                >
                  {isTransfer ? (
                    <ArrowLeftRight className="size-3" strokeWidth={2} aria-hidden="true" />
                  ) : isIncome ? (
                    <ArrowDownLeft className="size-3" strokeWidth={2} aria-hidden="true" />
                  ) : (
                    <ArrowUpRight className="size-3" strokeWidth={2} aria-hidden="true" />
                  )}
                  <span>{typeLabel}</span>
                </Badge>

                {transaction.recurring_id && (
                  <Badge
                    variant="secondary"
                    className="rounded-full text-[11px] font-medium gap-1"
                  >
                    <Repeat className="size-3" strokeWidth={1.75} aria-hidden="true" />
                    <span>Jadwal Rutin</span>
                  </Badge>
                )}
              </div>

              <DialogTitle className="font-display text-lg font-semibold leading-snug text-foreground truncate mt-1">
                {headingTitle}
              </DialogTitle>
            </div>
          </div>

          <DialogDescription className="sr-only">
            Rincian informasi transaksi {headingTitle} sebesar {formattedAmount}.
          </DialogDescription>
        </DialogHeader>

        {/* Blok Nominal Utama */}
        <div className="rounded-xl border border-outline-variant/80 bg-surface-container-low dark:bg-surface-container px-4 py-3.5 flex flex-col gap-0.5">
          <span className="text-xs font-medium text-muted-foreground">
            Nominal
          </span>
          <p
            className={cn(
              "font-mono text-2xl sm:text-3xl font-semibold tabular-nums tracking-tight",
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

        {/* Rincian Metadata */}
        <dl className="rounded-xl border border-outline-variant/80 bg-surface-container-lowest dark:bg-surface-container/60 divide-y divide-outline-variant/60 text-sm">
          {/* Tanggal */}
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <dt className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground shrink-0">
              <Calendar className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Tanggal</span>
            </dt>
            <dd className="font-medium text-foreground text-right">
              {formatDateLong(transaction.date)}
            </dd>
          </div>

          {/* Dompet / Alur Transfer */}
          <div className="px-4 py-3 flex items-center justify-between gap-4">
            <dt className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground shrink-0">
              <WalletIcon className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>{isTransfer ? "Alur Dompet" : "Dompet"}</span>
            </dt>
            <dd className="font-medium text-foreground text-right min-w-0">
              {isTransfer ? (
                <span className="inline-flex flex-wrap items-center justify-end gap-1.5 text-tertiary">
                  <span>{sourceWallet?.name ?? "Dompet Asal"}</span>
                  <ArrowRight className="size-3.5 shrink-0" strokeWidth={2} aria-hidden="true" />
                  <span>{targetWallet?.name ?? "Dompet Tujuan"}</span>
                </span>
              ) : (
                <span className="inline-flex items-center justify-end gap-2">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: sourceWallet?.color ?? "#8B716C" }}
                  />
                  <span className="truncate">
                    {sourceWallet?.name ?? "Dompet"}
                    {sourceWallet?.is_archived ? " (Arsip)" : ""}
                  </span>
                </span>
              )}
            </dd>
          </div>

          {/* Kategori (Non-transfer) */}
          {!isTransfer && (
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <dt className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground shrink-0">
                <Tag className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Kategori</span>
              </dt>
              <dd className="font-medium text-foreground text-right min-w-0">
                <span className="inline-flex items-center justify-end gap-2">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: category?.color ?? "#6E655F" }}
                  />
                  <span className="truncate">
                    {category?.name ?? "Tanpa Kategori"}
                    {category?.is_archived ? " (Arsip)" : ""}
                  </span>
                </span>
              </dd>
            </div>
          )}

          {/* Jadwal Rutin (jika ada) */}
          {transaction.recurring_id && (
            <div className="px-4 py-3 flex items-center justify-between gap-4">
              <dt className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground shrink-0">
                <Repeat className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Sumber Jadwal</span>
              </dt>
              <dd className="font-medium text-foreground text-right truncate">
                {recurring?.title ?? "Transaksi berulang"}
              </dd>
            </div>
          )}

          {/* Catatan */}
          <div className="px-4 py-3 flex flex-col gap-1">
            <dt className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
              <FileText className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>Catatan</span>
            </dt>
            <dd
              className={cn(
                "text-sm leading-relaxed break-words",
                transaction.note?.trim()
                  ? "text-foreground"
                  : "text-muted-foreground italic"
              )}
            >
              {transaction.note?.trim() || "Tidak ada catatan"}
            </dd>
          </div>
        </dl>
      </DialogContent>
    </Dialog>
  );
}
