"use client";

import * as React from "react";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { WARM_EASE } from "@/components/motion/motion-primitives";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/providers/language-provider";
import {
  formatMonthLabel,
  getNextMonthKey,
  getPreviousMonthKey,
} from "@/lib/format";
import { cn } from "@/lib/utils";

export interface MonthSelectorProps {
  /** Format "YYYY-MM" atau "all" (saat allowAll = true) */
  value: string;
  onChange: (nextValue: string) => void;
  /** Bulan berjalan ("YYYY-MM") untuk tombol pintas "Bulan Ini" */
  currentMonthKey?: string | null;
  /** Aktifkan tombol toggle "Semua Bulan" */
  allowAll?: boolean;
  className?: string;
}

export function MonthSelector({
  value,
  onChange,
  currentMonthKey = null,
  allowAll = false,
  className,
}: MonthSelectorProps) {
  const { locale, messages } = useLanguage();
  const isAll = value === "all";
  const effectiveMonth = isAll ? (currentMonthKey ?? "2026-01") : value;
  const lastMonthRef = React.useRef<string>(effectiveMonth);
  const [direction, setDirection] = React.useState<1 | -1>(1);

  React.useEffect(() => {
    if (!isAll) {
      lastMonthRef.current = value;
    }
  }, [isAll, value]);

  const handlePrev = () => {
    setDirection(-1);
    const base = isAll ? (currentMonthKey ?? lastMonthRef.current) : value;
    onChange(getPreviousMonthKey(base));
  };

  const handleNext = () => {
    setDirection(1);
    const base = isAll ? (currentMonthKey ?? lastMonthRef.current) : value;
    onChange(getNextMonthKey(base));
  };

  const handleToggleAll = () => {
    setDirection(isAll ? 1 : -1);
    if (isAll) {
      onChange(currentMonthKey ?? lastMonthRef.current);
    } else {
      onChange("all");
    }
  };

  const showCurrentMonthShortcut =
    Boolean(currentMonthKey) && !isAll && value !== currentMonthKey;

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <div
        role="group"
        aria-label={messages.date.monthNavAria}
        className="inline-flex items-center rounded-full border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-1"
      >
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={handlePrev}
          aria-label={messages.date.prevMonth}
          title={messages.date.prevMonth}
          className="rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <ChevronLeft className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </Button>

        <span
          aria-live="polite"
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 min-w-35 sm:min-w-38 justify-center text-xs sm:text-sm font-semibold text-foreground select-none overflow-hidden"
        >
          <Calendar
            className="size-3.5 text-primary shrink-0"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.span
              key={`${value}-${locale}`}
              custom={direction}
              initial={{ opacity: 0, x: direction * 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction * -14 }}
              transition={{ duration: 0.16, ease: WARM_EASE }}
              className="truncate"
            >
              {isAll ? messages.date.allMonths : formatMonthLabel(value, locale)}
            </motion.span>
          </AnimatePresence>
        </span>

        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={handleNext}
          aria-label={messages.date.nextMonth}
          title={messages.date.nextMonth}
          className="rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
        >
          <ChevronRight className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </Button>
      </div>

      {allowAll && (
        <button
          type="button"
          aria-pressed={isAll}
          onClick={handleToggleAll}
          className={cn(
            "inline-flex items-center rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
            isAll
              ? "border-primary/40 bg-primary text-primary-foreground"
              : "border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-muted-foreground hover:bg-surface-container-high hover:text-foreground"
          )}
        >
          {messages.date.allMonths}
        </button>
      )}

      <AnimatePresence initial={false}>
        {showCurrentMonthShortcut && currentMonthKey && (
          <motion.button
            type="button"
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.92 }}
            transition={{ duration: 0.16, ease: WARM_EASE }}
            onClick={() => {
              setDirection(currentMonthKey > value ? 1 : -1);
              onChange(currentMonthKey);
            }}
            className="inline-flex items-center rounded-full border border-outline-variant bg-surface-container-low px-3 py-2 text-xs font-semibold text-primary hover:bg-surface-container-high transition-colors cursor-pointer"
          >
            {messages.date.thisMonth}
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
