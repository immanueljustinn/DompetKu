"use client";

import * as React from "react";
import { TransactionFormDialog } from "@/components/transactions/transaction-form-dialog";
import type { Transaction, TransactionType } from "@/types/finance";

export interface OpenTransactionModalOptions {
  defaultType?: TransactionType;
  defaultWalletId?: string;
  defaultDate?: string;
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

export function TransactionModalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [options, setOptions] = React.useState<OpenTransactionModalOptions>({});

  const openTransactionModal = React.useCallback(
    (nextOptions: OpenTransactionModalOptions = {}) => {
      setOptions(nextOptions);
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
      <TransactionFormDialog
        open={isOpen}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            closeTransactionModal();
          }
        }}
        transaction={options.transaction ?? null}
        defaultType={options.defaultType ?? "expense"}
        defaultWalletId={options.defaultWalletId}
        defaultDate={options.defaultDate}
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
