import { subDays } from "date-fns";
import { formatDateISO } from "@/lib/format";
import type { Locale } from "@/lib/i18n";
import type {
  Category,
  CategoryType,
  TransactionType,
  Wallet,
  WalletType,
} from "@/types/finance";

export const SCAN_NOTE_MAX_LENGTH = 250;
export const DEMO_SCAN_DAILY_LIMIT = 3;

export interface ScanWalletContext {
  id: string;
  name: string;
  type: WalletType;
}

export interface ScanCategoryContext {
  id: string;
  name: string;
  type: CategoryType;
}

export type ScanConfidence = "high" | "medium" | "low";

export type ScannedFieldKey =
  | "type"
  | "amount"
  | "wallet_id"
  | "to_wallet_id"
  | "category_id"
  | "date"
  | "note";

export interface ScannedTransactionResult {
  type: TransactionType;
  amount: number;
  wallet_id: string | null;
  to_wallet_id: string | null;
  category_id: string | null;
  date: string | null;
  note: string | null;
  merchant: string | null;
  confidence: ScanConfidence;
  fields_to_review: ScannedFieldKey[];
  source: "gemini" | "demo_preset";
}

export type ScanApiErrorCode =
  | "unauthorized"
  | "rate_limited"
  | "invalid_input"
  | "not_a_transaction"
  | "unreadable_amount"
  | "missing_api_key"
  | "ai_failed";

export interface ScanRateLimitInfo {
  remaining: number;
  limit: number;
  resetAt: string;
}

export interface ScanStatusResponse {
  mode: "supabase" | "demo";
  configured: boolean;
  rateLimit: ScanRateLimitInfo | null;
}

export interface ScanApiSuccessResponse {
  data: ScannedTransactionResult;
  rateLimit: ScanRateLimitInfo | null;
}

export interface ScanApiErrorResponse {
  errorCode: ScanApiErrorCode;
  message?: string;
  rateLimit?: ScanRateLimitInfo | null;
}

export const DEMO_SCAN_PRESET_IDS = [
  "coffee_receipt",
  "bank_transfer",
  "qris_shopping",
] as const;

export type DemoScanPresetId = (typeof DEMO_SCAN_PRESET_IDS)[number];

/**
 * Merapikan whitespace dan membatasi catatan hasil scan agar selalu <= 250 karakter.
 */
export function truncateScanNote(
  raw: string | null | undefined
): string | null {
  if (!raw) return null;
  const normalized = raw.replace(/\s+/g, " ").trim();
  if (!normalized) return null;
  if (normalized.length <= SCAN_NOTE_MAX_LENGTH) return normalized;
  return `${normalized.slice(0, SCAN_NOTE_MAX_LENGTH - 3).trimEnd()}...`;
}

function findWalletByPreference(
  wallets: Wallet[],
  preferredTypes: WalletType[],
  keywords: string[],
  excludeId?: string
): Wallet | undefined {
  const active = wallets.filter(
    (w) => !w.is_archived && (!excludeId || w.id !== excludeId)
  );
  if (active.length === 0) return undefined;

  const loweredKeywords = keywords.map((k) => k.toLowerCase());
  const byKeyword = active.find((w) =>
    loweredKeywords.some((kw) => w.name.toLowerCase().includes(kw))
  );
  if (byKeyword) return byKeyword;

  for (const preferredType of preferredTypes) {
    const byType = active.find((w) => w.type === preferredType);
    if (byType) return byType;
  }

  return active[0];
}

function findCategoryByKeywords(
  categories: Category[],
  type: CategoryType,
  keywords: string[]
): Category | undefined {
  const active = categories.filter((c) => !c.is_archived && c.type === type);
  if (active.length === 0) return undefined;

  const loweredKeywords = keywords.map((k) => k.toLowerCase());
  const matched = active.find((c) =>
    loweredKeywords.some((kw) => c.name.toLowerCase().includes(kw))
  );
  return matched ?? active[0];
}

/**
 * Membangun hasil simulasi preset untuk Mode Demo agar recruiter/pengunjung
 * dapat langsung mencoba alur auto-fill tanpa memotong kuota API Gemini.
 */
export function buildDemoPresetScanResult(
  presetId: DemoScanPresetId,
  wallets: Wallet[],
  categories: Category[],
  locale: Locale
): ScannedTransactionResult {
  const todayISO = formatDateISO(new Date());
  const yesterdayISO = formatDateISO(subDays(new Date(), 1));
  const isEn = locale === "en";

  if (presetId === "coffee_receipt") {
    const wallet = findWalletByPreference(
      wallets,
      ["ewallet", "cash", "bank"],
      ["gopay", "ovo", "dana", "e-wallet", "ewallet", "tunai"]
    );
    const category = findCategoryByKeywords(categories, "expense", [
      "makan",
      "minum",
      "kopi",
      "food",
      "drink",
    ]);
    const fieldsToReview: ScannedFieldKey[] = [];
    if (!wallet) fieldsToReview.push("wallet_id");
    if (!category) fieldsToReview.push("category_id");

    return {
      type: "expense",
      amount: 47000,
      wallet_id: wallet?.id ?? null,
      to_wallet_id: null,
      category_id: category?.id ?? null,
      date: todayISO,
      merchant: "Kopi Kenangan",
      note: truncateScanNote(
        isEn
          ? "Kopi Kenangan: 1x Iced Latte (Rp 24,000), 1x Butter Toast (Rp 18,000), tax Rp 5,000"
          : "Kopi Kenangan: 1x Kopi Susu (Rp 24.000), 1x Roti Panggang (Rp 18.000), pajak Rp 5.000"
      ),
      confidence: "high",
      fields_to_review: fieldsToReview,
      source: "demo_preset",
    };
  }

  if (presetId === "bank_transfer") {
    const activeWallets = wallets.filter((w) => !w.is_archived);
    if (activeWallets.length >= 2) {
      const sourceWallet = findWalletByPreference(
        activeWallets,
        ["bank", "cash", "ewallet"],
        ["bca", "mandiri", "bri", "bni", "bank"]
      );
      const targetWallet = findWalletByPreference(
        activeWallets,
        ["ewallet", "bank", "cash"],
        ["gopay", "ovo", "dana", "e-wallet", "ewallet"],
        sourceWallet?.id
      );
      const fieldsToReview: ScannedFieldKey[] = [];
      if (!sourceWallet) fieldsToReview.push("wallet_id");
      if (!targetWallet) fieldsToReview.push("to_wallet_id");

      return {
        type: "transfer",
        amount: 252500,
        wallet_id: sourceWallet?.id ?? null,
        to_wallet_id: targetWallet?.id ?? null,
        category_id: null,
        date: todayISO,
        merchant: targetWallet?.name ?? "E-Wallet",
        note: truncateScanNote(
          isEn
            ? `Top up ${targetWallet?.name ?? "E-Wallet"} from ${sourceWallet?.name ?? "Bank"} (principal Rp 250,000 + admin fee Rp 2,500)`
            : `Top up ${targetWallet?.name ?? "E-Wallet"} dari ${sourceWallet?.name ?? "Bank"} (pokok Rp 250.000 + admin Rp 2.500)`
        ),
        confidence: "high",
        fields_to_review: fieldsToReview,
        source: "demo_preset",
      };
    }

    // Fallback aman jika user Demo menghapus dompet hingga tersisa < 2
    const fallbackWallet = activeWallets[0];
    const fallbackCategory = findCategoryByKeywords(categories, "expense", [
      "lain",
      "other",
      "belanja",
    ]);
    return {
      type: "expense",
      amount: 252500,
      wallet_id: fallbackWallet?.id ?? null,
      to_wallet_id: null,
      category_id: fallbackCategory?.id ?? null,
      date: todayISO,
      merchant: "Transfer Bank",
      note: truncateScanNote(
        isEn
          ? "Bank transfer (principal Rp 250,000 + admin fee Rp 2,500)"
          : "Transfer bank (pokok Rp 250.000 + admin Rp 2.500)"
      ),
      confidence: "medium",
      fields_to_review: ["category_id"],
      source: "demo_preset",
    };
  }

  // qris_shopping
  const wallet = findWalletByPreference(
    wallets,
    ["bank", "ewallet", "cash"],
    ["bca", "mandiri", "bank", "gopay", "qris"]
  );
  const category = findCategoryByKeywords(categories, "expense", [
    "belanja",
    "groseri",
    "shop",
    "grocer",
  ]);
  const fieldsToReview: ScannedFieldKey[] = [];
  if (!wallet) fieldsToReview.push("wallet_id");
  if (!category) fieldsToReview.push("category_id");

  return {
    type: "expense",
    amount: 135000,
    wallet_id: wallet?.id ?? null,
    to_wallet_id: null,
    category_id: category?.id ?? null,
    date: yesterdayISO,
    merchant: "Indomaret",
    note: truncateScanNote(
      isEn
        ? "QRIS Indomaret: Rice 5kg, Cooking Oil 2L, Detergent (promo discount Rp 10,000)"
        : "QRIS Indomaret: Beras 5kg, Minyak 2L, Deterjen (diskon promo Rp 10.000)"
    ),
    confidence: "high",
    fields_to_review: fieldsToReview,
    source: "demo_preset",
  };
}
