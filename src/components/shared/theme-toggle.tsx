"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Moon, Sun, SunMoon } from "lucide-react";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
  size?: "sm" | "md";
}

const emptySubscribe = () => () => {};

export function ThemeToggle({ className, size = "md" }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label="Ubah tema terang atau gelap"
      title={isDark ? "Beralih ke Mode Terang" : "Beralih ke Mode Gelap"}
      className={cn(
        "inline-flex items-center justify-center rounded-full border border-outline-variant bg-surface-container-low text-foreground transition-colors duration-150 hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        size === "sm" ? "w-9 h-9" : "w-10 h-10",
        className
      )}
    >
      {!mounted ? (
        <SunMoon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      ) : isDark ? (
        <Sun className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Moon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  );
}
