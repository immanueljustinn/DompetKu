"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import {
  COLOR_THEME_COOKIE_NAME,
  COLOR_THEME_STORAGE_KEY,
  DEFAULT_COLOR_THEME,
  getColorThemePreset,
  isColorThemeId,
  type ColorThemeId,
} from "@/lib/color-themes";

interface ColorThemeContextValue {
  colorTheme: ColorThemeId;
  setColorTheme: (nextTheme: ColorThemeId) => void;
}

const ColorThemeContext = React.createContext<ColorThemeContextValue | null>(
  null
);

const listeners = new Set<() => void>();

function readColorThemeFromBrowser(): ColorThemeId {
  if (typeof window === "undefined") return DEFAULT_COLOR_THEME;

  try {
    const stored = window.localStorage.getItem(COLOR_THEME_STORAGE_KEY);
    if (isColorThemeId(stored)) return stored;
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }

  try {
    const cookieMatch = document.cookie
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${COLOR_THEME_COOKIE_NAME}=`));
    if (cookieMatch) {
      const value = decodeURIComponent(
        cookieMatch.slice(COLOR_THEME_COOKIE_NAME.length + 1)
      );
      if (isColorThemeId(value)) return value;
    }
  } catch {
    // Abaikan jika cookie tidak dapat dibaca
  }

  return DEFAULT_COLOR_THEME;
}

function writeColorThemeToBrowser(nextTheme: ColorThemeId): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(COLOR_THEME_STORAGE_KEY, nextTheme);
  } catch {
    // Abaikan kegagalan localStorage
  }

  try {
    document.cookie = `${COLOR_THEME_COOKIE_NAME}=${encodeURIComponent(
      nextTheme
    )}; path=/; max-age=31536000; samesite=lax`;
  } catch {
    // Abaikan kegagalan penulisan cookie
  }
}

function applyColorThemeAttribute(theme: ColorThemeId): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  if (theme === DEFAULT_COLOR_THEME) {
    delete root.dataset.colorTheme;
  } else {
    root.dataset.colorTheme = theme;
  }
}

function syncMetaThemeColor(color: string): void {
  if (typeof document === "undefined") return;
  const existingMetas = document.querySelectorAll<HTMLMetaElement>(
    'meta[name="theme-color"]'
  );
  if (existingMetas.length > 0) {
    existingMetas.forEach((meta) => {
      meta.setAttribute("content", color);
    });
    return;
  }

  const meta = document.createElement("meta");
  meta.name = "theme-color";
  meta.content = color;
  document.head.appendChild(meta);
}

function subscribeColorTheme(callback: () => void): () => void {
  listeners.add(callback);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === COLOR_THEME_STORAGE_KEY) {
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

function notifyColorThemeListeners(): void {
  listeners.forEach((listener) => listener());
}

export function ColorThemeProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { resolvedTheme } = useTheme();
  const fadeTimerRef = React.useRef<number | null>(null);

  const colorTheme = React.useSyncExternalStore(
    subscribeColorTheme,
    readColorThemeFromBrowser,
    () => DEFAULT_COLOR_THEME
  );

  React.useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) {
        window.clearTimeout(fadeTimerRef.current);
      }
    };
  }, []);

  React.useEffect(() => {
    applyColorThemeAttribute(colorTheme);

    const preset = getColorThemePreset(colorTheme);
    const isDark =
      resolvedTheme === "dark" ||
      (resolvedTheme === undefined &&
        document.documentElement.classList.contains("dark"));
    syncMetaThemeColor(isDark ? preset.themeColorDark : preset.themeColorLight);
  }, [colorTheme, resolvedTheme]);

  const setColorTheme = React.useCallback((nextTheme: ColorThemeId) => {
    const current = readColorThemeFromBrowser();
    if (current === nextTheme) return;

    if (typeof window !== "undefined" && typeof document !== "undefined") {
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (!prefersReduced) {
        const root = document.documentElement;
        if (fadeTimerRef.current !== null) {
          window.clearTimeout(fadeTimerRef.current);
        }
        root.classList.add("color-theme-fade-active");
        fadeTimerRef.current = window.setTimeout(() => {
          root.classList.remove("color-theme-fade-active");
          fadeTimerRef.current = null;
        }, 260);
      }
    }

    writeColorThemeToBrowser(nextTheme);
    applyColorThemeAttribute(nextTheme);
    notifyColorThemeListeners();
  }, []);

  const value = React.useMemo<ColorThemeContextValue>(
    () => ({
      colorTheme,
      setColorTheme,
    }),
    [colorTheme, setColorTheme]
  );

  return (
    <ColorThemeContext.Provider value={value}>
      {children}
    </ColorThemeContext.Provider>
  );
}

export function useColorTheme(): ColorThemeContextValue {
  const ctx = React.useContext(ColorThemeContext);
  if (!ctx) {
    throw new Error(
      "useColorTheme harus dipanggil di dalam ColorThemeProvider."
    );
  }
  return ctx;
}
