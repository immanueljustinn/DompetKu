import type { DeepString } from "@/lib/i18n/types";
import type { IdMessages } from "@/lib/i18n/messages/id";
import { enCore } from "@/lib/i18n/messages/en/core";
import { enSettings } from "@/lib/i18n/messages/en/settings";
import { enDashboard } from "@/lib/i18n/messages/en/dashboard";
import { enTransactions } from "@/lib/i18n/messages/en/transactions";
import { enWallets } from "@/lib/i18n/messages/en/wallets";
import { enCategories } from "@/lib/i18n/messages/en/categories";
import { enBudgets } from "@/lib/i18n/messages/en/budgets";
import { enRecurring } from "@/lib/i18n/messages/en/recurring";
import { enPublic } from "@/lib/i18n/messages/en/public";

export const enMessages: DeepString<IdMessages> = {
  ...enCore,
  settings: enSettings,
  dashboard: enDashboard,
  transactions: enTransactions,
  wallets: enWallets,
  categories: enCategories,
  budgets: enBudgets,
  recurring: enRecurring,
  ...enPublic,
};
