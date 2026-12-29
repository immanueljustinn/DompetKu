export type WalletType = "cash" | "bank" | "ewallet";

export type CategoryType = "income" | "expense";

export type TransactionType = "income" | "expense" | "transfer";

export type RecurringFrequency = "daily" | "weekly" | "monthly" | "yearly";

export type DataMode = "demo" | "supabase";

export type BudgetHealthStatus = "safe" | "warning" | "exceeded";

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface Wallet {
  id: string;
  user_id: string;
  name: string;
  type: WalletType;
  balance: number;
  color: string;
  icon: string;
  is_archived: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  user_id: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
  is_default: boolean;
  is_archived: boolean;
  created_at: string;
}

export interface Transaction {
  id: string;
  user_id: string;
  type: TransactionType;
  amount: number;
  wallet_id: string;
  to_wallet_id: string | null;
  category_id: string | null;
  /** Format ISO date: YYYY-MM-DD */
  date: string;
  note: string | null;
  recurring_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface Budget {
  id: string;
  user_id: string;
  category_id: string;
  /** Format bulan kalender: YYYY-MM */
  month: string;
  amount: number;
  created_at: string;
  updated_at: string;
}

export interface RecurringSchedule {
  id: string;
  user_id: string;
  title: string;
  type: CategoryType;
  amount: number;
  wallet_id: string;
  category_id: string;
  frequency: RecurringFrequency;
  /** Format ISO date: YYYY-MM-DD */
  next_due_date: string;
  note: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// ============================================================================
// Input / DTO Types
// ============================================================================

export interface CreateWalletInput {
  name: string;
  type: WalletType;
  balance: number;
  color: string;
  icon: string;
}

export interface UpdateWalletInput {
  name?: string;
  type?: WalletType;
  balance?: number;
  color?: string;
  icon?: string;
  is_archived?: boolean;
}

export interface UpdateProfileInput {
  full_name: string;
  avatar_url?: string | null;
}

export interface CreateCategoryInput {
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
  is_default?: boolean;
}

export interface OnboardingSetupInput {
  wallets: CreateWalletInput[];
  categories: CreateCategoryInput[];
}

export interface UpdateCategoryInput {
  name?: string;
  type?: CategoryType;
  color?: string;
  icon?: string;
  is_archived?: boolean;
}

export interface CreateTransactionInput {
  type: TransactionType;
  amount: number;
  wallet_id: string;
  to_wallet_id?: string | null;
  category_id?: string | null;
  date: string;
  note?: string | null;
  recurring_id?: string | null;
}

export interface UpdateTransactionInput {
  type?: TransactionType;
  amount?: number;
  wallet_id?: string;
  to_wallet_id?: string | null;
  category_id?: string | null;
  date?: string;
  note?: string | null;
}

export interface UpsertBudgetInput {
  category_id: string;
  month: string;
  amount: number;
}

export interface CreateRecurringInput {
  title: string;
  type: CategoryType;
  amount: number;
  wallet_id: string;
  category_id: string;
  frequency: RecurringFrequency;
  next_due_date: string;
  note?: string | null;
  is_active?: boolean;
}

export interface UpdateRecurringInput {
  title?: string;
  type?: CategoryType;
  amount?: number;
  wallet_id?: string;
  category_id?: string;
  frequency?: RecurringFrequency;
  next_due_date?: string;
  note?: string | null;
  is_active?: boolean;
}

// ============================================================================
// Filter, Snapshot & Derived Analytics Types
// ============================================================================

export interface TransactionFilter {
  /** Format YYYY-MM, kosongkan untuk semua bulan */
  month?: string;
  type?: TransactionType | "all";
  walletId?: string | "all";
  categoryId?: string | "all";
  search?: string;
}

export interface DashboardSummary {
  totalBalance: number;
  monthlyIncome: number;
  monthlyExpense: number;
  netCashflow: number;
  transactionCount: number;
}

export interface MonthlyCashflowPoint {
  month: string;
  label: string;
  income: number;
  expense: number;
  net: number;
}

export interface CategorySpendingItem {
  categoryId: string;
  categoryName: string;
  color: string;
  icon: string;
  amount: number;
  percentage: number;
  transactionCount: number;
}

export interface BudgetProgressItem {
  budget: Budget;
  category: Category | null;
  spent: number;
  remaining: number;
  percentage: number;
  status: BudgetHealthStatus;
}

export interface FinanceDataset {
  profile: Profile | null;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringSchedules: RecurringSchedule[];
}

export interface DeleteResult {
  action: "deleted" | "archived";
}
