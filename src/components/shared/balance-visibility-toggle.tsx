"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import {
  ICON_SWAP_TRANSITION,
  SNAPPY_SPRING,
} from "@/components/motion/motion-primitives";
import { useBalanceVisibility } from "@/components/shared/use-balance-visibility";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

interface BalanceVisibilityToggleProps {
  className?: string;
  size?: "sm" | "md";
}

export function BalanceVisibilityToggle({
  className,
  size = "md",
}: BalanceVisibilityToggleProps) {
  const { isHidden, toggleBalanceVisibility } = useBalanceVisibility();
  const { messages } = useLanguage();

  const label = isHidden
    ? messages.shell.showBalanceLabel
    : messages.shell.hideBalanceLabel;

  return (
    <motion.button
      type="button"
      onClick={toggleBalanceVisibility}
      whileTap={{ scale: 0.9 }}
      transition={SNAPPY_SPRING}
      aria-pressed={isHidden}
      aria-label={label}
      title={label}
      className={cn(
        "relative inline-flex items-center justify-center overflow-hidden rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer",
        isHidden
          ? "border-primary/35 bg-primary/10 text-primary hover:bg-primary/15 dark:bg-primary/20"
          : "border-outline-variant bg-surface-container-low text-foreground hover:bg-surface-container-high",
        size === "sm" ? "w-9 h-9" : "w-10 h-10",
        className
      )}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={isHidden ? "hidden" : "visible"}
          initial={{ opacity: 0, scale: 0.7 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.7 }}
          transition={ICON_SWAP_TRANSITION}
          className="inline-flex items-center justify-center"
        >
          {isHidden ? (
            <EyeOff className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          ) : (
            <Eye className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
          )}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}
