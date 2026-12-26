"use client";

import * as React from "react";
import { useLanguage } from "@/components/providers/language-provider";
import { formatRupiah, type FormatRupiahOptions } from "@/lib/format";

export const BALANCE_VISIBILITY_STORAGE_KEY = "dompetku_hide_balance_v1";
export const MASKED_RUPIAH = "Rp ••••••";
export const MASKED_RUPIAH_COMPACT = "••••";

let cachedHidden: boolean | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function readHiddenFromStorage(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(BALANCE_VISIBILITY_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getClientSnapshot(): boolean {
  if (cachedHidden === null) {
    cachedHidden = readHiddenFromStorage();
  }
  return cachedHidden;
}

function getServerSnapshot(): boolean {
  return false;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === BALANCE_VISIBILITY_STORAGE_KEY) {
      cachedHidden = readHiddenFromStorage();
      emitChange();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function commitHidden(nextHidden: boolean) {
  cachedHidden = nextHidden;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        BALANCE_VISIBILITY_STORAGE_KEY,
        nextHidden ? "1" : "0"
      );
    } catch {
      // Abaikan jika storage penuh / mode privat membatasi localStorage
    }
  }
  emitChange();
}

export interface UseBalanceVisibilityResult {
  isHidden: boolean;
  toggleBalanceVisibility: () => void;
  setBalanceHidden: (hidden: boolean) => void;
}

/**
 * State global mode privasi saldo (ikon mata) berbasis useSyncExternalStore + localStorage.
 * Otomatis sinkron antar tab browser dan aman dari hydration mismatch.
 */
export function useBalanceVisibility(): UseBalanceVisibilityResult {
  const isHidden = React.useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const setBalanceHidden = React.useCallback((hidden: boolean) => {
    commitHidden(hidden);
  }, []);

  const toggleBalanceVisibility = React.useCallback(() => {
    commitHidden(!getClientSnapshot());
  }, []);

  return {
    isHidden,
    toggleBalanceVisibility,
    setBalanceHidden,
  };
}

/**
 * Helper formatter Rupiah yang otomatis menyensor nominal saat mode privasi aktif
 * dan mengikuti bahasa aktif untuk format compact.
 */
export function useFormatRupiah() {
  const { isHidden } = useBalanceVisibility();
  const { locale } = useLanguage();

  const fmt = React.useCallback(
    (amount: number, options?: FormatRupiahOptions): string => {
      if (isHidden) {
        return options?.compact ? MASKED_RUPIAH_COMPACT : MASKED_RUPIAH;
      }
      return formatRupiah(amount, { locale, ...options });
    },
    [isHidden, locale]
  );

  return { formatAmount: fmt, isHidden };
}
