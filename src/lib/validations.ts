import { z } from "zod";
import { DEFAULT_LOCALE, getMessages, type Locale } from "@/lib/i18n";

const hexColorRegex = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;
const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const monthKeyRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export function createWalletSchema(locale: Locale = DEFAULT_LOCALE) {
  const v = getMessages(locale).validation;
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, v.walletNameRequired)
      .max(50, v.walletNameMax),
    type: z.enum(["cash", "bank", "ewallet"], {
      message: v.walletTypeInvalid,
    }),
    balance: z
      .number({ message: v.balanceNumber })
      .int(v.balanceInt)
      .min(0, v.balanceMin)
      .max(1_000_000_000_000, v.balanceMax),
    color: z.string().regex(hexColorRegex, v.colorInvalid),
    icon: z.string().trim().min(1, v.walletIconRequired),
  });
}

export const walletSchema = createWalletSchema("id");
export type WalletFormValues = z.infer<typeof walletSchema>;

export function createCategorySchema(locale: Locale = DEFAULT_LOCALE) {
  const v = getMessages(locale).validation;
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, v.categoryNameRequired)
      .max(40, v.categoryNameMax),
    type: z.enum(["income", "expense"], {
      message: v.categoryTypeInvalid,
    }),
    color: z.string().regex(hexColorRegex, v.colorInvalid),
    icon: z.string().trim().min(1, v.categoryIconRequired),
  });
}

export const categorySchema = createCategorySchema("id");
export type CategoryFormValues = z.infer<typeof categorySchema>;

export function createTransactionSchema(locale: Locale = DEFAULT_LOCALE) {
  const v = getMessages(locale).validation;
  return z
    .object({
      type: z.enum(["income", "expense", "transfer"], {
        message: v.transactionTypeInvalid,
      }),
      amount: z
        .number({ message: v.amountNumber })
        .int(v.amountInt)
        .positive(v.amountPositive)
        .max(1_000_000_000_000, v.amountMax),
      wallet_id: z.string().trim().min(1, v.walletRequired),
      to_wallet_id: z.string().trim().nullable().optional(),
      category_id: z.string().trim().nullable().optional(),
      date: z.string().regex(isoDateRegex, v.dateFormat),
      note: z
        .string()
        .trim()
        .max(250, v.noteMax)
        .nullable()
        .optional(),
    })
    .superRefine((data, ctx) => {
      if (data.type === "transfer") {
        if (!data.to_wallet_id) {
          ctx.addIssue({
            code: "custom",
            path: ["to_wallet_id"],
            message: v.toWalletRequired,
          });
        } else if (data.to_wallet_id === data.wallet_id) {
          ctx.addIssue({
            code: "custom",
            path: ["to_wallet_id"],
            message: v.toWalletSame,
          });
        }
      } else if (!data.category_id) {
        ctx.addIssue({
          code: "custom",
          path: ["category_id"],
          message: v.categoryRequired,
        });
      }
    });
}

export const transactionSchema = createTransactionSchema("id");
export type TransactionFormValues = z.infer<typeof transactionSchema>;

export function createBudgetSchema(locale: Locale = DEFAULT_LOCALE) {
  const v = getMessages(locale).validation;
  return z.object({
    category_id: z.string().trim().min(1, v.budgetCategoryRequired),
    month: z.string().regex(monthKeyRegex, v.budgetMonthFormat),
    amount: z
      .number({ message: v.budgetAmountNumber })
      .int(v.budgetAmountInt)
      .positive(v.budgetAmountPositive)
      .max(1_000_000_000_000, v.budgetAmountMax),
  });
}

export const budgetSchema = createBudgetSchema("id");
export type BudgetFormValues = z.infer<typeof budgetSchema>;

export function createRecurringScheduleSchema(locale: Locale = DEFAULT_LOCALE) {
  const v = getMessages(locale).validation;
  return z.object({
    title: z
      .string()
      .trim()
      .min(1, v.recurringTitleRequired)
      .max(80, v.recurringTitleMax),
    type: z.enum(["income", "expense"], {
      message: v.recurringTypeInvalid,
    }),
    amount: z
      .number({ message: v.amountNumber })
      .int(v.amountInt)
      .positive(v.amountPositive)
      .max(1_000_000_000_000, v.recurringAmountMax),
    wallet_id: z.string().trim().min(1, v.recurringWalletRequired),
    category_id: z.string().trim().min(1, v.recurringCategoryRequired),
    frequency: z.enum(["daily", "weekly", "monthly", "yearly"], {
      message: v.recurringFrequencyInvalid,
    }),
    next_due_date: z.string().regex(isoDateRegex, v.recurringDueDateFormat),
    note: z
      .string()
      .trim()
      .max(250, v.noteMax)
      .nullable()
      .optional(),
    is_active: z.boolean(),
  });
}

export const recurringScheduleSchema = createRecurringScheduleSchema("id");
export type RecurringScheduleFormValues = z.infer<
  typeof recurringScheduleSchema
>;

export function createProfileSchema(locale: Locale = DEFAULT_LOCALE) {
  const v = getMessages(locale).validation;
  return z.object({
    full_name: z
      .string()
      .trim()
      .min(2, v.profileNameMin)
      .max(60, v.profileNameMax),
  });
}

export const profileSchema = createProfileSchema("id");
export type ProfileFormValues = z.infer<typeof profileSchema>;
