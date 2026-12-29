import { DEMO_STORAGE_KEY, DEMO_USER_ID } from "@/lib/constants";
import { advanceRecurringDate, formatDateISO } from "@/lib/format";
import { generateDemoDataset } from "@/lib/seed-data";
import type { FinanceRepository } from "@/lib/data/repository";
import type {
  Budget,
  Category,
  CreateCategoryInput,
  CreateRecurringInput,
  CreateTransactionInput,
  CreateWalletInput,
  DeleteResult,
  FinanceDataset,
  Profile,
  RecurringSchedule,
  Transaction,
  UpdateCategoryInput,
  UpdateProfileInput,
  UpdateRecurringInput,
  UpdateTransactionInput,
  UpdateWalletInput,
  UpsertBudgetInput,
  Wallet,
} from "@/types/finance";

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const r = (Math.random() * 16) | 0;
    const v = char === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function applyTransactionEffect(
  wallets: Wallet[],
  tx: Pick<Transaction, "type" | "amount" | "wallet_id" | "to_wallet_id">,
  direction: 1 | -1
): Wallet[] {
  const delta = tx.amount * direction;

  return wallets.map((wallet) => {
    if (tx.type === "income" && wallet.id === tx.wallet_id) {
      return { ...wallet, balance: wallet.balance + delta };
    }

    if (tx.type === "expense" && wallet.id === tx.wallet_id) {
      return { ...wallet, balance: wallet.balance - delta };
    }

    if (tx.type === "transfer") {
      if (wallet.id === tx.wallet_id) {
        return { ...wallet, balance: wallet.balance - delta };
      }
      if (tx.to_wallet_id && wallet.id === tx.to_wallet_id) {
        return { ...wallet, balance: wallet.balance + delta };
      }
    }

    return wallet;
  });
}

export class DemoRepository implements FinanceRepository {
  private memoryFallback: FinanceDataset | null = null;

  private readStore(): FinanceDataset {
    if (typeof window === "undefined") {
      if (!this.memoryFallback) {
        this.memoryFallback = generateDemoDataset(DEMO_USER_ID);
      }
      return this.memoryFallback;
    }

    try {
      const raw = window.localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as FinanceDataset;
        if (
          parsed &&
          Array.isArray(parsed.wallets) &&
          Array.isArray(parsed.categories) &&
          Array.isArray(parsed.transactions) &&
          Array.isArray(parsed.budgets) &&
          Array.isArray(parsed.recurringSchedules)
        ) {
          return parsed;
        }
      }
    } catch {
      // Jika localStorage korup/tidak tersedia, buat ulang seed demo
    }

    const seeded = generateDemoDataset(DEMO_USER_ID);
    this.writeStore(seeded);
    return seeded;
  }

  private writeStore(dataset: FinanceDataset): void {
    this.memoryFallback = dataset;
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(dataset));
    } catch {
      // Abaikan jika quota storage penuh
    }
  }

  async loadAll(): Promise<FinanceDataset> {
    return this.readStore();
  }

  async resetDemoData(): Promise<FinanceDataset> {
    const fresh = generateDemoDataset(DEMO_USER_ID);
    this.writeStore(fresh);
    return fresh;
  }

  async updateProfile(_input: UpdateProfileInput): Promise<Profile> {
    void _input;
    throw new Error("Profil tidak dapat diubah pada Mode Demo.");
  }

  // --------------------------------------------------------------------------
  // Wallets
  // --------------------------------------------------------------------------

  async createWallet(input: CreateWalletInput): Promise<Wallet> {
    if (!Number.isFinite(input.balance) || Math.round(input.balance) < 0) {
      throw new Error("Saldo dompet tidak boleh kurang dari Rp 0.");
    }

    const data = this.readStore();
    const now = new Date().toISOString();

    const wallet: Wallet = {
      id: generateId(),
      user_id: DEMO_USER_ID,
      name: input.name.trim(),
      type: input.type,
      balance: Math.round(input.balance),
      color: input.color,
      icon: input.icon,
      is_archived: false,
      created_at: now,
      updated_at: now,
    };

    this.writeStore({
      ...data,
      wallets: [...data.wallets, wallet],
    });

    return wallet;
  }

  async updateWallet(id: string, input: UpdateWalletInput): Promise<Wallet> {
    if (
      input.balance !== undefined &&
      (!Number.isFinite(input.balance) || Math.round(input.balance) < 0)
    ) {
      throw new Error("Saldo dompet tidak boleh kurang dari Rp 0.");
    }

    const data = this.readStore();
    const now = new Date().toISOString();
    let updated: Wallet | null = null;

    const wallets = data.wallets.map((w) => {
      if (w.id !== id) return w;
      updated = {
        ...w,
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.balance !== undefined
          ? { balance: Math.round(input.balance) }
          : {}),
        ...(input.color !== undefined ? { color: input.color } : {}),
        ...(input.icon !== undefined ? { icon: input.icon } : {}),
        ...(input.is_archived !== undefined
          ? { is_archived: input.is_archived }
          : {}),
        updated_at: now,
      };
      return updated;
    });

    if (!updated) {
      throw new Error("Dompet tidak ditemukan.");
    }

    this.writeStore({ ...data, wallets });
    return updated;
  }

  async deleteWallet(id: string): Promise<DeleteResult> {
    const data = this.readStore();
    const isReferenced =
      data.transactions.some(
        (tx) => tx.wallet_id === id || tx.to_wallet_id === id
      ) || data.recurringSchedules.some((s) => s.wallet_id === id);

    if (isReferenced) {
      await this.updateWallet(id, { is_archived: true });
      return { action: "archived" };
    }

    this.writeStore({
      ...data,
      wallets: data.wallets.filter((w) => w.id !== id),
    });

    return { action: "deleted" };
  }

  // --------------------------------------------------------------------------
  // Categories
  // --------------------------------------------------------------------------

  async createCategory(input: CreateCategoryInput): Promise<Category> {
    const data = this.readStore();
    const normalizedName = input.name.trim().toLowerCase();

    const duplicate = data.categories.find(
      (c) =>
        !c.is_archived &&
        c.type === input.type &&
        c.name.trim().toLowerCase() === normalizedName
    );
    if (duplicate) {
      throw new Error(
        `Kategori "${input.name.trim()}" sudah ada di daftar ${
          input.type === "income" ? "Pemasukan" : "Pengeluaran"
        }.`
      );
    }

    const category: Category = {
      id: generateId(),
      user_id: DEMO_USER_ID,
      name: input.name.trim(),
      type: input.type,
      color: input.color,
      icon: input.icon,
      is_default: input.is_default ?? false,
      is_archived: false,
      created_at: new Date().toISOString(),
    };

    this.writeStore({
      ...data,
      categories: [...data.categories, category],
    });

    return category;
  }

  async updateCategory(
    id: string,
    input: UpdateCategoryInput
  ): Promise<Category> {
    const data = this.readStore();
    const existing = data.categories.find((c) => c.id === id);
    if (!existing) {
      throw new Error("Kategori tidak ditemukan.");
    }

    const nextName = input.name !== undefined ? input.name.trim() : existing.name;
    const nextType = input.type ?? existing.type;

    if (!input.is_archived) {
      const duplicate = data.categories.find(
        (c) =>
          c.id !== id &&
          !c.is_archived &&
          c.type === nextType &&
          c.name.trim().toLowerCase() === nextName.toLowerCase()
      );
      if (duplicate) {
        throw new Error(
          `Kategori "${nextName}" sudah ada di daftar ${
            nextType === "income" ? "Pemasukan" : "Pengeluaran"
          }.`
        );
      }
    }

    let updated: Category | null = null;
    const categories = data.categories.map((c) => {
      if (c.id !== id) return c;
      updated = {
        ...c,
        name: nextName,
        type: nextType,
        ...(input.color !== undefined ? { color: input.color } : {}),
        ...(input.icon !== undefined ? { icon: input.icon } : {}),
        ...(input.is_archived !== undefined
          ? { is_archived: input.is_archived }
          : {}),
      };
      return updated;
    });

    this.writeStore({ ...data, categories });
    return updated!;
  }

  async deleteCategory(id: string): Promise<DeleteResult> {
    const data = this.readStore();
    const isReferenced =
      data.transactions.some((tx) => tx.category_id === id) ||
      data.budgets.some((b) => b.category_id === id) ||
      data.recurringSchedules.some((s) => s.category_id === id);

    if (isReferenced) {
      await this.updateCategory(id, { is_archived: true });
      return { action: "archived" };
    }

    this.writeStore({
      ...data,
      categories: data.categories.filter((c) => c.id !== id),
    });

    return { action: "deleted" };
  }

  // --------------------------------------------------------------------------
  // Transactions (dengan rekonsiliasi saldo dompet atomik)
  // --------------------------------------------------------------------------

  async createTransaction(input: CreateTransactionInput): Promise<Transaction> {
    const data = this.readStore();
    const now = new Date().toISOString();

    const transaction: Transaction = {
      id: generateId(),
      user_id: DEMO_USER_ID,
      type: input.type,
      amount: Math.round(input.amount),
      wallet_id: input.wallet_id,
      to_wallet_id: input.type === "transfer" ? (input.to_wallet_id ?? null) : null,
      category_id: input.type === "transfer" ? null : (input.category_id ?? null),
      date: input.date,
      note: input.note?.trim() ? input.note.trim() : null,
      recurring_id: input.recurring_id ?? null,
      created_at: now,
      updated_at: now,
    };

    const wallets = applyTransactionEffect(data.wallets, transaction, 1);

    this.writeStore({
      ...data,
      wallets,
      transactions: [transaction, ...data.transactions],
    });

    return transaction;
  }

  async updateTransaction(
    id: string,
    input: UpdateTransactionInput
  ): Promise<Transaction> {
    const data = this.readStore();
    const existing = data.transactions.find((t) => t.id === id);
    if (!existing) {
      throw new Error("Transaksi tidak ditemukan.");
    }

    const nextType = input.type ?? existing.type;
    const updated: Transaction = {
      ...existing,
      type: nextType,
      amount:
        input.amount !== undefined
          ? Math.round(input.amount)
          : existing.amount,
      wallet_id: input.wallet_id ?? existing.wallet_id,
      to_wallet_id:
        nextType === "transfer"
          ? (input.to_wallet_id ?? existing.to_wallet_id)
          : null,
      category_id:
        nextType === "transfer"
          ? null
          : (input.category_id ?? existing.category_id),
      date: input.date ?? existing.date,
      note:
        input.note !== undefined
          ? input.note?.trim()
            ? input.note.trim()
            : null
          : existing.note,
      updated_at: new Date().toISOString(),
    };

    // Revert efek lama, lalu terapkan efek baru
    const revertedWallets = applyTransactionEffect(data.wallets, existing, -1);
    const wallets = applyTransactionEffect(revertedWallets, updated, 1);

    this.writeStore({
      ...data,
      wallets,
      transactions: data.transactions.map((t) => (t.id === id ? updated : t)),
    });

    return updated;
  }

  async deleteTransaction(id: string): Promise<void> {
    const data = this.readStore();
    const existing = data.transactions.find((t) => t.id === id);
    if (!existing) return;

    const wallets = applyTransactionEffect(data.wallets, existing, -1);

    this.writeStore({
      ...data,
      wallets,
      transactions: data.transactions.filter((t) => t.id !== id),
    });
  }

  // --------------------------------------------------------------------------
  // Budgets
  // --------------------------------------------------------------------------

  async upsertBudget(input: UpsertBudgetInput): Promise<Budget> {
    const data = this.readStore();
    const now = new Date().toISOString();

    const existing = data.budgets.find(
      (b) => b.category_id === input.category_id && b.month === input.month
    );

    if (existing) {
      const updated: Budget = {
        ...existing,
        amount: Math.round(input.amount),
        updated_at: now,
      };
      this.writeStore({
        ...data,
        budgets: data.budgets.map((b) => (b.id === existing.id ? updated : b)),
      });
      return updated;
    }

    const created: Budget = {
      id: generateId(),
      user_id: DEMO_USER_ID,
      category_id: input.category_id,
      month: input.month,
      amount: Math.round(input.amount),
      created_at: now,
      updated_at: now,
    };

    this.writeStore({
      ...data,
      budgets: [...data.budgets, created],
    });

    return created;
  }

  async deleteBudget(id: string): Promise<void> {
    const data = this.readStore();
    this.writeStore({
      ...data,
      budgets: data.budgets.filter((b) => b.id !== id),
    });
  }

  async copyBudgetsFromMonth(
    sourceMonth: string,
    targetMonth: string
  ): Promise<Budget[]> {
    const data = this.readStore();
    const sourceBudgets = data.budgets.filter((b) => b.month === sourceMonth);
    if (sourceBudgets.length === 0) return [];

    const existingTargetCategoryIds = new Set(
      data.budgets
        .filter((b) => b.month === targetMonth)
        .map((b) => b.category_id)
    );

    const now = new Date().toISOString();
    const newBudgets: Budget[] = sourceBudgets
      .filter((b) => !existingTargetCategoryIds.has(b.category_id))
      .map((b) => ({
        id: generateId(),
        user_id: DEMO_USER_ID,
        category_id: b.category_id,
        month: targetMonth,
        amount: b.amount,
        created_at: now,
        updated_at: now,
      }));

    if (newBudgets.length === 0) return [];

    this.writeStore({
      ...data,
      budgets: [...data.budgets, ...newBudgets],
    });

    return newBudgets;
  }

  // --------------------------------------------------------------------------
  // Recurring Schedules
  // --------------------------------------------------------------------------

  async createRecurringSchedule(
    input: CreateRecurringInput
  ): Promise<RecurringSchedule> {
    const data = this.readStore();
    const now = new Date().toISOString();

    const schedule: RecurringSchedule = {
      id: generateId(),
      user_id: DEMO_USER_ID,
      title: input.title.trim(),
      type: input.type,
      amount: Math.round(input.amount),
      wallet_id: input.wallet_id,
      category_id: input.category_id,
      frequency: input.frequency,
      next_due_date: input.next_due_date,
      note: input.note?.trim() ? input.note.trim() : null,
      is_active: input.is_active ?? true,
      created_at: now,
      updated_at: now,
    };

    this.writeStore({
      ...data,
      recurringSchedules: [...data.recurringSchedules, schedule],
    });

    return schedule;
  }

  async updateRecurringSchedule(
    id: string,
    input: UpdateRecurringInput
  ): Promise<RecurringSchedule> {
    const data = this.readStore();
    const now = new Date().toISOString();
    let updated: RecurringSchedule | null = null;

    const recurringSchedules = data.recurringSchedules.map((s) => {
      if (s.id !== id) return s;
      updated = {
        ...s,
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.type !== undefined ? { type: input.type } : {}),
        ...(input.amount !== undefined
          ? { amount: Math.round(input.amount) }
          : {}),
        ...(input.wallet_id !== undefined ? { wallet_id: input.wallet_id } : {}),
        ...(input.category_id !== undefined
          ? { category_id: input.category_id }
          : {}),
        ...(input.frequency !== undefined ? { frequency: input.frequency } : {}),
        ...(input.next_due_date !== undefined
          ? { next_due_date: input.next_due_date }
          : {}),
        ...(input.note !== undefined
          ? { note: input.note?.trim() ? input.note.trim() : null }
          : {}),
        ...(input.is_active !== undefined ? { is_active: input.is_active } : {}),
        updated_at: now,
      };
      return updated;
    });

    if (!updated) {
      throw new Error("Jadwal transaksi berulang tidak ditemukan.");
    }

    this.writeStore({ ...data, recurringSchedules });
    return updated;
  }

  async deleteRecurringSchedule(id: string): Promise<void> {
    const data = this.readStore();
    this.writeStore({
      ...data,
      recurringSchedules: data.recurringSchedules.filter((s) => s.id !== id),
    });
  }

  async confirmRecurringSchedule(
    id: string,
    dateOverride?: string
  ): Promise<{ transaction: Transaction; schedule: RecurringSchedule }> {
    const data = this.readStore();
    const schedule = data.recurringSchedules.find((s) => s.id === id);
    if (!schedule) {
      throw new Error("Jadwal transaksi berulang tidak ditemukan.");
    }

    const txDate = dateOverride ?? formatDateISO(new Date());
    const transaction = await this.createTransaction({
      type: schedule.type,
      amount: schedule.amount,
      wallet_id: schedule.wallet_id,
      category_id: schedule.category_id,
      date: txDate,
      note: schedule.note
        ? `${schedule.title} | ${schedule.note}`
        : schedule.title,
      recurring_id: schedule.id,
    });

    const nextDate = advanceRecurringDate(
      schedule.next_due_date,
      schedule.frequency
    );
    const updatedSchedule = await this.updateRecurringSchedule(id, {
      next_due_date: nextDate,
    });

    return { transaction, schedule: updatedSchedule };
  }

  async skipRecurringSchedule(id: string): Promise<RecurringSchedule> {
    const data = this.readStore();
    const schedule = data.recurringSchedules.find((s) => s.id === id);
    if (!schedule) {
      throw new Error("Jadwal transaksi berulang tidak ditemukan.");
    }

    const nextDate = advanceRecurringDate(
      schedule.next_due_date,
      schedule.frequency
    );

    return this.updateRecurringSchedule(id, { next_due_date: nextDate });
  }
}
