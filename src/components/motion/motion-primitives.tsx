"use client";

import * as React from "react";
import { motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

/**
 * Preset kurva gerak "Warm Ledger" — cepat, presisi, dan tenang.
 * Dipakai bersama agar seluruh aplikasi terasa konsisten.
 */
export const WARM_EASE = [0.22, 1, 0.36, 1] as const;

export const SNAPPY_SPRING: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 38,
  mass: 0.8,
};

export const GENTLE_SPRING: Transition = {
  type: "spring",
  stiffness: 320,
  damping: 30,
};

export const BAR_TRANSITION: Transition = {
  duration: 0.6,
  ease: WARM_EASE,
};

export const ICON_SWAP_TRANSITION: Transition = {
  duration: 0.18,
  ease: WARM_EASE,
};

/** Umpan balik tekan taktil untuk tombol utama */
export const TACTILE_HOVER = { scale: 1.02 } as const;
export const TACTILE_TAP = { scale: 0.96 } as const;

/**
 * Transisi masuk konten halaman di dalam AppShell.
 * Hanya animasi masuk (tanpa exit) agar navigasi App Router tetap instan.
 */
export function PageTransition({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: WARM_EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Indikator latar aktif yang "meluncur" antar opsi (shared layout animation).
 * Letakkan di dalam elemen ber-`position: relative`, dan bungkus label dengan `relative z-10`.
 */
export function SlidingPill({
  layoutId,
  className,
}: {
  layoutId: string;
  className?: string;
}) {
  return (
    <motion.span
      layoutId={layoutId}
      aria-hidden="true"
      transition={SNAPPY_SPRING}
      className={cn("absolute inset-0 rounded-full", className)}
    />
  );
}

interface AnimatedProgressBarProps {
  /** Persentase 0–100 (nilai di luar rentang otomatis dibatasi) */
  value: number;
  barClassName?: string;
  className?: string;
  label: string;
}

/**
 * Progress bar yang terisi mulus saat pertama tampil maupun saat nilainya berubah.
 */
export function AnimatedProgressBar({
  value,
  barClassName,
  className,
  label,
}: AnimatedProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("w-full overflow-hidden rounded-full", className)}
    >
      <motion.div
        className={cn("h-full rounded-full", barClassName)}
        initial={{ width: 0 }}
        animate={{ width: `${clamped}%` }}
        transition={BAR_TRANSITION}
      />
    </div>
  );
}
