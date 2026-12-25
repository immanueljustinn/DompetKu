"use client";

import * as React from "react";
import { flushSync } from "react-dom";
import { useTheme } from "next-themes";

export type ThemeMode = "light" | "dark" | "system";

function resolveTargetTheme(mode: ThemeMode): "light" | "dark" {
  if (mode === "light" || mode === "dark") return mode;
  if (typeof window === "undefined") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyResolvedClass(resolved: "light" | "dark") {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(resolved);
  root.style.colorScheme = resolved;
}

function getTransitionOrigin(
  event?: React.MouseEvent<HTMLElement> | null
): { x: number; y: number } {
  if (event) {
    // Klik mouse/sentuhan punya koordinat > 0; tombol keyboard (Enter/Space) biasanya (0, 0)
    if (event.clientX > 0 || event.clientY > 0) {
      return { x: event.clientX, y: event.clientY };
    }
    const rect = event.currentTarget?.getBoundingClientRect();
    if (rect && (rect.width > 0 || rect.height > 0)) {
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      };
    }
  }
  return {
    x: window.innerWidth / 2,
    y: window.innerHeight / 2,
  };
}

/**
 * Mengganti tema Light <-> Dark dengan transisi lembut:
 * - Browser modern (View Transitions API): circular reveal halus menyebar dari tombol yang diklik.
 * - Browser lain (fallback): crossfade warna/latar lembut selama 340ms.
 * - prefers-reduced-motion: langsung berganti tanpa animasi.
 */
export function useThemeTransition() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const fallbackTimerRef = React.useRef<number | null>(null);

  React.useEffect(() => {
    return () => {
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const setThemeWithTransition = React.useCallback(
    (nextTheme: ThemeMode, event?: React.MouseEvent<HTMLElement> | null) => {
      if (typeof window === "undefined" || typeof document === "undefined") {
        setTheme(nextTheme);
        return;
      }

      const targetResolved = resolveTargetTheme(nextTheme);
      const prefersReduced = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      // Jika tampilan aktual tidak berubah atau user mengaktifkan reduced motion, ganti langsung
      if (targetResolved === resolvedTheme || prefersReduced) {
        setTheme(nextTheme);
        return;
      }

      const root = document.documentElement;
      const startViewTransition = document.startViewTransition?.bind(document);

      if (typeof startViewTransition === "function") {
        const { x, y } = getTransitionOrigin(event);
        const endRadius = Math.hypot(
          Math.max(x, window.innerWidth - x),
          Math.max(y, window.innerHeight - y)
        );

        root.classList.add("theme-vt-active");

        const transition = startViewTransition(() => {
          flushSync(() => {
            setTheme(nextTheme);
          });
          applyResolvedClass(targetResolved);
        });

        transition.ready
          .then(() => {
            root.animate(
              {
                clipPath: [
                  `circle(0px at ${x}px ${y}px)`,
                  `circle(${endRadius}px at ${x}px ${y}px)`,
                ],
              },
              {
                duration: 480,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
                pseudoElement: "::view-transition-new(root)",
              }
            );
          })
          .catch(() => {
            // Abaikan jika transisi dibatalkan oleh klik cepat beruntun
          });

        transition.finished
          .finally(() => {
            root.classList.remove("theme-vt-active");
          })
          .catch(() => {});

        return;
      }

      // Fallback crossfade lembut untuk browser tanpa View Transitions API
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
      root.classList.add("theme-fade-active");
      setTheme(nextTheme);
      fallbackTimerRef.current = window.setTimeout(() => {
        root.classList.remove("theme-fade-active");
        fallbackTimerRef.current = null;
      }, 380);
    },
    [resolvedTheme, setTheme]
  );

  return {
    theme,
    resolvedTheme,
    setThemeWithTransition,
  };
}
