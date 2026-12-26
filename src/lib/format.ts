import {
  addDays,
  addMonths,
  addWeeks,
  addYears,
  differenceInCalendarDays,
  format,
  isToday,
  isYesterday,
  parseISO,
  subMonths,
} from "date-fns";
import { enUS, id as idLocale } from "date-fns/locale";
import {
  DEFAULT_LOCALE,
  getMessages,
  interpolate,
  type Locale,
} from "@/lib/i18n";
import type { RecurringFrequency } from "@/types/finance";

function getDateFnsLocale(locale: Locale) {
  return locale === "en" ? enUS : idLocale;
}

const idrIntegerFormatter = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

export interface FormatRupiahOptions {
  showSign?: boolean;
  compact?: boolean;
  locale?: Locale;
}

/**
 * Memformat angka bilangan bulat ke mata uang Rupiah (id-ID), mis. "Rp 1.250.000".
 * Mode compact: "rb/jt/M" (id) atau "K/M/B" (en).
 */
export function formatRupiah(
  amount: number,
  options: FormatRupiahOptions = {}
): string {
  const { showSign = false, compact = false, locale = DEFAULT_LOCALE } = options;
  const safeAmount = Number.isFinite(amount) ? Math.round(amount) : 0;
  const isNegative = safeAmount < 0;
  const absAmount = Math.abs(safeAmount);

  const signPrefix = isNegative
    ? "-"
    : showSign && safeAmount > 0
      ? "+"
      : "";

  if (compact) {
    if (locale === "en") {
      if (absAmount >= 1_000_000_000) {
        const value = (absAmount / 1_000_000_000)
          .toFixed(1)
          .replace(/\.0$/, "");
        return `${signPrefix}Rp ${value}B`;
      }
      if (absAmount >= 1_000_000) {
        const value = (absAmount / 1_000_000)
          .toFixed(1)
          .replace(/\.0$/, "");
        return `${signPrefix}Rp ${value}M`;
      }
      if (absAmount >= 1_000) {
        const value = Math.round(absAmount / 1_000);
        return `${signPrefix}Rp ${value}K`;
      }
    } else {
      if (absAmount >= 1_000_000_000) {
        const value = (absAmount / 1_000_000_000)
          .toFixed(1)
          .replace(/\.0$/, "")
          .replace(".", ",");
        return `${signPrefix}Rp ${value} M`;
      }
      if (absAmount >= 1_000_000) {
        const value = (absAmount / 1_000_000)
          .toFixed(1)
          .replace(/\.0$/, "")
          .replace(".", ",");
        return `${signPrefix}Rp ${value} jt`;
      }
      if (absAmount >= 1_000) {
        const value = Math.round(absAmount / 1_000);
        return `${signPrefix}Rp ${idrIntegerFormatter.format(value)} rb`;
      }
    }
  }

  return `${signPrefix}Rp ${idrIntegerFormatter.format(absAmount)}`;
}

/**
 * Mengubah string input nominal (mis. "1.250.000" atau "Rp 1.250.000") menjadi integer Rupiah.
 */
export function parseRupiahInput(raw: string | number): number {
  if (typeof raw === "number") {
    return Number.isFinite(raw) ? Math.round(raw) : 0;
  }

  const trimmed = raw.trim();
  if (!trimmed) return 0;

  const isNegative = trimmed.startsWith("-");
  const digitsOnly = trimmed.replace(/\D/g, "");
  if (!digitsOnly) return 0;

  const parsed = Number.parseInt(digitsOnly, 10);
  if (!Number.isSafeInteger(parsed)) {
    return 0;
  }

  return isNegative ? -parsed : parsed;
}

/**
 * Memformat input teks nominal menjadi string dengan pemisah ribuan titik ("1.250.000").
 */
export function formatRupiahInput(
  raw: string | number,
  allowNegative = false
): string {
  if (typeof raw === "number") {
    if (!Number.isFinite(raw)) return "";
    const rounded = Math.round(raw);
    if (!allowNegative && rounded < 0) {
      return idrIntegerFormatter.format(Math.abs(rounded));
    }
    return idrIntegerFormatter.format(rounded);
  }

  const trimmed = raw.trim();
  if (!trimmed) return "";

  const isNegative = allowNegative && trimmed.startsWith("-");
  const digitsOnly = trimmed.replace(/\D/g, "");
  if (!digitsOnly) return isNegative ? "-" : "";

  const parsed = Number.parseInt(digitsOnly, 10);
  if (!Number.isSafeInteger(parsed)) return "";

  const formatted = idrIntegerFormatter.format(parsed);
  return isNegative ? `-${formatted}` : formatted;
}

/**
 * Mengembalikan format kunci bulan kalender: "YYYY-MM".
 */
export function formatMonthKey(date: Date = new Date()): string {
  return format(date, "yyyy-MM");
}

/**
 * Mengembalikan format tanggal ISO lokal: "YYYY-MM-DD".
 */
export function formatDateISO(date: Date = new Date()): string {
  return format(date, "yyyy-MM-dd");
}

/**
 * Mengubah "YYYY-MM" menjadi Date pada tanggal 1 bulan tersebut.
 */
export function parseMonthKey(monthKey: string): Date {
  return parseISO(`${monthKey}-01`);
}

/**
 * Mengembalikan kunci bulan sebelumnya, mis. "2026-01" -> "2025-12".
 */
export function getPreviousMonthKey(monthKey: string): string {
  return formatMonthKey(subMonths(parseMonthKey(monthKey), 1));
}

/**
 * Mengembalikan kunci bulan berikutnya, mis. "2026-12" -> "2027-01".
 */
export function getNextMonthKey(monthKey: string): string {
  return formatMonthKey(addMonths(parseMonthKey(monthKey), 1));
}

/**
 * Menghasilkan daftar N bulan terakhir secara kronologis hingga currentMonthKey (default 6 bulan).
 */
export function getRecentMonthKeys(
  currentMonthKey: string,
  count = 6
): string[] {
  const baseDate = parseMonthKey(currentMonthKey);
  const result: string[] = [];

  for (let i = count - 1; i >= 0; i -= 1) {
    result.push(formatMonthKey(subMonths(baseDate, i)));
  }

  return result;
}

/**
 * Format label bulan lengkap: "Desember 2026" (id) atau "December 2026" (en).
 */
export function formatMonthLabel(
  monthKey: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  return format(parseMonthKey(monthKey), "MMMM yyyy", {
    locale: getDateFnsLocale(locale),
  });
}

/**
 * Format label bulan singkat untuk sumbu grafik: "Des 26" (id) atau "Dec 26" (en).
 */
export function formatShortMonthLabel(
  monthKey: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  return format(parseMonthKey(monthKey), "MMM yy", {
    locale: getDateFnsLocale(locale),
  });
}

/**
 * Format tanggal panjang: "24 Desember 2026" (id) atau "24 December 2026" (en).
 */
export function formatDateLong(
  dateStr: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  return format(parseISO(dateStr), "d MMMM yyyy", {
    locale: getDateFnsLocale(locale),
  });
}

/**
 * Format tanggal singkat: "24 Des 2026" (id) atau "24 Dec 2026" (en).
 */
export function formatDateShort(
  dateStr: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  return format(parseISO(dateStr), "d MMM yyyy", {
    locale: getDateFnsLocale(locale),
  });
}

/**
 * Format grup tanggal relatif: "Hari Ini"/"Today", "Kemarin"/"Yesterday", atau "20 Des 2026".
 */
export function formatRelativeDateGroup(
  dateStr: string,
  locale: Locale = DEFAULT_LOCALE
): string {
  const date = parseISO(dateStr);
  const { date: dateMessages } = getMessages(locale);
  if (isToday(date)) return dateMessages.today;
  if (isYesterday(date)) return dateMessages.yesterday;
  return format(date, "d MMM yyyy", { locale: getDateFnsLocale(locale) });
}

/**
 * Memajukan tanggal jatuh tempo transaksi berulang sesuai frekuensinya.
 */
export function advanceRecurringDate(
  dateStr: string,
  frequency: RecurringFrequency
): string {
  const current = parseISO(dateStr);
  switch (frequency) {
    case "daily":
      return formatDateISO(addDays(current, 1));
    case "weekly":
      return formatDateISO(addWeeks(current, 1));
    case "monthly":
      return formatDateISO(addMonths(current, 1));
    case "yearly":
      return formatDateISO(addYears(current, 1));
  }
}

export interface DueDateMeta {
  isDue: boolean;
  isOverdue: boolean;
  daysDiff: number;
  label: string;
}

/**
 * Menghitung metadata jatuh tempo jadwal transaksi berulang terhadap tanggal hari ini (ISO YYYY-MM-DD).
 */
export function getDueDateMeta(
  dueDateStr: string,
  todayISO: string,
  locale: Locale = DEFAULT_LOCALE
): DueDateMeta {
  const { date: dateMessages } = getMessages(locale);
  const daysDiff = differenceInCalendarDays(
    parseISO(dueDateStr),
    parseISO(todayISO)
  );

  if (daysDiff < 0) {
    return {
      isDue: true,
      isOverdue: true,
      daysDiff,
      label: interpolate(dateMessages.overdueDays, {
        days: Math.abs(daysDiff),
      }),
    };
  }
  if (daysDiff === 0) {
    return {
      isDue: true,
      isOverdue: false,
      daysDiff,
      label: dateMessages.dueToday,
    };
  }
  if (daysDiff === 1) {
    return {
      isDue: false,
      isOverdue: false,
      daysDiff,
      label: dateMessages.tomorrow,
    };
  }
  return {
    isDue: false,
    isOverdue: false,
    daysDiff,
    label: interpolate(dateMessages.inDays, { days: daysDiff }),
  };
}
