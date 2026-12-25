"use client";

import * as React from "react";
import { gsap } from "gsap";
import { cn } from "@/lib/utils";

interface AnimatedRupiahProps {
  value: number;
  /** Formatter nominal (mis. dari useFormatRupiah). Dipanggil dengan angka bulat. */
  format: (amount: number) => string;
  /** Saat mode privasi aktif, angka ditampilkan langsung tanpa animasi */
  hidden?: boolean;
  /** Animasikan dari 0 saat pertama kali tampil */
  countUpOnMount?: boolean;
  duration?: number;
  className?: string;
  title?: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Nominal Rupiah yang "meluncur" halus ke nilai baru menggunakan GSAP.
 * Teks diperbarui langsung pada text node milik React (nodeValue), sehingga
 * tidak ada re-render React per frame dan tidak bentrok dengan rekonsiliasi.
 */
export function AnimatedRupiah({
  value,
  format,
  hidden = false,
  countUpOnMount = true,
  duration = 0.6,
  className,
  title,
}: AnimatedRupiahProps) {
  const spanRef = React.useRef<HTMLSpanElement>(null);
  const formatRef = React.useRef(format);
  const displayedRef = React.useRef<number | null>(null);
  const tweenRef = React.useRef<gsap.core.Tween | null>(null);

  React.useLayoutEffect(() => {
    formatRef.current = format;
  });

  React.useLayoutEffect(() => {
    const node = spanRef.current?.firstChild;
    const from = displayedRef.current ?? (countUpOnMount ? 0 : value);
    displayedRef.current = value;

    tweenRef.current?.kill();
    tweenRef.current = null;

    if (!node || hidden || from === value || prefersReducedMotion()) {
      if (node) node.nodeValue = formatRef.current(value);
      return;
    }

    const state = { v: from };
    node.nodeValue = formatRef.current(Math.round(from));
    tweenRef.current = gsap.to(state, {
      v: value,
      duration,
      ease: "power2.out",
      onUpdate: () => {
        node.nodeValue = formatRef.current(Math.round(state.v));
      },
      onComplete: () => {
        node.nodeValue = formatRef.current(value);
      },
    });

    return () => {
      tweenRef.current?.kill();
      tweenRef.current = null;
    };
  }, [value, hidden, countUpOnMount, duration]);

  return (
    <span ref={spanRef} className={cn("tabular-nums", className)} title={title}>
      {format(value)}
    </span>
  );
}
