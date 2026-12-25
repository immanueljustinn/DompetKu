"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { useBalanceVisibility } from "@/components/shared/use-balance-visibility";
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

  const label = isHidden
    ? "Tampilkan saldo dan nominal"
    : "Sembunyikan saldo dan nominal";

  return (
    <button
      type="button"
      onClick={toggleBalanceVisibility}
      aria-pressed={isHidden}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex items-center justify-center rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer",
        isHidden
          ? "border-primary/35 bg-primary/10 text-primary hover:bg-primary/15 dark:bg-primary/20"
          : "border-outline-variant bg-surface-container-low text-foreground hover:bg-surface-container-high",
        size === "sm" ? "w-9 h-9" : "w-10 h-10",
        className
      )}
    >
      {isHidden ? (
        <EyeOff className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      ) : (
        <Eye className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
      )}
    </button>
  );
}
