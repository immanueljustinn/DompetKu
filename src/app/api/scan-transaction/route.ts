import { NextResponse, type NextRequest } from "next/server";
import {
  GoogleGenAI,
  MediaResolution,
  ThinkingLevel,
  Type,
  type Schema,
} from "@google/genai";
import { z } from "zod";
import { DEMO_MODE_COOKIE } from "@/lib/supabase/middleware";
import { createClient } from "@/lib/supabase/server";
import {
  truncateScanNote,
  type ScanApiErrorCode,
  type ScanRateLimitInfo,
  type ScannedFieldKey,
  type ScannedTransactionResult,
} from "@/lib/scan-transaction";
import {
  consumeDemoRateLimit,
  getClientIp,
  peekDemoRateLimit,
} from "@/lib/server/scan-rate-limit";

const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // 4 MB pascakompresi
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MAX_AMOUNT_IDR = 1_000_000_000_000;

const scanContextSchema = z.object({
  wallets: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        name: z.string().trim().min(1).max(80),
        type: z.enum(["cash", "bank", "ewallet"]),
      })
    )
    .max(100),
  categories: z
    .array(
      z.object({
        id: z.string().trim().min(1),
        name: z.string().trim().min(1).max(80),
        type: z.enum(["income", "expense"]),
      })
    )
    .max(200),
  todayISO: z.string().regex(ISO_DATE_REGEX),
  locale: z.enum(["id", "en"]).default("id"),
});

const geminiOutputSchema = z.object({
  is_transaction: z.boolean(),
  type: z.enum(["expense", "income", "transfer"]).nullable().optional(),
  amount: z.number().nullable().optional(),
  wallet_id: z.string().nullable().optional(),
  to_wallet_id: z.string().nullable().optional(),
  category_id: z.string().nullable().optional(),
  date: z.string().nullable().optional(),
  merchant: z.string().nullable().optional(),
  note: z.string().nullable().optional(),
  confidence: z.enum(["high", "medium", "low"]).optional(),
  uncertain_fields: z.array(z.string()).optional(),
});

const GEMINI_RESPONSE_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    is_transaction: {
      type: Type.BOOLEAN,
      description:
        "True if the image is a financial receipt, payment proof, e-wallet/QRIS receipt, or bank transfer screenshot. False otherwise.",
    },
    type: {
      type: Type.STRING,
      enum: ["expense", "income", "transfer"],
      nullable: true,
    },
    amount: {
      type: Type.NUMBER,
      nullable: true,
      description:
        "Final net total amount paid or received in integer IDR, including admin fees, tax, delivery fees, minus discounts.",
    },
    wallet_id: {
      type: Type.STRING,
      nullable: true,
      description:
        "Exact ID of the matching source/primary wallet from the provided user wallet list, or null if uncertain.",
    },
    to_wallet_id: {
      type: Type.STRING,
      nullable: true,
      description:
        "Exact ID of the matching destination wallet from the provided user wallet list ONLY when type is transfer, otherwise null.",
    },
    category_id: {
      type: Type.STRING,
      nullable: true,
      description:
        "Exact ID of the matching category from the provided user category list matching the transaction type (null when type is transfer).",
    },
    date: {
      type: Type.STRING,
      nullable: true,
      description:
        "Transaction date in YYYY-MM-DD format, or null if unreadable or absent.",
    },
    merchant: {
      type: Type.STRING,
      nullable: true,
      description: "Merchant, store, bank, or counterparty name if visible.",
    },
    note: {
      type: Type.STRING,
      nullable: true,
      description:
        "Concise summary under 250 chars containing merchant, brief purchased items, and any admin fee or discount details.",
    },
    confidence: {
      type: Type.STRING,
      enum: ["high", "medium", "low"],
    },
    uncertain_fields: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: [
          "type",
          "amount",
          "wallet_id",
          "to_wallet_id",
          "category_id",
          "date",
          "note",
        ],
      },
    },
  },
  required: ["is_transaction", "confidence", "uncertain_fields"],
};

const VALID_FIELD_KEYS = new Set<ScannedFieldKey>([
  "type",
  "amount",
  "wallet_id",
  "to_wallet_id",
  "category_id",
  "date",
  "note",
]);

function isValidCalendarDate(isoDate: string): boolean {
  if (!ISO_DATE_REGEX.test(isoDate)) return false;
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function errorResponse(
  status: number,
  errorCode: ScanApiErrorCode,
  rateLimit: ScanRateLimitInfo | null = null,
  message?: string
) {
  return NextResponse.json(
    {
      errorCode,
      ...(message ? { message } : {}),
      rateLimit,
    },
    { status }
  );
}

async function resolveRequestAccess(request: NextRequest): Promise<
  | { authorized: true; mode: "supabase"; userId: string }
  | { authorized: true; mode: "demo"; userId: null }
  | { authorized: false; mode: null; userId: null }
> {
  const isDemoCookie =
    request.cookies.get(DEMO_MODE_COOKIE)?.value === "true";

  const supabaseConfigured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
  const hasSupabaseSessionCookie = request.cookies
    .getAll()
    .some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("auth-token"));

  if (supabaseConfigured && hasSupabaseSessionCookie) {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        return { authorized: true, mode: "supabase", userId: user.id };
      }
    } catch {
      // Fallback ke pengecekan Mode Demo di bawah jika sesi Supabase gagal dibaca
    }
  }

  if (isDemoCookie) {
    return { authorized: true, mode: "demo", userId: null };
  }

  return { authorized: false, mode: null, userId: null };
}

function buildExtractionPrompt(
  context: z.infer<typeof scanContextSchema>
): string {
  const noteLanguage =
    context.locale === "en" ? "English" : "Bahasa Indonesia";

  return [
    "You extract a single personal finance transaction from an image (Indonesian retail/restaurant receipt, thermal receipt, QRIS payment proof, e-wallet screenshot such as GoPay/OVO/DANA/ShopeePay, or Indonesian m-banking screenshot such as BCA/Mandiri/BRI/BNI/BSI/SeaBank/Jago/Jenius).",
    "",
    "User active wallets (use ONLY exact id values from this list, never invent IDs):",
    JSON.stringify(context.wallets),
    "",
    "User active categories (use ONLY exact id values from this list, matching type income or expense):",
    JSON.stringify(context.categories),
    "",
    `Reference today date (WIB): ${context.todayISO}.`,
    `Language for note summary: ${noteLanguage}.`,
    "",
    "Extraction rules:",
    "1. If the image is clearly NOT a receipt, bill, payment proof, or bank/e-wallet transaction (e.g. selfie, scenery, random photo, meme, blank screen), set is_transaction=false.",
    "2. Amount MUST be the final net total actually paid or received in integer IDR (include admin fee, tax, service charge, delivery fee, and subtract discounts/vouchers). Do NOT confuse account balance, change/kembalian, or transaction reference numbers with the transaction amount. If total amount cannot be read at all, set amount=null.",
    "3. Transaction type classification:",
    '   - Use "transfer" ONLY when the screenshot shows a transfer/top-up where BOTH source account and destination account clearly match TWO DIFFERENT wallets in the user wallet list.',
    '   - If a bank/e-wallet transfer pays another person, store, bill, or unknown recipient, classify it as "expense".',
    '   - If the screenshot shows money received (incoming transfer, salary, refund, cashback credited), classify it as "income".',
    '   - For retail/food/QRIS receipts, classify as "expense".',
    "4. Match wallet_id (and to_wallet_id if transfer) using bank/e-wallet/payment method cues in the image against the user wallet list. If uncertain or payment method is not shown, set to null and include the field in uncertain_fields.",
    '5. When type is "income" or "expense", match category_id to the best category of the SAME type. When type is "transfer", set category_id=null.',
    "6. Extract date in YYYY-MM-DD format. If day and month are visible without a year, infer the year using Reference today date. If no date is visible, set date=null and add 'date' to uncertain_fields.",
    `7. Write note in ${noteLanguage}, plain and concise (strictly <= 250 characters): include merchant/counterparty name, key purchased items (if receipt), and brief admin fee or discount note when relevant. Do not use em-dash characters.`,
    "8. List any field you are unsure about in uncertain_fields so the user knows to verify it.",
  ].join("\n");
}

export async function GET(request: NextRequest) {
  const access = await resolveRequestAccess(request);
  if (!access.authorized) {
    return errorResponse(401, "unauthorized");
  }

  const rateLimit =
    access.mode === "demo" ? peekDemoRateLimit(getClientIp(request)) : null;

  return NextResponse.json({
    mode: access.mode,
    configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    rateLimit,
  });
}

export async function POST(request: NextRequest) {
  const access = await resolveRequestAccess(request);
  if (!access.authorized) {
    return errorResponse(401, "unauthorized");
  }

  const clientIp = getClientIp(request);
  let rateLimit: ScanRateLimitInfo | null =
    access.mode === "demo" ? peekDemoRateLimit(clientIp) : null;

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return errorResponse(503, "missing_api_key", rateLimit);
  }

  // Validasi FormData sebelum memotong kuota Mode Demo
  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return errorResponse(400, "invalid_input", rateLimit);
  }

  const imageEntry = formData.get("image");
  const contextEntry = formData.get("context");

  if (!(imageEntry instanceof File) || typeof contextEntry !== "string") {
    return errorResponse(400, "invalid_input", rateLimit);
  }

  const mimeType = imageEntry.type.toLowerCase();
  if (
    !ALLOWED_MIME_TYPES.has(mimeType) ||
    imageEntry.size <= 0 ||
    imageEntry.size > MAX_UPLOAD_BYTES
  ) {
    return errorResponse(400, "invalid_input", rateLimit);
  }

  let parsedContext: z.infer<typeof scanContextSchema>;
  try {
    const rawContext = JSON.parse(contextEntry);
    const validated = scanContextSchema.safeParse(rawContext);
    if (!validated.success) {
      return errorResponse(400, "invalid_input", rateLimit);
    }
    parsedContext = validated.data;
  } catch {
    return errorResponse(400, "invalid_input", rateLimit);
  }

  // Cek kuota harian Mode Demo (dipotong hanya jika Gemini berhasil merespons)
  if (access.mode === "demo" && rateLimit && rateLimit.remaining <= 0) {
    return errorResponse(429, "rate_limited", rateLimit);
  }

  // Gambar hanya hidup di memori selama request lalu dibuang (tidak pernah disimpan)
  const imageBuffer = Buffer.from(await imageEntry.arrayBuffer());
  const imageBase64 = imageBuffer.toString("base64");
  const modelName = process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: modelName,
      contents: [
        {
          inlineData: {
            mimeType,
            data: imageBase64,
          },
        },
        {
          text: buildExtractionPrompt(parsedContext),
        },
      ],
      config: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: GEMINI_RESPONSE_SCHEMA,
        mediaResolution: MediaResolution.MEDIA_RESOLUTION_MEDIUM,
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MINIMAL,
        },
      },
    });

    if (access.mode === "demo") {
      const quota = consumeDemoRateLimit(clientIp);
      rateLimit = quota.info;
    }

    const rawText = response.text;
    if (!rawText) {
      return errorResponse(502, "ai_failed", rateLimit);
    }

    const rawJson = JSON.parse(rawText);
    const validatedOutput = geminiOutputSchema.safeParse(rawJson);
    if (!validatedOutput.success) {
      return errorResponse(502, "ai_failed", rateLimit);
    }

    const extracted = validatedOutput.data;

    if (!extracted.is_transaction) {
      return errorResponse(422, "not_a_transaction", rateLimit);
    }

    const roundedAmount =
      typeof extracted.amount === "number" && Number.isFinite(extracted.amount)
        ? Math.round(extracted.amount)
        : 0;

    if (roundedAmount <= 0 || roundedAmount > MAX_AMOUNT_IDR) {
      return errorResponse(422, "unreadable_amount", rateLimit);
    }

    // Sanitasi ID dompet & kategori terhadap daftar milik user + aturan integritas tipe
    const walletIds = new Set(parsedContext.wallets.map((w) => w.id));
    const categoryById = new Map(
      parsedContext.categories.map((c) => [c.id, c])
    );

    const fieldsToReview = new Set<ScannedFieldKey>();
    for (const field of extracted.uncertain_fields ?? []) {
      if (VALID_FIELD_KEYS.has(field as ScannedFieldKey)) {
        fieldsToReview.add(field as ScannedFieldKey);
      }
    }

    let type = extracted.type ?? "expense";
    if (!extracted.type) {
      fieldsToReview.add("type");
    }

    // Jika transfer tetapi user memiliki < 2 dompet, turunkan ke expense agar form tetap valid
    if (type === "transfer" && parsedContext.wallets.length < 2) {
      type = "expense";
      fieldsToReview.add("type");
    }

    const walletId =
      extracted.wallet_id && walletIds.has(extracted.wallet_id)
        ? extracted.wallet_id
        : null;
    if (!walletId) {
      fieldsToReview.add("wallet_id");
    }

    let toWalletId: string | null = null;
    let categoryId: string | null = null;

    if (type === "transfer") {
      if (
        extracted.to_wallet_id &&
        walletIds.has(extracted.to_wallet_id) &&
        extracted.to_wallet_id !== walletId
      ) {
        toWalletId = extracted.to_wallet_id;
      } else {
        fieldsToReview.add("to_wallet_id");
      }
      fieldsToReview.delete("category_id");
    } else {
      const matchedCategory = extracted.category_id
        ? categoryById.get(extracted.category_id)
        : undefined;
      if (matchedCategory && matchedCategory.type === type) {
        categoryId = matchedCategory.id;
      } else {
        fieldsToReview.add("category_id");
      }
      fieldsToReview.delete("to_wallet_id");
    }

    const validDate =
      extracted.date && isValidCalendarDate(extracted.date)
        ? extracted.date
        : null;
    if (!validDate) {
      fieldsToReview.add("date");
    }

    const sanitizedNote = truncateScanNote(extracted.note);
    const sanitizedMerchant = extracted.merchant?.trim()
      ? extracted.merchant.trim().slice(0, 80)
      : null;

    const result: ScannedTransactionResult = {
      type,
      amount: roundedAmount,
      wallet_id: walletId,
      to_wallet_id: toWalletId,
      category_id: categoryId,
      date: validDate,
      note: sanitizedNote,
      merchant: sanitizedMerchant,
      confidence: extracted.confidence ?? "medium",
      fields_to_review: Array.from(fieldsToReview),
      source: "gemini",
    };

    return NextResponse.json({
      data: result,
      rateLimit,
    });
  } catch (error) {
    console.error("[scan-transaction] Gemini extraction error:", error);
    return errorResponse(502, "ai_failed", rateLimit);
  }
}
