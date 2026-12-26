"use client";

import * as React from "react";
import { Moon, Sun, SunMoon } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  ICON_SWAP_TRANSITION,
  SNAPPY_SPRING,
} from "@/components/motion/motion-primitives";
import { useThemeTransition } from "@/components/shared/use-theme-transition";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
  className?: string;
  size?: "sm" | "md";
}

const emptySubscribe = () => () => {};

export function ThemeToggle({ className, size = "md" }: ThemeToggleProps) {
  const { resolvedTheme, setThemeWithTransition } = useThemeTransition();
  const { messages } = useLanguage();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";

  const iconKey = !mounted ? "pending" : isDark ? "sun" : "moon";

  return (
    <motion.button
      type="button"
      onClick={(event) =>
        setThemeWithTransition(isDark ? "light" : "dark", event)
      }
      whileTap={{ scale: 0.9 }}
      transition={SNAPPY_SPRING}
      aria-label={messages.shell.themeToggleAria}
      title={
        isDark ? messages.shell.switchToLight : messages.shell.switchToDark
      }
      className={cn(
        "relative inline-flex items-center justify-center overflow-hidden rounded-full border border-outline-variant bg-surface-container-low text-foreground transition-colors duration-150 hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer",
        size === "sm" ? "w-9 h-9" : "w-10 h-10",
        className
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={iconKey}
          initial={{ opacity: 0, rotate: -65, scale: 0.65 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 65, scale: 0.65 }}
          transition={ICON_SWAP_TRANSITION}
          className="inline-flex items-center justify-center"
        >
          {!mounted ? (
            <SunMoon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          ) : isDark ? (
            <Sun className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          )}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
