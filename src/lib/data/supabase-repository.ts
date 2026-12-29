import { createClient } from "@/lib/supabase/client";
import { advanceRecurringDate, formatDateISO } from "@/lib/format";
import {
  createStarterWalletsAndCategories,
  generateDemoDatasetWithOpeningBalances,
} from "@/lib/seed-data";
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
  OnboardingSetupInput,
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

function normalizeWallet(row: Wallet): Wallet {
  return { ...row, balance: Number(row.balance) };
}

function normalizeTransaction(row: Transaction): Transaction {
  return { ...row, amount: Number(row.amount) };
}

function normalizeBudget(row: Budget): Budget {
  return { ...row, amount: Number(row.amount) };
}

function normalizeRecurring(row: RecurringSchedule): RecurringSchedule {
  return { ...row, amount: Number(row.amount) };
}

export class SupabaseRepository implements FinanceRepository {
  private readonly userId: string;

  constructor(userId: string) {
    this.userId = userId;
  }

  private get client() {
    return createClient();
  }

  async loadAll(): Promise<FinanceDataset> {
    const supabase = this.client;

    const [
      profileRes,
      walletsRes,
      categoriesRes,
      transactionsRes,
      budgetsRes,
      recurringRes,
    ] = await Promise.all([
      supabase
        .from("profiles")
        .select("*")
        .eq("id", this.userId)
        .maybeSingle(),
      supabase
        .from("wallets")
        .select("*")
        .eq("user_id", this.userId)
        .order("created_at", { ascending: true }),
      supabase
        .from("categories")
        .select("*")
        .eq("user_id", this.userId)
        .order("created_at", { ascending: true }),
      supabase
        .from("transactions")
        .select("*")
        .eq("user_id", this.userId)
        .order("date", { ascending: false })
        .order("created_at", { ascending: false }),
      supabase
        .from("budgets")
        .select("*")
        .eq("user_id", this.userId)
        .order("month", { ascending: false }),
      supabase
        .from("recurring_schedules")
        .select("*")
        .eq("user_id", this.userId)
        .order("next_due_date", { ascending: true }),
    ]);

    if (profileRes.error) throw new Error(profileRes.error.message);
    if (walletsRes.error) throw new Error(walletsRes.error.message);
    if (categoriesRes.error) throw new Error(categoriesRes.error.message);
    if (transactionsRes.error) throw new Error(transactionsRes.error.message);
    if (budgetsRes.error) throw new Error(budgetsRes.error.message);
    if (recurringRes.error) throw new Error(recurringRes.error.message);

    return {
      profile: (profileRes.data as Profile | null) ?? null,
      wallets: ((walletsRes.data ?? []) as Wallet[]).map(normalizeWallet),
      categories: (categoriesRes.data ?? []) as Category[],
      transactions: ((transactionsRes.data ?? []) as Transaction[]).map(
        normalizeTransaction
      ),
      budgets: ((budgetsRes.data ?? []) as Budget[]).map(normalizeBudget),
      recurringSchedules: (
        (recurringRes.data ?? []) as RecurringSchedule[]
      ).map(normalizeRecurring),
    };
  }

  // --------------------------------------------------------------------------
  // Profile & Avatar (Supabase Storage bucket 'avatars')
  // --------------------------------------------------------------------------

  async uploadAvatar(blob: Blob, contentType: string): Promise<string> {
    const supabase = this.client;
    const isWebp = contentType === "image/webp";
    const ext = isWebp ? "webp" : "jpg";
    const altExt = isWebp ? "jpg" : "webp";
    const filePath = `${this.userId}/avatar.${ext}`;
    const stalePath = `${this.userId}/avatar.${altExt}`;

    const { error: uploadError } = await supabase.storage
      .from("avatars")
      .upload(filePath, blob, {
        contentType,
        upsert: true,
        cacheControl: "3600",
      });

    if (uploadError) {
      throw new Error(uploadError.message);
    }

    // Bersihkan ekstensi lama jika sebelumnya tersimpan dengan format berbeda
    await supabase.storage.from("avatars").remove([stalePath]);

    const {
      data: { publicUrl },
    } = supabase.storage.from("avatars").getPublicUrl(filePath);

    return `${publicUrl}?v=${Date.now()}`;
  }

  async deleteAvatar(): Promise<void> {
    const supabase = this.client;
    const { error } = await supabase.storage
      .from("avatars")
      .remove([`${this.userId}/avatar.webp`, `${this.userId}/avatar.jpg`]);

    // Abaikan error jika file memang tidak ada di Storage (mis. avatar sebelumnya dari Google OAuth)
    if (error && !/not found/i.test(error.message)) {
      throw new Error(error.message);
    }
  }

  async updateProfile(input: UpdateProfileInput): Promise<Profile> {
    const payload: {
      id: string;
      full_name: string;
      avatar_url?: string | null;
    } = {
      id: this.userId,
      full_name: input.full_name.trim(),
    };

    if (input.avatar_url !== undefined) {
      payload.avatar_url = input.avatar_url;
    }

    const { data, error } = await this.client
      .from("profiles")
      .upsert(payload, { onConflict: "id" })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as Profile;
  }

  // --------------------------------------------------------------------------
  // Onboarding Seed Helpers (User Google Baru)
  // --------------------------------------------------------------------------

  async seedUserWithSetup(input: OnboardingSetupInput): Promise<FinanceDataset> {
    const supabase = this.client;

    if (input.wallets.length === 0) {
      throw new Error("Minimal satu dompet harus dibuat.");
    }

    if (input.categories.length === 0) {
      throw new Error("Minimal satu kategori harus dipilih.");
    }

    for (const wallet of input.wallets) {
      if (!Number.isFinite(wallet.balance) || Math.round(wallet.balance) < 0) {
        throw new Error(
          `Saldo awal dompet "${wallet.name.trim()}" tidak boleh kurang dari Rp 0.`
        );
      }
    }

    const { error: walletsError } = await supabase.from("wallets").insert(
      input.wallets.map((w) => ({
        user_id: this.userId,
        name: w.name.trim(),
        type: w.type,
        balance: Math.round(w.balance),
        color: w.color,
        icon: w.icon,
        is_archived: false,
      }))
    );
    if (walletsError) throw new Error(walletsError.message);

    const { error: categoriesError } = await supabase.from("categories").insert(
      input.categories.map((c) => ({
        user_id: this.userId,
        name: c.name.trim(),
        type: c.type,
        color: c.color,
        icon: c.icon,
        is_default: c.is_default ?? true,
        is_archived: false,
      }))
    );
    if (categoriesError) throw new Error(categoriesError.message);

    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(
        { id: this.userId, onboarding_completed: true },
        { onConflict: "id" }
      );
    if (profileError) throw new Error(profileError.message);

    return this.loadAll();
  }

  async seedUserEmpty(): Promise<FinanceDataset> {
    const supabase = this.client;
    const { wallets, categories } = createStarterWalletsAndCategories(
      this.userId
    );

    const { error: walletsError } = await supabase.from("wallets").insert(
      wallets.map((w) => ({
        id: w.id,
        user_id: this.userId,
        name: w.name,
        type: w.type,
        balance: w.balance,
        color: w.color,
        icon: w.icon,
        is_archived: false,
      }))
    );
    if (walletsError) throw new Error(walletsError.message);

    const { error: categoriesError } = await supabase.from("categories").insert(
      categories.map((c) => ({
        id: c.id,
        user_id: this.userId,
        name: c.name,
        type: c.type,
        color: c.color,
        icon: c.icon,
        is_default: true,
        is_archived: false,
      }))
    );
    if (categoriesError) throw new Error(categoriesError.message);

    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(
        { id: this.userId, onboarding_completed: true },
        { onConflict: "id" }
      );
    if (profileError) throw new Error(profileError.message);

    return this.loadAll();
  }

  async seedUserWithDemoData(): Promise<FinanceDataset> {
    const supabase = this.client;
    const { dataset, openingBalances } =
      generateDemoDatasetWithOpeningBalances(this.userId);

    // 1. Insert dompet dengan saldo pembuka (trigger DB akan menyinkronkan efek transaksi)
    const { error: walletsError } = await supabase.from("wallets").insert(
      dataset.wallets.map((w) => ({
        id: w.id,
        user_id: this.userId,
        name: w.name,
        type: w.type,
        balance: openingBalances[w.id] ?? 0,
        color: w.color,
        icon: w.icon,
        is_archived: false,
      }))
    );
    if (walletsError) throw new Error(walletsError.message);

    // 2. Insert 14 kategori bawaan
    const { error: categoriesError } = await supabase.from("categories").insert(
      dataset.categories.map((c) => ({
        id: c.id,
        user_id: this.userId,
        name: c.name,
        type: c.type,
        color: c.color,
        icon: c.icon,
        is_default: c.is_default,
        is_archived: false,
      }))
    );
    if (categoriesError) throw new Error(categoriesError.message);

    // 3. Insert jadwal rutin
    const { error: recurringError } = await supabase
      .from("recurring_schedules")
      .insert(
        dataset.recurringSchedules.map((s) => ({
          id: s.id,
          user_id: this.userId,
          title: s.title,
          type: s.type,
          amount: s.amount,
          wallet_id: s.wallet_id,
          category_id: s.category_id,
          frequency: s.frequency,
          next_due_date: s.next_due_date,
          note: s.note,
          is_active: s.is_active,
        }))
      );
    if (recurringError) throw new Error(recurringError.message);

    // 4. Insert transaksi (trigger sync_wallet_balance otomatis menghitung saldo akhir)
    const { error: txError } = await supabase.from("transactions").insert(
      dataset.transactions.map((tx) => ({
        id: tx.id,
        user_id: this.userId,
        type: tx.type,
        amount: tx.amount,
        wallet_id: tx.wallet_id,
        to_wallet_id: tx.to_wallet_id,
        category_id: tx.category_id,
        date: tx.date,
        note: tx.note,
        recurring_id: tx.recurring_id,
      }))
    );
    if (txError) throw new Error(txError.message);

    // 5. Insert budgets bulan berjalan
    const { error: budgetError } = await supabase.from("budgets").insert(
      dataset.budgets.map((b) => ({
        id: b.id,
        user_id: this.userId,
        category_id: b.category_id,
        month: b.month,
        amount: b.amount,
      }))
    );
    if (budgetError) throw new Error(budgetError.message);

    // 6. Tandai onboarding selesai
    const { error: profileError } = await supabase
      .from("profiles")
      .upsert(
        { id: this.userId, onboarding_completed: true },
        { onConflict: "id" }
      );
    if (profileError) throw new Error(profileError.message);

    return this.loadAll();
  }

  // --------------------------------------------------------------------------
  // Wallets
  // --------------------------------------------------------------------------

  async createWallet(input: CreateWalletInput): Promise<Wallet> {
    if (!Number.isFinite(input.balance) || Math.round(input.balance) < 0) {
      throw new Error("Saldo dompet tidak boleh kurang dari Rp 0.");
    }

    const { data, error } = await this.client
      .from("wallets")
      .insert({
        user_id: this.userId,
        name: input.name.trim(),
        type: input.type,
        balance: Math.round(input.balance),
        color: input.color,
        icon: input.icon,
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return normalizeWallet(data as Wallet);
  }

  async updateWallet(id: string, input: UpdateWalletInput): Promise<Wallet> {
    if (
      input.balance !== undefined &&
      (!Number.isFinite(input.balance) || Math.round(input.balance) < 0)
    ) {
      throw new Error("Saldo dompet tidak boleh kurang dari Rp 0.");
    }

    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.type !== undefined) payload.type = input.type;
    if (input.balance !== undefined) payload.balance = Math.round(input.balance);
    if (input.color !== undefined) payload.color = input.color;
    if (input.icon !== undefined) payload.icon = input.icon;
    if (input.is_archived !== undefined) payload.is_archived = input.is_archived;

    const { data, error } = await this.client
      .from("wallets")
      .update(payload)
      .eq("id", id)
      .eq("user_id", this.userId)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return normalizeWallet(data as Wallet);
  }

  async deleteWallet(id: string): Promise<DeleteResult> {
    const supabase = this.client;
    const { error } = await supabase
      .from("wallets")
      .delete()
      .eq("id", id)
      .eq("user_id", this.userId);

    if (error) {
      // Kode Postgres 23503 = foreign_key_violation -> arsipkan agar histori tetap utuh
      if (error.code === "23503") {
        await this.updateWallet(id, { is_archived: true });
        return { action: "archived" };
      }
      throw new Error(error.message);
    }

    return { action: "deleted" };
  }

  // --------------------------------------------------------------------------
  // Categories
  // --------------------------------------------------------------------------

  async createCategory(input: CreateCategoryInput): Promise<Category> {
    const supabase = this.client;
    const trimmedName = input.name.trim();

    // Cek duplikat nama pada tipe yang sama
    const { data: existingList, error: checkError } = await supabase
      .from("categories")
      .select("id, name")
      .eq("user_id", this.userId)
      .eq("type", input.type)
      .eq("is_archived", false);

    if (checkError) throw new Error(checkError.message);

    const isDuplicate = (existingList ?? []).some(
      (c) => c.name.trim().toLowerCase() === trimmedName.toLowerCase()
    );
    if (isDuplicate) {
      throw new Error(
        `Kategori "${trimmedName}" sudah ada di daftar ${
          input.type === "income" ? "Pemasukan" : "Pengeluaran"
        }.`
      );
    }

    const { data, error } = await supabase
      .from("categories")
      .insert({
        user_id: this.userId,
        name: trimmedName,
        type: input.type,
        color: input.color,
        icon: input.icon,
        is_default: input.is_default ?? false,
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as Category;
  }

  async updateCategory(
    id: string,
    input: UpdateCategoryInput
  ): Promise<Category> {
    const supabase = this.client;
    const payload: Record<string, unknown> = {};
    if (input.name !== undefined) payload.name = input.name.trim();
    if (input.type !== undefined) payload.type = input.type;
    if (input.color !== undefined) payload.color = input.color;
    if (input.icon !== undefined) payload.icon = input.icon;
    if (input.is_archived !== undefined) payload.is_archived = input.is_archived;

    if (input.name !== undefined && !input.is_archived) {
      const { data: current } = await supabase
        .from("categories")
        .select("type")
        .eq("id", id)
        .eq("user_id", this.userId)
        .single();

      const targetType = input.type ?? current?.type;
      if (targetType) {
        const { data: siblings } = await supabase
          .from("categories")
          .select("id, name")
          .eq("user_id", this.userId)
          .eq("type", targetType)
          .eq("is_archived", false)
          .neq("id", id);

        const isDuplicate = (siblings ?? []).some(
          (c) =>
            c.name.trim().toLowerCase() === input.name!.trim().toLowerCase()
        );
        if (isDuplicate) {
          throw new Error(
            `Kategori "${input.name.trim()}" sudah ada di daftar ${
              targetType === "income" ? "Pemasukan" : "Pengeluaran"
            }.`
          );
        }
      }
    }

    const { data, error } = await supabase
      .from("categories")
      .update(payload)
      .eq("id", id)
      .eq("user_id", this.userId)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return data as Category;
  }

  async deleteCategory(id: string): Promise<DeleteResult> {
    const { error } = await this.client
      .from("categories")
      .delete()
      .eq("id", id)
      .eq("user_id", this.userId);

    if (error) {
      if (error.code === "23503") {
        await this.updateCategory(id, { is_archived: true });
        return { action: "archived" };
      }
      throw new Error(error.message);
    }

    return { action: "deleted" };
  }

  // --------------------------------------------------------------------------
  // Transactions (saldo dompet otomatis disinkronkan oleh trigger PostgreSQL)
  // --------------------------------------------------------------------------

  async createTransaction(input: CreateTransactionInput): Promise<Transaction> {
    const { data, error } = await this.client
      .from("transactions")
      .insert({
        user_id: this.userId,
        type: input.type,
        amount: Math.round(input.amount),
        wallet_id: input.wallet_id,
        to_wallet_id:
          input.type === "transfer" ? (input.to_wallet_id ?? null) : null,
        category_id:
          input.type === "transfer" ? null : (input.category_id ?? null),
        date: input.date,
        note: input.note?.trim() ? input.note.trim() : null,
        recurring_id: input.recurring_id ?? null,
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return normalizeTransaction(data as Transaction);
  }

  async updateTransaction(
    id: string,
    input: UpdateTransactionInput
  ): Promise<Transaction> {
    const payload: Record<string, unknown> = {};
    if (input.type !== undefined) payload.type = input.type;
    if (input.amount !== undefined) payload.amount = Math.round(input.amount);
    if (input.wallet_id !== undefined) payload.wallet_id = input.wallet_id;
    if (input.date !== undefined) payload.date = input.date;
    if (input.note !== undefined) {
      payload.note = input.note?.trim() ? input.note.trim() : null;
    }

    if (input.type === "transfer") {
      payload.to_wallet_id = input.to_wallet_id ?? null;
      payload.category_id = null;
    } else if (input.type === "income" || input.type === "expense") {
      payload.to_wallet_id = null;
      payload.category_id = input.category_id ?? null;
    } else {
      if (input.to_wallet_id !== undefined) {
        payload.to_wallet_id = input.to_wallet_id;
      }
      if (input.category_id !== undefined) {
        payload.category_id = input.category_id;
      }
    }

    const { data, error } = await this.client
      .from("transactions")
      .update(payload)
      .eq("id", id)
      .eq("user_id", this.userId)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return normalizeTransaction(data as Transaction);
  }

  async deleteTransaction(id: string): Promise<void> {
    const { error } = await this.client
      .from("transactions")
      .delete()
      .eq("id", id)
      .eq("user_id", this.userId);

    if (error) throw new Error(error.message);
  }

  // --------------------------------------------------------------------------
  // Budgets
  // --------------------------------------------------------------------------

  async upsertBudget(input: UpsertBudgetInput): Promise<Budget> {
    const { data, error } = await this.client
      .from("budgets")
      .upsert(
        {
          user_id: this.userId,
          category_id: input.category_id,
          month: input.month,
          amount: Math.round(input.amount),
        },
        { onConflict: "user_id,category_id,month" }
      )
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return normalizeBudget(data as Budget);
  }

  async deleteBudget(id: string): Promise<void> {
    const { error } = await this.client
      .from("budgets")
      .delete()
      .eq("id", id)
      .eq("user_id", this.userId);

    if (error) throw new Error(error.message);
  }

  async copyBudgetsFromMonth(
    sourceMonth: string,
    targetMonth: string
  ): Promise<Budget[]> {
    const supabase = this.client;
    const { data: sourceRows, error: srcError } = await supabase
      .from("budgets")
      .select("*")
      .eq("user_id", this.userId)
      .eq("month", sourceMonth);

    if (srcError) throw new Error(srcError.message);
    if (!sourceRows || sourceRows.length === 0) return [];

    const { data: targetRows, error: tgtError } = await supabase
      .from("budgets")
      .select("category_id")
      .eq("user_id", this.userId)
      .eq("month", targetMonth);

    if (tgtError) throw new Error(tgtError.message);

    const existingIds = new Set((targetRows ?? []).map((r) => r.category_id));
    const toInsert = (sourceRows as Budget[])
      .filter((r) => !existingIds.has(r.category_id))
      .map((r) => ({
        user_id: this.userId,
        category_id: r.category_id,
        month: targetMonth,
        amount: Number(r.amount),
      }));

    if (toInsert.length === 0) return [];

    const { data: inserted, error: insertError } = await supabase
      .from("budgets")
      .insert(toInsert)
      .select("*");

    if (insertError) throw new Error(insertError.message);
    return ((inserted ?? []) as Budget[]).map(normalizeBudget);
  }

  // --------------------------------------------------------------------------
  // Recurring Schedules
  // --------------------------------------------------------------------------

  async createRecurringSchedule(
    input: CreateRecurringInput
  ): Promise<RecurringSchedule> {
    const { data, error } = await this.client
      .from("recurring_schedules")
      .insert({
        user_id: this.userId,
        title: input.title.trim(),
        type: input.type,
        amount: Math.round(input.amount),
        wallet_id: input.wallet_id,
        category_id: input.category_id,
        frequency: input.frequency,
        next_due_date: input.next_due_date,
        note: input.note?.trim() ? input.note.trim() : null,
        is_active: input.is_active ?? true,
      })
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return normalizeRecurring(data as RecurringSchedule);
  }

  async updateRecurringSchedule(
    id: string,
    input: UpdateRecurringInput
  ): Promise<RecurringSchedule> {
    const payload: Record<string, unknown> = {};
    if (input.title !== undefined) payload.title = input.title.trim();
    if (input.type !== undefined) payload.type = input.type;
    if (input.amount !== undefined) payload.amount = Math.round(input.amount);
    if (input.wallet_id !== undefined) payload.wallet_id = input.wallet_id;
    if (input.category_id !== undefined) payload.category_id = input.category_id;
    if (input.frequency !== undefined) payload.frequency = input.frequency;
    if (input.next_due_date !== undefined) {
      payload.next_due_date = input.next_due_date;
    }
    if (input.note !== undefined) {
      payload.note = input.note?.trim() ? input.note.trim() : null;
    }
    if (input.is_active !== undefined) payload.is_active = input.is_active;

    const { data, error } = await this.client
      .from("recurring_schedules")
      .update(payload)
      .eq("id", id)
      .eq("user_id", this.userId)
      .select("*")
      .single();

    if (error) throw new Error(error.message);
    return normalizeRecurring(data as RecurringSchedule);
  }

  async deleteRecurringSchedule(id: string): Promise<void> {
    const { error } = await this.client
      .from("recurring_schedules")
      .delete()
      .eq("id", id)
      .eq("user_id", this.userId);

    if (error) throw new Error(error.message);
  }

  async confirmRecurringSchedule(
    id: string,
    dateOverride?: string
  ): Promise<{ transaction: Transaction; schedule: RecurringSchedule }> {
    const { data: current, error: fetchError } = await this.client
      .from("recurring_schedules")
      .select("*")
      .eq("id", id)
      .eq("user_id", this.userId)
      .single();

    if (fetchError || !current) {
      throw new Error(
        fetchError?.message ?? "Jadwal transaksi berulang tidak ditemukan."
      );
    }

    const schedule = normalizeRecurring(current as RecurringSchedule);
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
    const { data: current, error: fetchError } = await this.client
      .from("recurring_schedules")
      .select("*")
      .eq("id", id)
      .eq("user_id", this.userId)
      .single();

    if (fetchError || !current) {
      throw new Error(
        fetchError?.message ?? "Jadwal transaksi berulang tidak ditemukan."
      );
    }

    const schedule = normalizeRecurring(current as RecurringSchedule);
    const nextDate = advanceRecurringDate(
      schedule.next_due_date,
      schedule.frequency
    );

    return this.updateRecurringSchedule(id, { next_due_date: nextDate });
  }
}
