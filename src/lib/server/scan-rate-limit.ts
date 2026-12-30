import type { NextRequest } from "next/server";
import {
  DEMO_SCAN_DAILY_LIMIT,
  type ScanRateLimitInfo,
} from "@/lib/scan-transaction";

interface RateLimitEntry {
  dateKey: string;
  count: number;
}

const globalForRateLimit = globalThis as typeof globalThis & {
  __dompetkuDemoScanLimits?: Map<string, RateLimitEntry>;
};

const demoScanStore: Map<string, RateLimitEntry> =
  globalForRateLimit.__dompetkuDemoScanLimits ??
  (globalForRateLimit.__dompetkuDemoScanLimits = new Map());

/**
 * Mengembalikan tanggal hari ini di zona waktu WIB (Asia/Jakarta) dalam format YYYY-MM-DD
 * serta timestamp reset tengah malam berikutnya.
 */
function getJakartaDayWindow(now: Date = new Date()): {
  dateKey: string;
  resetAt: string;
} {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  const dateKey = formatter.format(now); // YYYY-MM-DD

  // Hitung tengah malam berikutnya di UTC+07:00
  const [year, month, day] = dateKey.split("-").map(Number);
  const nextMidnightUtcMs =
    Date.UTC(year, month - 1, day + 1, 0, 0, 0) - 7 * 60 * 60 * 1000;

  return {
    dateKey,
    resetAt: new Date(nextMidnightUtcMs).toISOString(),
  };
}

function pruneStaleEntries(currentDateKey: string) {
  if (demoScanStore.size < 200) return;
  for (const [key, entry] of demoScanStore.entries()) {
    if (entry.dateKey !== currentDateKey) {
      demoScanStore.delete(key);
    }
  }
}

export function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;

  return "local";
}

export function peekDemoRateLimit(ip: string): ScanRateLimitInfo {
  const { dateKey, resetAt } = getJakartaDayWindow();
  const entry = demoScanStore.get(ip);
  const used = entry && entry.dateKey === dateKey ? entry.count : 0;

  return {
    remaining: Math.max(0, DEMO_SCAN_DAILY_LIMIT - used),
    limit: DEMO_SCAN_DAILY_LIMIT,
    resetAt,
  };
}

export function consumeDemoRateLimit(ip: string): {
  allowed: boolean;
  info: ScanRateLimitInfo;
} {
  const { dateKey, resetAt } = getJakartaDayWindow();
  pruneStaleEntries(dateKey);

  const existing = demoScanStore.get(ip);
  const currentCount =
    existing && existing.dateKey === dateKey ? existing.count : 0;

  if (currentCount >= DEMO_SCAN_DAILY_LIMIT) {
    return {
      allowed: false,
      info: {
        remaining: 0,
        limit: DEMO_SCAN_DAILY_LIMIT,
        resetAt,
      },
    };
  }

  const nextCount = currentCount + 1;
  demoScanStore.set(ip, { dateKey, count: nextCount });

  return {
    allowed: true,
    info: {
      remaining: Math.max(0, DEMO_SCAN_DAILY_LIMIT - nextCount),
      limit: DEMO_SCAN_DAILY_LIMIT,
      resetAt,
    },
  };
}
