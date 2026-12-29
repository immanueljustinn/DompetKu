"use client";

import * as React from "react";
import { DemoRepository } from "@/lib/data/demo-repository";
import { SupabaseRepository } from "@/lib/data/supabase-repository";
import type { FinanceRepository } from "@/lib/data/repository";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { DEMO_MODE_COOKIE } from "@/lib/supabase/middleware";
import type {
  Budget,
  Category,
  CreateCategoryInput,
  CreateRecurringInput,
  CreateTransactionInput,
  CreateWalletInput,
  DataMode,
  DeleteResult,
  FinanceDataset,
  OnboardingSetupInput,
  Profile,
  RecurringSchedule,
  Transaction,
  UpdateCategoryInput,
  UpdateRecurringInput,
  UpdateTransactionInput,
  UpdateWalletInput,
  UpsertBudgetInput,
  Wallet,
} from "@/types/finance";

export interface AuthUserInfo {
  id: string;
  email: string | null;
  fullName: string | null;
  avatarUrl: string | null;
}

export interface UpdateProfileActionInput {
  full_name: string;
  avatarAction?: "keep" | "replace" | "remove";
  avatarBlob?: Blob | null;
  avatarContentType?: string | null;
}

export interface FinanceContextValue extends FinanceDataset {
  mode: DataMode;
  user: AuthUserInfo | null;
  isLoading: boolean;
  error: string | null;
  needsOnboarding: boolean;

  refresh: () => Promise<void>;
  enterDemoMode: () => Promise<void>;
  exitDemoMode: () => void;
  resetDemoData: () => Promise<void>;
  completeOnboardingWithDemoData: () => Promise<void>;
  completeOnboardingEmpty: () => Promise<void>;
  completeOnboardingWithSetup: (input: OnboardingSetupInput) => Promise<void>;
  updateProfile: (input: UpdateProfileActionInput) => Promise<Profile>;

  createWallet: (input: CreateWalletInput) => Promise<Wallet>;
  updateWallet: (id: string, input: UpdateWalletInput) => Promise<Wallet>;
  deleteWallet: (id: string) => Promise<DeleteResult>;

  createCategory: (input: CreateCategoryInput) => Promise<Category>;
  updateCategory: (id: string, input: UpdateCategoryInput) => Promise<Category>;
  deleteCategory: (id: string) => Promise<DeleteResult>;

  createTransaction: (input: CreateTransactionInput) => Promise<Transaction>;
  updateTransaction: (
    id: string,
    input: UpdateTransactionInput
  ) => Promise<Transaction>;
  deleteTransaction: (id: string) => Promise<void>;

  upsertBudget: (input: UpsertBudgetInput) => Promise<Budget>;
  deleteBudget: (id: string) => Promise<void>;
  copyBudgetsFromMonth: (
    sourceMonth: string,
    targetMonth: string
  ) => Promise<Budget[]>;

  createRecurringSchedule: (
    input: CreateRecurringInput
  ) => Promise<RecurringSchedule>;
  updateRecurringSchedule: (
    id: string,
    input: UpdateRecurringInput
  ) => Promise<RecurringSchedule>;
  deleteRecurringSchedule: (id: string) => Promise<void>;
  confirmRecurringSchedule: (
    id: string,
    dateOverride?: string
  ) => Promise<{ transaction: Transaction; schedule: RecurringSchedule }>;
  skipRecurringSchedule: (id: string) => Promise<RecurringSchedule>;
}

const EMPTY_DATASET: FinanceDataset = {
  profile: null,
  wallets: [],
  categories: [],
  transactions: [],
  budgets: [],
  recurringSchedules: [],
};

const FinanceContext = React.createContext<FinanceContextValue | null>(null);

export function setDemoModeCookie(enabled: boolean): void {
  if (typeof document === "undefined") return;
  if (enabled) {
    document.cookie = `${DEMO_MODE_COOKIE}=true; path=/; max-age=2592000; SameSite=Lax`;
  } else {
    document.cookie = `${DEMO_MODE_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  }
}

export function hasDemoModeCookie(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((part) => part.trim() === `${DEMO_MODE_COOKIE}=true`);
}

export function FinanceDataProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mode, setMode] = React.useState<DataMode>("demo");
  const [authUser, setAuthUser] = React.useState<AuthUserInfo | null>(null);
  const [dataset, setDataset] = React.useState<FinanceDataset>(EMPTY_DATASET);
  const [isLoading, setIsLoading] = React.useState<boolean>(true);
  const [error, setError] = React.useState<string | null>(null);

  const demoRepo = React.useMemo(() => new DemoRepository(), []);

  const repository = React.useMemo<FinanceRepository>(() => {
    if (mode === "supabase" && authUser) {
      return new SupabaseRepository(authUser.id);
    }
    return demoRepo;
  }, [mode, authUser, demoRepo]);

  // Prioritaskan data dari tabel `public.profiles` agar perubahan nama & penghapusan foto
  // tidak tertimpa metadata Google OAuth saat sesi dimuat ulang.
  const user = React.useMemo<AuthUserInfo | null>(() => {
    if (!authUser) return null;
    if (mode === "supabase" && dataset.profile) {
      return {
        ...authUser,
        fullName: dataset.profile.full_name ?? authUser.fullName,
        avatarUrl: dataset.profile.avatar_url,
      };
    }
    return authUser;
  }, [authUser, mode, dataset.profile]);

  const loadFromRepository = React.useCallback(
    async (repo: FinanceRepository) => {
      setIsLoading(true);
      setError(null);
      try {
        const loaded = await repo.loadAll();
        setDataset(loaded);
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Gagal memuat data keuangan. Coba muat ulang halaman.";
        setError(message);
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Deteksi session Supabase vs Mode Demo saat inisialisasi
  React.useEffect(() => {
    let isMounted = true;

    async function bootstrap() {
      if (!isSupabaseConfigured()) {
        if (!isMounted) return;
        setMode("demo");
        setAuthUser(null);
        await loadFromRepository(demoRepo);
        return;
      }

      const supabase = createClient();
      const {
        data: { user: supabaseUser },
      } = await supabase.auth.getUser();

      if (!isMounted) return;

      if (supabaseUser) {
        setDemoModeCookie(false);
        const info: AuthUserInfo = {
          id: supabaseUser.id,
          email: supabaseUser.email ?? null,
          fullName:
            (supabaseUser.user_metadata?.full_name as string | undefined) ??
            (supabaseUser.user_metadata?.name as string | undefined) ??
            null,
          avatarUrl:
            (supabaseUser.user_metadata?.avatar_url as string | undefined) ??
            (supabaseUser.user_metadata?.picture as string | undefined) ??
            null,
        };
        setAuthUser(info);
        setMode("supabase");
        await loadFromRepository(new SupabaseRepository(supabaseUser.id));
      } else {
        setAuthUser(null);
        setMode("demo");
        await loadFromRepository(demoRepo);
      }
    }

    void bootstrap();

    if (!isSupabaseConfigured()) {
      return () => {
        isMounted = false;
      };
    }

    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!isMounted) return;

      if (session?.user) {
        setDemoModeCookie(false);
        const supabaseUser = session.user;
        const info: AuthUserInfo = {
          id: supabaseUser.id,
          email: supabaseUser.email ?? null,
          fullName:
            (supabaseUser.user_metadata?.full_name as string | undefined) ??
            (supabaseUser.user_metadata?.name as string | undefined) ??
            null,
          avatarUrl:
            (supabaseUser.user_metadata?.avatar_url as string | undefined) ??
            (supabaseUser.user_metadata?.picture as string | undefined) ??
            null,
        };
        setAuthUser(info);
        setMode("supabase");
        void loadFromRepository(new SupabaseRepository(supabaseUser.id));
      } else {
        setAuthUser(null);
        setMode("demo");
        if (hasDemoModeCookie()) {
          void loadFromRepository(demoRepo);
        } else {
          setDataset(EMPTY_DATASET);
          setIsLoading(false);
        }
      }
    });

    return () => {
      isMounted = false;
      subscription.unsubscribe();
    };
  }, [loadFromRepository, demoRepo]);

  const refresh = React.useCallback(async () => {
    await loadFromRepository(repository);
  }, [loadFromRepository, repository]);

  const syncAfterMutation = React.useCallback(async () => {
    const loaded = await repository.loadAll();
    setDataset(loaded);
  }, [repository]);

  const enterDemoMode = React.useCallback(async () => {
    setDemoModeCookie(true);
    setAuthUser(null);
    setMode("demo");
    await loadFromRepository(demoRepo);
  }, [loadFromRepository, demoRepo]);

  const exitDemoMode = React.useCallback(() => {
    setDemoModeCookie(false);
  }, []);

  const resetDemoData = React.useCallback(async () => {
    setIsLoading(true);
    try {
      const fresh = await demoRepo.resetDemoData();
      setDataset(fresh);
    } finally {
      setIsLoading(false);
    }
  }, [demoRepo]);

  const completeOnboardingWithDemoData = React.useCallback(async () => {
    if (!repository.seedUserWithDemoData) return;
    setIsLoading(true);
    try {
      const loaded = await repository.seedUserWithDemoData();
      setDataset(loaded);
    } finally {
      setIsLoading(false);
    }
  }, [repository]);

  const completeOnboardingEmpty = React.useCallback(async () => {
    if (!repository.seedUserEmpty) return;
    setIsLoading(true);
    try {
      const loaded = await repository.seedUserEmpty();
      setDataset(loaded);
    } finally {
      setIsLoading(false);
    }
  }, [repository]);

  const completeOnboardingWithSetup = React.useCallback(
    async (input: OnboardingSetupInput) => {
      if (!repository.seedUserWithSetup) return;
      setIsLoading(true);
      try {
        const loaded = await repository.seedUserWithSetup(input);
        setDataset(loaded);
      } finally {
        setIsLoading(false);
      }
    },
    [repository]
  );

  const updateProfile = React.useCallback(
    async (input: UpdateProfileActionInput): Promise<Profile> => {
      if (mode !== "supabase" || !authUser) {
        throw new Error("Profil hanya dapat diubah saat masuk dengan akun Google.");
      }

      const action = input.avatarAction ?? "keep";
      let nextAvatarUrl: string | null | undefined = undefined;

      if (action === "replace") {
        if (!input.avatarBlob || !input.avatarContentType || !repository.uploadAvatar) {
          throw new Error("File foto profil tidak valid.");
        }
        nextAvatarUrl = await repository.uploadAvatar(
          input.avatarBlob,
          input.avatarContentType
        );
      } else if (action === "remove") {
        if (repository.deleteAvatar) {
          await repository.deleteAvatar();
        }
        nextAvatarUrl = null;
      }

      const updated = await repository.updateProfile({
        full_name: input.full_name,
        ...(nextAvatarUrl !== undefined ? { avatar_url: nextAvatarUrl } : {}),
      });
      await syncAfterMutation();
      return updated;
    },
    [mode, authUser, repository, syncAfterMutation]
  );

  // CRUD Wrappers
  const createWallet = React.useCallback(
    async (input: CreateWalletInput) => {
      const res = await repository.createWallet(input);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const updateWallet = React.useCallback(
    async (id: string, input: UpdateWalletInput) => {
      const res = await repository.updateWallet(id, input);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const deleteWallet = React.useCallback(
    async (id: string) => {
      const res = await repository.deleteWallet(id);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const createCategory = React.useCallback(
    async (input: CreateCategoryInput) => {
      const res = await repository.createCategory(input);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const updateCategory = React.useCallback(
    async (id: string, input: UpdateCategoryInput) => {
      const res = await repository.updateCategory(id, input);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const deleteCategory = React.useCallback(
    async (id: string) => {
      const res = await repository.deleteCategory(id);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const createTransaction = React.useCallback(
    async (input: CreateTransactionInput) => {
      const res = await repository.createTransaction(input);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const updateTransaction = React.useCallback(
    async (id: string, input: UpdateTransactionInput) => {
      const res = await repository.updateTransaction(id, input);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const deleteTransaction = React.useCallback(
    async (id: string) => {
      await repository.deleteTransaction(id);
      await syncAfterMutation();
    },
    [repository, syncAfterMutation]
  );

  const upsertBudget = React.useCallback(
    async (input: UpsertBudgetInput) => {
      const res = await repository.upsertBudget(input);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const deleteBudget = React.useCallback(
    async (id: string) => {
      await repository.deleteBudget(id);
      await syncAfterMutation();
    },
    [repository, syncAfterMutation]
  );

  const copyBudgetsFromMonth = React.useCallback(
    async (sourceMonth: string, targetMonth: string) => {
      const res = await repository.copyBudgetsFromMonth(
        sourceMonth,
        targetMonth
      );
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const createRecurringSchedule = React.useCallback(
    async (input: CreateRecurringInput) => {
      const res = await repository.createRecurringSchedule(input);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const updateRecurringSchedule = React.useCallback(
    async (id: string, input: UpdateRecurringInput) => {
      const res = await repository.updateRecurringSchedule(id, input);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const deleteRecurringSchedule = React.useCallback(
    async (id: string) => {
      await repository.deleteRecurringSchedule(id);
      await syncAfterMutation();
    },
    [repository, syncAfterMutation]
  );

  const confirmRecurringSchedule = React.useCallback(
    async (id: string, dateOverride?: string) => {
      const res = await repository.confirmRecurringSchedule(id, dateOverride);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const skipRecurringSchedule = React.useCallback(
    async (id: string) => {
      const res = await repository.skipRecurringSchedule(id);
      await syncAfterMutation();
      return res;
    },
    [repository, syncAfterMutation]
  );

  const needsOnboarding = React.useMemo(() => {
    if (mode !== "supabase" || !user || isLoading) return false;
    if (dataset.profile?.onboarding_completed) return false;
    return dataset.wallets.length === 0 && dataset.categories.length === 0;
  }, [mode, user, isLoading, dataset.profile, dataset.wallets.length, dataset.categories.length]);

  const value = React.useMemo<FinanceContextValue>(
    () => ({
      ...dataset,
      mode,
      user,
      isLoading,
      error,
      needsOnboarding,
      refresh,
      enterDemoMode,
      exitDemoMode,
      resetDemoData,
      completeOnboardingWithDemoData,
      completeOnboardingEmpty,
      completeOnboardingWithSetup,
      updateProfile,
      createWallet,
      updateWallet,
      deleteWallet,
      createCategory,
      updateCategory,
      deleteCategory,
      createTransaction,
      updateTransaction,
      deleteTransaction,
      upsertBudget,
      deleteBudget,
      copyBudgetsFromMonth,
      createRecurringSchedule,
      updateRecurringSchedule,
      deleteRecurringSchedule,
      confirmRecurringSchedule,
      skipRecurringSchedule,
    }),
    [
      dataset,
      mode,
      user,
      isLoading,
      error,
      needsOnboarding,
      refresh,
      enterDemoMode,
      exitDemoMode,
      resetDemoData,
      completeOnboardingWithDemoData,
      completeOnboardingEmpty,
      completeOnboardingWithSetup,
      updateProfile,
      createWallet,
      updateWallet,
      deleteWallet,
      createCategory,
      updateCategory,
      deleteCategory,
      createTransaction,
      updateTransaction,
      deleteTransaction,
      upsertBudget,
      deleteBudget,
      copyBudgetsFromMonth,
      createRecurringSchedule,
      updateRecurringSchedule,
      deleteRecurringSchedule,
      confirmRecurringSchedule,
      skipRecurringSchedule,
    ]
  );

  return (
    <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>
  );
}

export function useFinance(): FinanceContextValue {
  const ctx = React.useContext(FinanceContext);
  if (!ctx) {
    throw new Error(
      "useFinance() harus dipanggil di dalam <FinanceDataProvider>."
    );
  }
  return ctx;
}
