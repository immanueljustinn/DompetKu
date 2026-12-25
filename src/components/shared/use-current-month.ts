"use client";

import * as React from "react";
import { formatMonthKey } from "@/lib/format";

const emptySubscribe = () => () => {};

let cachedClientMonthKey: string | null = null;

function getClientMonthKey(): string {
  if (cachedClientMonthKey === null) {
    cachedClientMonthKey = formatMonthKey();
  }
  return cachedClientMonthKey;
}

/**
 * Mengembalikan kunci bulan berjalan ("YYYY-MM") hanya di sisi client,
 * aman untuk Next.js 16 Cache Components prerender dan bebas mismatch hidrasi.
 */
export function useCurrentMonthKey(): string | null {
  return React.useSyncExternalStore(
    emptySubscribe,
    getClientMonthKey,
    () => null
  );
}
