"use client";

import * as React from "react";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Clock,
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Transaction, TransactionType } from "@/types/finance";

export interface OpenTransactionModalOptions {
  defaultType?: TransactionType;
  defaultWalletId?: string;
  transaction?: Transaction;
}

export interface TransactionModalContextValue {
  isOpen: boolean;
  options: OpenTransactionModalOptions;
  openTransactionModal: (options?: OpenTransactionModalOptions) => void;
  closeTransactionModal: () => void;
}

const TransactionModalContext =
  React.createContext<TransactionModalContextValue | null>(null);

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

function QuickTransactionDialog({
  isOpen,
  options,
  onClose,
}: {
  isOpen: boolean;
  options: OpenTransactionModalOptions;
  onClose: () => void;
}) {
  const [selectedType, setSelectedType] = React.useState<TransactionType>(
    options.transaction?.type ?? options.defaultType ?? "expense"
  );

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent className="sm:max-w-md rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-high p-6">
        <DialogHeader className="gap-1.5">
          <DialogTitle className="font-display text-lg font-semibold text-foreground">
            {options.transaction ? "Ubah Transaksi" : "Catat Transaksi"}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            Modal pencatatan cepat sudah terhubung ke seluruh navigasi aplikasi.
          </DialogDescription>
        </DialogHeader>

        {/* Preview Pemilih Tipe Transaksi */}
        <div
          role="tablist"
          aria-label="Pilih tipe transaksi"
          className="grid grid-cols-3 gap-2 pt-1"
        >
          {TYPE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = selectedType === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedType(tab.value)}
                className={cn(
                  "flex items-center justify-center gap-1.5 rounded-full border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer",
                  isActive
                    ? tab.activeClass
                    : "border-outline-variant bg-surface-container-low text-muted-foreground hover:bg-surface-container-high hover:text-foreground"
                )}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Info Placeholder Fase 6.1 */}
        <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low p-4 flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 text-primary shrink-0 mt-0.5">
            <Clock className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-1 text-xs text-muted-foreground leading-relaxed">
            <p className="font-semibold text-foreground">
              Form lengkap hadir di Fase 6.1
            </p>
            <p>
              Formulir nominal Rupiah, pilihan dompet, kategori, tanggal, dan
              catatan dengan validasi Zod akan menggantikan dialog ini secara
              langsung pada <strong>Fase 6: Pencatatan &amp; Riwayat Transaksi</strong>.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function TransactionModalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [openKey, setOpenKey] = React.useState(0);
  const [options, setOptions] = React.useState<OpenTransactionModalOptions>({});

  const openTransactionModal = React.useCallback(
    (nextOptions: OpenTransactionModalOptions = {}) => {
      setOptions(nextOptions);
      setOpenKey((prev) => prev + 1);
      setIsOpen(true);
    },
    []
  );

  const closeTransactionModal = React.useCallback(() => {
    setIsOpen(false);
  }, []);

  const value = React.useMemo<TransactionModalContextValue>(
    () => ({
      isOpen,
      options,
      openTransactionModal,
      closeTransactionModal,
    }),
    [isOpen, options, openTransactionModal, closeTransactionModal]
  );

  return (
    <TransactionModalContext.Provider value={value}>
      {children}
      <QuickTransactionDialog
        key={openKey}
        isOpen={isOpen}
        options={options}
        onClose={closeTransactionModal}
      />
    </TransactionModalContext.Provider>
  );
}

export function useTransactionModal(): TransactionModalContextValue {
  const ctx = React.useContext(TransactionModalContext);
  if (!ctx) {
    throw new Error(
      "useTransactionModal() harus dipanggil di dalam <TransactionModalProvider>."
    );
  }
  return ctx;
}
