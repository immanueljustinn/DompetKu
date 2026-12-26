import { idCore } from "@/lib/i18n/messages/id/core";
import { idSettings } from "@/lib/i18n/messages/id/settings";
import { idDashboard } from "@/lib/i18n/messages/id/dashboard";
import { idTransactions } from "@/lib/i18n/messages/id/transactions";
import { idWallets } from "@/lib/i18n/messages/id/wallets";
import { idCategories } from "@/lib/i18n/messages/id/categories";
import { idBudgets } from "@/lib/i18n/messages/id/budgets";
import { idRecurring } from "@/lib/i18n/messages/id/recurring";
import { idPublic } from "@/lib/i18n/messages/id/public";

export const idMessages = {
  ...idCore,
  settings: idSettings,
  dashboard: idDashboard,
  transactions: idTransactions,
  wallets: idWallets,
  categories: idCategories,
  budgets: idBudgets,
  recurring: idRecurring,
  ...idPublic,
} as const;

export type IdMessages = typeof idMessages;
