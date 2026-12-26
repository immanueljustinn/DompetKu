"use client";

import * as React from "react";
import { Globe } from "lucide-react";
import { motion } from "motion/react";
import { SNAPPY_SPRING } from "@/components/motion/motion-primitives";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

interface LanguageToggleProps {
  className?: string;
  size?: "sm" | "md";
}

export function LanguageToggle({
  className,
  size = "sm",
}: LanguageToggleProps) {
  const { locale, setLocale, messages } = useLanguage();
  const nextLocale = locale === "id" ? "en" : "id";
  const title =
    locale === "id"
      ? messages.shell.switchToEnglish
      : messages.shell.switchToIndonesian;

  return (
    <motion.button
      type="button"
      onClick={() => setLocale(nextLocale)}
      whileTap={{ scale: 0.94 }}
      transition={SNAPPY_SPRING}
      aria-label={messages.shell.languageToggleAria}
      title={title}
      className={cn(
        "inline-flex items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low text-foreground transition-colors duration-150 hover:bg-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer font-semibold",
        size === "sm" ? "h-9 px-3 text-xs" : "h-10 px-3.5 text-xs",
        className
      )}
    >
      <Globe
        className="w-3.5 h-3.5 text-muted-foreground shrink-0"
        strokeWidth={1.75}
        aria-hidden="true"
      />
      <span className="font-mono tracking-wide uppercase">{locale}</span>
    </motion.button>
  );
}
