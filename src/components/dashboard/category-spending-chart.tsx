"use client";

import * as React from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { PieChart as PieChartIcon, Plus } from "lucide-react";
import { useReducedMotion } from "motion/react";

import { useLanguage } from "@/components/providers/language-provider";
import { useFormatRupiah } from "@/components/shared/use-balance-visibility";
import { Button } from "@/components/ui/button";
import { formatMonthLabel } from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { CategorySpendingItem } from "@/types/finance";

const emptySubscribe = () => () => {};
const MAX_VISIBLE_SLICES = 5;

interface CategorySpendingChartProps {
  items: CategorySpendingItem[];
  selectedMonth: string;
  onAddExpense: () => void;
  className?: string;
}

interface ChartSlice {
  id: string;
  name: string;
  color: string;
  amount: number;
  percentage: number;
  transactionCount: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{
    payload?: ChartSlice;
  }>;
}

function CategoryTooltip({ active, payload }: CustomTooltipProps) {
  const { locale, messages } = useLanguage();
  const { formatAmount } = useFormatRupiah();
  if (!active || !payload || payload.length === 0) return null;
  const slice = payload[0]?.payload;
  if (!slice) return null;

  const numLocale = locale === "en" ? "en-US" : "id-ID";

  return (
    <div className="rounded-xl border border-outline-variant bg-popover text-popover-foreground shadow-lg px-3.5 py-2.5 min-w-44">
      <div className="flex items-center gap-2 mb-1">
        <span
          className="size-2.5 rounded-full shrink-0"
          style={{ backgroundColor: slice.color }}
        />
        <p className="text-xs font-semibold text-foreground truncate">
          {slice.name}
        </p>
      </div>
      <p className="font-mono text-sm font-semibold tabular-nums text-foreground">
        {formatAmount(slice.amount)}
      </p>
      <p className="text-[11px] text-muted-foreground mt-0.5">
        {slice.percentage.toLocaleString(numLocale, { maximumFractionDigits: 1 })}%
        {" • "}
        {interpolate(messages.dashboard.txCount, {
          count: slice.transactionCount,
        })}
      </p>
    </div>
  );
}

export function CategorySpendingChart({
  items,
  selectedMonth,
  onAddExpense,
  className,
}: CategorySpendingChartProps) {
  const { locale, messages } = useLanguage();
  const d = messages.dashboard;
  const numLocale = locale === "en" ? "en-US" : "id-ID";
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { formatAmount, isHidden } = useFormatRupiah();
  const prefersReducedMotion = useReducedMotion();
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);

  const totalExpense = React.useMemo(
    () => items.reduce((sum, item) => sum + item.amount, 0),
    [items]
  );

  // Kelompokkan kategori di luar 5 besar menjadi "Lainnya" agar donat tetap rapi & mudah dibaca
  const slices = React.useMemo<ChartSlice[]>(() => {
    if (items.length <= MAX_VISIBLE_SLICES) {
      return items.map((item) => ({
        id: item.categoryId,
        name: item.categoryName,
        color: item.color,
        amount: item.amount,
        percentage: item.percentage,
        transactionCount: item.transactionCount,
      }));
    }

    const top = items.slice(0, MAX_VISIBLE_SLICES);
    const rest = items.slice(MAX_VISIBLE_SLICES);
    const restAmount = rest.reduce((sum, item) => sum + item.amount, 0);
    const restCount = rest.reduce((sum, item) => sum + item.transactionCount, 0);
    const restPercentage =
      totalExpense > 0
        ? Math.round((restAmount / totalExpense) * 1000) / 10
        : 0;

    return [
      ...top.map((item) => ({
        id: item.categoryId,
        name: item.categoryName,
        color: item.color,
        amount: item.amount,
        percentage: item.percentage,
        transactionCount: item.transactionCount,
      })),
      {
        id: "__others__",
        name: interpolate(d.categoryOthers, { count: rest.length }),
        color: "#8B716C",
        amount: restAmount,
        percentage: restPercentage,
        transactionCount: restCount,
      },
    ];
  }, [items, totalExpense, d.categoryOthers]);

  const monthLabel = formatMonthLabel(selectedMonth, locale);

  const srSummary = React.useMemo(() => {
    if (slices.length === 0) {
      return interpolate(d.categorySrEmpty, { month: monthLabel });
    }
    if (isHidden) {
      return interpolate(d.categorySrHidden, {
        month: monthLabel,
        details: slices.map((s) => `${s.name} ${s.percentage}%`).join(", "),
      });
    }
    return interpolate(d.categorySrTotal, {
      month: monthLabel,
      total: formatAmount(totalExpense),
      details: slices
        .map((s) => `${s.name} ${s.percentage}% (${formatAmount(s.amount)})`)
        .join(", "),
    });
  }, [slices, monthLabel, totalExpense, isHidden, formatAmount, d]);

  return (
    <article
      className={cn(
        "rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 sm:p-6 flex flex-col justify-between gap-4",
        className
      )}
    >
      <header>
        <h2 className="font-sans text-base sm:text-lg font-semibold text-foreground">
          {d.categoryChartTitle}
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          {interpolate(d.categoryChartSubtitle, { month: monthLabel })}
        </p>
      </header>

      <p className="sr-only">{srSummary}</p>

      {slices.length === 0 ? (
        <div className="flex flex-col items-center justify-center text-center py-10 px-4 gap-3 rounded-xl bg-surface-container-low/60 dark:bg-surface-container/40 border border-dashed border-outline-variant">
          <span className="size-10 rounded-full bg-surface-container text-muted-foreground inline-flex items-center justify-center">
            <PieChartIcon className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold text-foreground">
              {d.categoryEmptyTitle}
            </p>
            <p className="text-xs text-muted-foreground max-w-xs">
              {d.categoryEmptyDesc}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onAddExpense}
            className="rounded-full mt-1 cursor-pointer"
          >
            <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />
            <span>{d.recordExpenseCta}</span>
          </Button>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row items-center gap-5 my-auto">
          {/* Donut Chart + Total Tengah */}
          <div className="relative size-44 shrink-0 flex items-center justify-center">
            <div
              className="pointer-events-none absolute inset-0 z-0 flex flex-col items-center justify-center text-center px-4"
              title={
                isHidden
                  ? undefined
                  : interpolate(d.totalExpenseTitle, {
                      amount: formatAmount(totalExpense),
                    })
              }
            >
              <span className="text-[11px] font-medium text-muted-foreground">
                {d.totalLabel}
              </span>
              <span className="font-mono text-sm font-semibold tabular-nums text-foreground leading-tight mt-0.5">
                {formatAmount(totalExpense, { compact: true })}
              </span>
            </div>

            {mounted ? (
              <ResponsiveContainer width="100%" height="100%" className="relative z-10">
                <PieChart>
                  <Pie
                    data={slices}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={54}
                    outerRadius={78}
                    paddingAngle={slices.length > 1 ? 2 : 0}
                    stroke="none"
                    isAnimationActive={!prefersReducedMotion}
                    animationBegin={60}
                    animationDuration={550}
                    animationEasing="ease-out"
                    onMouseEnter={(_, index) => {
                      const target = slices[index];
                      if (target) setHoveredId(target.id);
                    }}
                    onMouseLeave={() => setHoveredId(null)}
                  >
                    {slices.map((slice) => {
                      const isDimmed =
                        hoveredId !== null && hoveredId !== slice.id;
                      return (
                        <Cell
                          key={slice.id}
                          fill={slice.color}
                          fillOpacity={isDimmed ? 0.35 : 1}
                          className="transition-opacity duration-150 outline-none"
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip
                    wrapperStyle={{ zIndex: 20, outline: "none" }}
                    content={<CategoryTooltip />}
                  />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="relative z-10 size-36 rounded-full bg-surface-container-low animate-pulse" />
            )}
          </div>

          {/* Legenda Kategori (mendukung hover desktop & tap layar sentuh) */}
          <ul className="w-full flex-1 flex flex-col gap-1 min-w-0">
            {slices.map((slice) => {
              const isHighlighted = hoveredId === slice.id;
              return (
                <li key={slice.id}>
                  <button
                    type="button"
                    aria-pressed={isHighlighted}
                    onClick={() =>
                      setHoveredId((prev) =>
                        prev === slice.id ? null : slice.id
                      )
                    }
                    onMouseEnter={() => setHoveredId(slice.id)}
                    onMouseLeave={() => setHoveredId(null)}
                    title={
                      isHidden
                        ? `${slice.name} (${interpolate(d.txCount, { count: slice.transactionCount })})`
                        : `${slice.name}: ${formatAmount(slice.amount)} (${interpolate(d.txCount, { count: slice.transactionCount })})`
                    }
                    className={cn(
                      "w-full flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 -mx-2 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isHighlighted
                        ? "bg-surface-container-high/80"
                        : "hover:bg-surface-container-high/50"
                    )}
                  >
                    <span className="inline-flex items-center gap-2 min-w-0">
                      <span
                        className="size-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: slice.color }}
                        aria-hidden="true"
                      />
                      <span className="text-xs sm:text-sm text-foreground truncate">
                        {slice.name}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-2 shrink-0 font-mono text-xs tabular-nums">
                      <span className="font-semibold text-foreground">
                        {formatAmount(slice.amount, { compact: true })}
                      </span>
                      <span className="text-muted-foreground w-10 text-right">
                        {slice.percentage.toLocaleString(numLocale, {
                          maximumFractionDigits: 1,
                        })}
                        %
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </article>
  );
}
