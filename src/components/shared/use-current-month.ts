"use client";

import * as React from "react";
import { formatDateISO, formatMonthKey } from "@/lib/format";

const emptySubscribe = () => () => {};

let cachedClientMonthKey: string | null = null;
let cachedClientTodayISO: string | null = null;

function getClientMonthKey(): string {
  if (cachedClientMonthKey === null) {
    cachedClientMonthKey = formatMonthKey();
  }
  return cachedClientMonthKey;
}

function getClientTodayISO(): string {
  if (cachedClientTodayISO === null) {
    cachedClientTodayISO = formatDateISO();
  }
  return cachedClientTodayISO;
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

/**
 * Mengembalikan tanggal hari ini ("YYYY-MM-DD") hanya di sisi client,
 * aman untuk Next.js 16 Cache Components prerender dan bebas mismatch hidrasi.
 */
export function useTodayISO(): string | null {
  return React.useSyncExternalStore(
    emptySubscribe,
    getClientTodayISO,
    () => null
  );
}
