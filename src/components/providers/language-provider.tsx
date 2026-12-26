"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  LOCALE_STORAGE_KEY,
  getMessages,
  isLocale,
  type Locale,
  type Messages,
} from "@/lib/i18n";

interface LanguageContextValue {
  locale: Locale;
  setLocale: (nextLocale: Locale) => void;
  messages: Messages;
}

const LanguageContext = React.createContext<LanguageContextValue | null>(null);

const listeners = new Set<() => void>();

function readLocaleFromBrowser(): Locale {
  if (typeof window === "undefined") return DEFAULT_LOCALE;

  try {
    const stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (isLocale(stored)) return stored;
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }

  try {
    const cookieMatch = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${LOCALE_COOKIE_NAME}=`));
    if (cookieMatch) {
      const value = decodeURIComponent(
        cookieMatch.slice(LOCALE_COOKIE_NAME.length + 1)
      );
      if (isLocale(value)) return value;
    }
  } catch {
    // Abaikan jika cookie tidak dapat dibaca
  }

  return DEFAULT_LOCALE;
}

function writeLocaleToBrowser(nextLocale: Locale): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, nextLocale);
  } catch {
    // Abaikan kegagalan localStorage
  }

  try {
    document.cookie = `${LOCALE_COOKIE_NAME}=${encodeURIComponent(
      nextLocale
    )}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // Abaikan kegagalan penulisan cookie
  }
}

function subscribeLocale(callback: () => void): () => void {
  listeners.add(callback);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === LOCALE_STORAGE_KEY) {
      callback();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(callback);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function notifyLocaleListeners(): void {
  listeners.forEach((listener) => listener());
}

function getPageTitleForRoute(pathname: string, messages: Messages): string {
  if (pathname === "/dashboard" || pathname.startsWith("/dashboard/")) {
    return messages.pageTitles.dashboard;
  }
  if (pathname === "/transactions" || pathname.startsWith("/transactions/")) {
    return messages.pageTitles.transactions;
  }
  if (pathname === "/wallets" || pathname.startsWith("/wallets/")) {
    return messages.pageTitles.wallets;
  }
  if (pathname === "/budgets" || pathname.startsWith("/budgets/")) {
    return messages.pageTitles.budgets;
  }
  if (pathname === "/recurring" || pathname.startsWith("/recurring/")) {
    return messages.pageTitles.recurring;
  }
  if (pathname === "/categories" || pathname.startsWith("/categories/")) {
    return messages.pageTitles.categories;
  }
  if (pathname === "/settings" || pathname.startsWith("/settings/")) {
    return messages.pageTitles.settings;
  }
  if (pathname === "/login" || pathname.startsWith("/login/")) {
    return messages.pageTitles.login;
  }
  return messages.pageTitles.default;
}

export function LanguageProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const locale = React.useSyncExternalStore(
    subscribeLocale,
    readLocaleFromBrowser,
    () => DEFAULT_LOCALE
  );

  const messages = React.useMemo(() => getMessages(locale), [locale]);

  const setLocale = React.useCallback((nextLocale: Locale) => {
    writeLocaleToBrowser(nextLocale);
    notifyLocaleListeners();
  }, []);

  React.useEffect(() => {
    document.documentElement.lang = locale;
    document.title = getPageTitleForRoute(pathname, messages);
  }, [locale, pathname, messages]);

  const value = React.useMemo<LanguageContextValue>(
    () => ({
      locale,
      setLocale,
      messages,
    }),
    [locale, setLocale, messages]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage(): LanguageContextValue {
  const ctx = React.useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage harus dipanggil di dalam LanguageProvider.");
  }
  return ctx;
}
