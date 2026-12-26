"use client";

import * as React from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { BarChart3 } from "lucide-react";
import { useReducedMotion } from "motion/react";

import { useLanguage } from "@/components/providers/language-provider";
import { useFormatRupiah } from "@/components/shared/use-balance-visibility";
import { formatMonthLabel } from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { MonthlyCashflowPoint } from "@/types/finance";

const emptySubscribe = () => () => {};

interface CashflowTrendChartProps {
  data: MonthlyCashflowPoint[];
  selectedMonth: string;
  className?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{
    value?: number;
    dataKey?: string;
    payload?: MonthlyCashflowPoint;
  }>;
}

function CashflowTooltip({ active, payload }: CustomTooltipProps) {
  const { locale, messages } = useLanguage();
  const { formatAmount } = useFormatRupiah();
  if (!active || !payload || payload.length === 0) return null;
  const point = payload[0]?.payload;
  if (!point) return null;

  const isPositiveNet = point.net >= 0;

  return (
    <div className="rounded-xl border border-outline-variant bg-popover text-popover-foreground shadow-lg px-3.5 py-2.5 min-w-48">
      <p className="text-xs font-semibold text-foreground mb-2">
        {formatMonthLabel(point.month, locale)}
      </p>
      <div className="flex flex-col gap-1.5 text-xs">
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full bg-income shrink-0" />
            {messages.dashboard.income}
          </span>
          <span className="font-mono font-semibold tabular-nums text-income">
            {formatAmount(point.income)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="inline-flex items-center gap-1.5 text-muted-foreground">
            <span className="size-2 rounded-full bg-primary-container dark:bg-primary shrink-0" />
            {messages.dashboard.expense}
          </span>
          <span className="font-mono font-semibold tabular-nums text-danger">
            {formatAmount(point.expense)}
          </span>
        </div>
        <div className="mt-1 pt-1.5 border-t border-outline-variant/70 flex items-center justify-between gap-4">
          <span className="text-muted-foreground font-medium">
            {messages.dashboard.cashflowLabel}
          </span>
          <span
            className={cn(
              "font-mono font-semibold tabular-nums",
              isPositiveNet ? "text-income" : "text-danger"
            )}
          >
            {formatAmount(point.net, { showSign: true })}
          </span>
        </div>
      </div>
    </div>
  );
}

interface CustomXAxisTickProps {
  x?: number | string;
  y?: number | string;
  payload?: { value?: string };
  selectedLabel: string;
}

function CustomXAxisTick({
  x = 0,
  y = 0,
  payload,
  selectedLabel,
}: CustomXAxisTickProps) {
  const value = payload?.value ?? "";
  const isSelected = value === selectedLabel;

  return (
    <g transform={`translate(${x},${y})`}>
      <text
        x={0}
        y={0}
        dy={14}
        textAnchor="middle"
        fill={isSelected ? "var(--foreground)" : "var(--muted-foreground)"}
        fontSize={12}
        fontWeight={isSelected ? 600 : 400}
      >
        {value}
      </text>
    </g>
  );
}

export function CashflowTrendChart({
  data,
  selectedMonth,
  className,
}: CashflowTrendChartProps) {
  const { locale, messages } = useLanguage();
  const d = messages.dashboard;
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const { formatAmount, isHidden } = useFormatRupiah();
  const prefersReducedMotion = useReducedMotion();

  const hasData = React.useMemo(
    () => data.some((d) => d.income > 0 || d.expense > 0),
    [data]
  );

  const selectedLabel = React.useMemo(() => {
    const match = data.find((d) => d.month === selectedMonth);
    return match?.label ?? "";
  }, [data, selectedMonth]);

  const srSummary = React.useMemo(() => {
    if (!hasData) return d.cashflowSrEmpty;
    if (isHidden) return d.cashflowSrHidden;
    return data
      .map((point) =>
        interpolate(d.cashflowSrItem, {
          month: formatMonthLabel(point.month, locale),
          income: formatAmount(point.income),
          expense: formatAmount(point.expense),
        })
      )
      .join("; ");
  }, [data, hasData, isHidden, formatAmount, locale, d]);

  return (
    <article
      className={cn(
        "rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 sm:p-6 flex flex-col justify-between gap-4",
        className
      )}
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-sans text-base sm:text-lg font-semibold text-foreground">
            {d.cashflowChartTitle}
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {d.cashflowChartSubtitle}
          </p>
        </div>

        <div className="flex items-center gap-3.5 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-income shrink-0"
              aria-hidden="true"
            />
            <span>{d.income}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 rounded-full bg-primary-container dark:bg-primary shrink-0"
              aria-hidden="true"
            />
            <span>{d.expense}</span>
          </span>
        </div>
      </header>

      <p className="sr-only">{srSummary}</p>

      {!hasData ? (
        <div className="flex flex-col items-center justify-center text-center py-12 px-4 gap-2.5 rounded-xl bg-surface-container-low/60 dark:bg-surface-container/40 border border-dashed border-outline-variant">
          <span className="size-10 rounded-full bg-surface-container text-muted-foreground inline-flex items-center justify-center">
            <BarChart3 className="size-5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="flex flex-col gap-0.5">
            <p className="text-sm font-semibold text-foreground">
              {d.cashflowEmptyTitle}
            </p>
            <p className="text-xs text-muted-foreground max-w-xs">
              {d.cashflowEmptyDesc}
            </p>
          </div>
        </div>
      ) : (
        <div className="w-full h-56 sm:h-60 pt-1">
          {mounted ? (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                margin={{ top: 8, right: 6, left: -8, bottom: 4 }}
                barGap={4}
                barCategoryGap="24%"
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="var(--outline-variant)"
                  strokeOpacity={0.7}
                />
                <XAxis
                  dataKey="label"
                  axisLine={{ stroke: "var(--outline-variant)" }}
                  tickLine={false}
                  tick={(props) => (
                    <CustomXAxisTick
                      {...props}
                      selectedLabel={selectedLabel}
                    />
                  )}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  width={68}
                  tick={{
                    fill: "var(--muted-foreground)",
                    fontSize: 11,
                  }}
                  tickFormatter={(value: number) =>
                    isHidden
                      ? value === 0
                        ? "0"
                        : "••••"
                      : value === 0
                        ? "0"
                        : formatAmount(value, { compact: true })
                  }
                />
                <Tooltip
                  cursor={{
                    fill: "var(--surface-container-high)",
                    fillOpacity: 0.45,
                    radius: 8,
                  }}
                  content={<CashflowTooltip />}
                />
                <Bar
                  dataKey="income"
                  name={d.income}
                  fill="var(--chart-1)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={22}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={550}
                  animationEasing="ease-out"
                />
                <Bar
                  dataKey="expense"
                  name={d.expense}
                  fill="var(--chart-2)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={22}
                  isAnimationActive={!prefersReducedMotion}
                  animationDuration={550}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="w-full h-full rounded-xl bg-surface-container-low animate-pulse" />
          )}
        </div>
      )}
    </article>
  );
}
