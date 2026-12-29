import {
  formatDateISO,
  formatShortMonthLabel,
  getRecentMonthKeys,
} from "@/lib/format";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n";
import type {
  Budget,
  BudgetHealthStatus,
  BudgetProgressItem,
  Category,
  CategorySpendingItem,
  CreateCategoryInput,
  CreateRecurringInput,
  CreateTransactionInput,
  CreateWalletInput,
  DashboardSummary,
  DeleteResult,
  FinanceDataset,
  MonthlyCashflowPoint,
  OnboardingSetupInput,
  Profile,
  RecurringSchedule,
  Transaction,
  TransactionFilter,
  UpdateCategoryInput,
  UpdateProfileInput,
  UpdateRecurringInput,
  UpdateTransactionInput,
  UpdateWalletInput,
  UpsertBudgetInput,
  Wallet,
} from "@/types/finance";

export interface FinanceRepository {
  loadAll(): Promise<FinanceDataset>;

  // Profile & Avatar
  updateProfile(input: UpdateProfileInput): Promise<Profile>;
  uploadAvatar?(blob: Blob, contentType: string): Promise<string>;
  deleteAvatar?(): Promise<void>;

  // Wallets
  createWallet(input: CreateWalletInput): Promise<Wallet>;
  updateWallet(id: string, input: UpdateWalletInput): Promise<Wallet>;
  deleteWallet(id: string): Promise<DeleteResult>;

  // Categories
  createCategory(input: CreateCategoryInput): Promise<Category>;
  updateCategory(id: string, input: UpdateCategoryInput): Promise<Category>;
  deleteCategory(id: string): Promise<DeleteResult>;

  // Transactions
  createTransaction(input: CreateTransactionInput): Promise<Transaction>;
  updateTransaction(
    id: string,
    input: UpdateTransactionInput
  ): Promise<Transaction>;
  deleteTransaction(id: string): Promise<void>;

  // Budgets
  upsertBudget(input: UpsertBudgetInput): Promise<Budget>;
  deleteBudget(id: string): Promise<void>;
  copyBudgetsFromMonth(
    sourceMonth: string,
    targetMonth: string
  ): Promise<Budget[]>;

  // Recurring Schedules
  createRecurringSchedule(
    input: CreateRecurringInput
  ): Promise<RecurringSchedule>;
  updateRecurringSchedule(
    id: string,
    input: UpdateRecurringInput
  ): Promise<RecurringSchedule>;
  deleteRecurringSchedule(id: string): Promise<void>;
  confirmRecurringSchedule(
    id: string,
    dateOverride?: string
  ): Promise<{ transaction: Transaction; schedule: RecurringSchedule }>;
  skipRecurringSchedule(id: string): Promise<RecurringSchedule>;

  // Demo / Onboarding lifecycle
  resetDemoData?(): Promise<FinanceDataset>;
  seedUserWithDemoData?(): Promise<FinanceDataset>;
  seedUserEmpty?(): Promise<FinanceDataset>;
  seedUserWithSetup?(input: OnboardingSetupInput): Promise<FinanceDataset>;
}

// ============================================================================
// Pure Analytics & Selector Helpers (dipakai bersama oleh Mode Demo & Supabase)
// ============================================================================

export function getBudgetHealthStatus(percentage: number): BudgetHealthStatus {
  if (percentage >= 100) return "exceeded";
  if (percentage >= 80) return "warning";
  return "safe";
}

export function filterTransactions(
  transactions: Transaction[],
  filter: TransactionFilter
): Transaction[] {
  const normalizedSearch = filter.search?.trim().toLowerCase() ?? "";

  return transactions
    .filter((tx) => {
      if (filter.month && !tx.date.startsWith(filter.month)) {
        return false;
      }

      if (filter.type && filter.type !== "all" && tx.type !== filter.type) {
        return false;
      }

      if (filter.walletId && filter.walletId !== "all") {
        const matchesWallet =
          tx.wallet_id === filter.walletId ||
          tx.to_wallet_id === filter.walletId;
        if (!matchesWallet) return false;
      }

      if (filter.categoryId && filter.categoryId !== "all") {
        if (tx.category_id !== filter.categoryId) return false;
      }

      if (normalizedSearch) {
        const noteMatch = (tx.note ?? "")
          .toLowerCase()
          .includes(normalizedSearch);
        if (!noteMatch) return false;
      }

      return true;
    })
    .sort((a, b) => {
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return b.created_at.localeCompare(a.created_at);
    });
}

/**
 * Menghitung 4 KPI utama Dashboard pada bulan terpilih.
 * Transaksi bertipe `transfer` selalu dikecualikan dari pemasukan & pengeluaran.
 */
export function computeDashboardSummary(
  wallets: Wallet[],
  transactions: Transaction[],
  monthKey: string
): DashboardSummary {
  const totalBalance = wallets
    .filter((w) => !w.is_archived)
    .reduce((sum, w) => sum + w.balance, 0);

  let monthlyIncome = 0;
  let monthlyExpense = 0;
  let transactionCount = 0;

  for (const tx of transactions) {
    if (!tx.date.startsWith(monthKey)) continue;
    transactionCount += 1;

    if (tx.type === "income") {
      monthlyIncome += tx.amount;
    } else if (tx.type === "expense") {
      monthlyExpense += tx.amount;
    }
  }

  return {
    totalBalance,
    monthlyIncome,
    monthlyExpense,
    netCashflow: monthlyIncome - monthlyExpense,
    transactionCount,
  };
}

/**
 * Menghitung tren Pemasukan vs Pengeluaran selama N bulan terakhir (default 6 bulan).
 * Transaksi `transfer` dikecualikan.
 */
export function computeMonthlyCashflow(
  transactions: Transaction[],
  currentMonthKey: string,
  monthsCount = 6,
  locale: Locale = DEFAULT_LOCALE
): MonthlyCashflowPoint[] {
  const monthKeys = getRecentMonthKeys(currentMonthKey, monthsCount);
  const buckets = new Map<string, { income: number; expense: number }>();

  for (const key of monthKeys) {
    buckets.set(key, { income: 0, expense: 0 });
  }

  for (const tx of transactions) {
    if (tx.type === "transfer") continue;
    const txMonth = tx.date.slice(0, 7);
    const bucket = buckets.get(txMonth);
    if (!bucket) continue;

    if (tx.type === "income") {
      bucket.income += tx.amount;
    } else if (tx.type === "expense") {
      bucket.expense += tx.amount;
    }
  }

  return monthKeys.map((month) => {
    const bucket = buckets.get(month) ?? { income: 0, expense: 0 };
    return {
      month,
      label: formatShortMonthLabel(month, locale),
      income: bucket.income,
      expense: bucket.expense,
      net: bucket.income - bucket.expense,
    };
  });
}

/**
 * Menghitung distribusi pengeluaran per kategori pada bulan terpilih.
 * Hanya menghitung transaksi bertipe `expense`.
 */
export function computeCategorySpending(
  transactions: Transaction[],
  categories: Category[],
  monthKey: string
): CategorySpendingItem[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const totals = new Map<string, { amount: number; count: number }>();
  let grandTotal = 0;

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    if (!tx.date.startsWith(monthKey)) continue;
    if (!tx.category_id) continue;

    grandTotal += tx.amount;
    const prev = totals.get(tx.category_id) ?? { amount: 0, count: 0 };
    totals.set(tx.category_id, {
      amount: prev.amount + tx.amount,
      count: prev.count + 1,
    });
  }

  const items: CategorySpendingItem[] = [];

  for (const [categoryId, stats] of totals.entries()) {
    const cat = categoryMap.get(categoryId);
    items.push({
      categoryId,
      categoryName: cat?.name ?? "Kategori Lain",
      color: cat?.color ?? "#6E655F",
      icon: cat?.icon ?? "tag",
      amount: stats.amount,
      percentage:
        grandTotal > 0
          ? Math.round((stats.amount / grandTotal) * 1000) / 10
          : 0,
      transactionCount: stats.count,
    });
  }

  return items.sort((a, b) => b.amount - a.amount);
}

/**
 * Menghitung realisasi anggaran per kategori pengeluaran pada bulan terpilih.
 * Transaksi `transfer` dan `income` dikecualikan.
 */
export function computeBudgetProgress(
  budgets: Budget[],
  transactions: Transaction[],
  categories: Category[],
  monthKey: string
): BudgetProgressItem[] {
  const categoryMap = new Map(categories.map((c) => [c.id, c]));
  const spentByCategory = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.type !== "expense") continue;
    if (!tx.date.startsWith(monthKey)) continue;
    if (!tx.category_id) continue;

    spentByCategory.set(
      tx.category_id,
      (spentByCategory.get(tx.category_id) ?? 0) + tx.amount
    );
  }

  return budgets
    .filter((b) => b.month === monthKey)
    .map((budget) => {
      const spent = spentByCategory.get(budget.category_id) ?? 0;
      const remaining = budget.amount - spent;
      const percentage =
        budget.amount > 0 ? Math.round((spent / budget.amount) * 100) : 0;

      return {
        budget,
        category: categoryMap.get(budget.category_id) ?? null,
        spent,
        remaining,
        percentage,
        status: getBudgetHealthStatus(percentage),
      };
    })
    .sort((a, b) => b.percentage - a.percentage);
}

/**
 * Mengembalikan jadwal transaksi berulang aktif yang sudah jatuh tempo (`next_due_date <= hari ini`).
 */
export function getDueRecurringSchedules(
  schedules: RecurringSchedule[],
  referenceDate: Date = new Date()
): RecurringSchedule[] {
  const todayISO = formatDateISO(referenceDate);

  return schedules
    .filter((item) => item.is_active && item.next_due_date <= todayISO)
    .sort((a, b) => a.next_due_date.localeCompare(b.next_due_date));
}
