"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Loader2,
  Plus,
  Trash2,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "motion/react";
import { WARM_EASE } from "@/components/motion/motion-primitives";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FinanceIcon } from "@/components/categories/category-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import {
  DEFAULT_WALLET_META_BY_TYPE,
  ONBOARDING_CATEGORY_POOL,
  ONBOARDING_PROFILES,
  WALLET_TYPE_OPTIONS,
  type OnboardingProfileId,
} from "@/lib/constants";
import {
  formatRupiah,
  formatRupiahInput,
  parseRupiahInput,
} from "@/lib/format";
import { interpolate, type Messages } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import type { WalletType } from "@/types/finance";

type WizardStep = 1 | 2 | 3;

interface WalletDraft {
  tempId: string;
  name: string;
  type: WalletType;
  balanceText: string;
}

const MAX_ONBOARDING_WALLETS = 10;

const WALLET_TYPE_CYCLE: WalletType[] = ["cash", "bank", "ewallet"];

const EXPENSE_POOL = ONBOARDING_CATEGORY_POOL.filter(
  (item) => item.type === "expense"
);
const INCOME_POOL = ONBOARDING_CATEGORY_POOL.filter(
  (item) => item.type === "income"
);

const DEFAULT_WALLET_NAMES = new Set(
  Object.values(DEFAULT_WALLET_META_BY_TYPE).map((meta) =>
    meta.defaultName.toLowerCase()
  )
);

function validateWalletDrafts(
  drafts: WalletDraft[],
  o: Messages["onboarding"]
): {
  valid: boolean;
  message: string | null;
} {
  if (drafts.length === 0) {
    return {
      valid: false,
      message: o.valMinWallet,
    };
  }

  const seenNames = new Set<string>();
  for (const draft of drafts) {
    const trimmed = draft.name.trim();
    if (!trimmed) {
      return {
        valid: false,
        message: o.valWalletNameRequired,
      };
    }
    if (trimmed.length > 60) {
      return {
        valid: false,
        message: interpolate(o.valWalletNameMax, {
          name: trimmed.slice(0, 20),
        }),
      };
    }
    const normalized = trimmed.toLowerCase();
    if (seenNames.has(normalized)) {
      return {
        valid: false,
        message: interpolate(o.valWalletNameDup, { name: trimmed }),
      };
    }
    seenNames.add(normalized);

    const parsedBalance = parseRupiahInput(draft.balanceText);
    if (parsedBalance < 0) {
      return {
        valid: false,
        message: interpolate(o.valBalanceMin, { name: trimmed }),
      };
    }
    if (parsedBalance > 1_000_000_000_000) {
      return {
        valid: false,
        message: interpolate(o.valBalanceMax, { name: trimmed }),
      };
    }
  }

  return { valid: true, message: null };
}

export function OnboardingDialog() {
  const { needsOnboarding, user, completeOnboardingWithSetup } = useFinance();
  const { messages } = useLanguage();
  const o = messages.onboarding;

  const profileCopy: Record<
    OnboardingProfileId,
    { label: string; description: string }
  > = {
    employee: {
      label: o.profileEmployeeLabel,
      description: o.profileEmployeeDesc,
    },
    student: {
      label: o.profileStudentLabel,
      description: o.profileStudentDesc,
    },
    freelancer: {
      label: o.profileFreelancerLabel,
      description: o.profileFreelancerDesc,
    },
    general: {
      label: o.profileGeneralLabel,
      description: o.profileGeneralDesc,
    },
  };

  const stepItems: { step: WizardStep; label: string }[] = [
    { step: 1, label: o.step1Label },
    { step: 2, label: o.step2Label },
    { step: 3, label: o.step3Label },
  ];

  const [step, setStep] = React.useState<WizardStep>(1);
  const [stepDirection, setStepDirection] = React.useState<1 | -1>(1);
  const [selectedProfileId, setSelectedProfileId] =
    React.useState<OnboardingProfileId | null>(null);
  const [selectedCategoryKeys, setSelectedCategoryKeys] = React.useState<
    string[]
  >([]);
  const [walletDrafts, setWalletDrafts] = React.useState<WalletDraft[]>([
    {
      tempId: "wallet-1",
      name: DEFAULT_WALLET_META_BY_TYPE.cash.defaultName,
      type: "cash",
      balanceText: "",
    },
  ]);
  const [balanceErrors, setBalanceErrors] = React.useState<
    Record<string, string>
  >({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const nextWalletCounter = React.useRef(2);

  const selectedProfile = React.useMemo(
    () => ONBOARDING_PROFILES.find((p) => p.id === selectedProfileId) ?? null,
    [selectedProfileId]
  );

  const selectedKeySet = React.useMemo(
    () => new Set(selectedCategoryKeys),
    [selectedCategoryKeys]
  );

  const selectedExpenseCategories = React.useMemo(
    () => EXPENSE_POOL.filter((c) => selectedKeySet.has(c.key)),
    [selectedKeySet]
  );

  const selectedIncomeCategories = React.useMemo(
    () => INCOME_POOL.filter((c) => selectedKeySet.has(c.key)),
    [selectedKeySet]
  );

  const step1Validation = React.useMemo(() => {
    if (!selectedProfileId) {
      return {
        valid: false,
        message: o.valPickProfile,
      };
    }
    if (selectedExpenseCategories.length === 0) {
      return {
        valid: false,
        message: o.valMinExpense,
      };
    }
    if (selectedIncomeCategories.length === 0) {
      return {
        valid: false,
        message: o.valMinIncome,
      };
    }
    return { valid: true, message: null };
  }, [
    selectedProfileId,
    selectedExpenseCategories.length,
    selectedIncomeCategories.length,
    o.valPickProfile,
    o.valMinExpense,
    o.valMinIncome,
  ]);

  const step2Validation = validateWalletDrafts(walletDrafts, o);

  const totalInitialBalance = walletDrafts.reduce(
    (sum, draft) => sum + Math.max(0, parseRupiahInput(draft.balanceText)),
    0
  );

  if (!needsOnboarding) return null;

  const displayName =
    user?.fullName?.split(" ")[0] ??
    user?.email?.split("@")[0] ??
    o.friendFallback;

  const handleSelectProfile = (profileId: OnboardingProfileId) => {
    const preset = ONBOARDING_PROFILES.find((p) => p.id === profileId);
    if (!preset) return;
    setSelectedProfileId(profileId);
    setSelectedCategoryKeys(preset.categoryKeys);
  };

  const handleToggleCategory = (key: string) => {
    setSelectedCategoryKeys((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleAddWallet = () => {
    if (walletDrafts.length >= MAX_ONBOARDING_WALLETS) return;
    const nextType =
      WALLET_TYPE_CYCLE[walletDrafts.length % WALLET_TYPE_CYCLE.length];
    const meta = DEFAULT_WALLET_META_BY_TYPE[nextType];

    // Beri nama default unik jika sudah dipakai
    const existingLower = new Set(
      walletDrafts.map((w) => w.name.trim().toLowerCase())
    );
    let candidateName = meta.defaultName;
    if (existingLower.has(candidateName.toLowerCase())) {
      let suffix = 2;
      while (existingLower.has(`${meta.defaultName} ${suffix}`.toLowerCase())) {
        suffix += 1;
      }
      candidateName = `${meta.defaultName} ${suffix}`;
    }

    const tempId = `wallet-${nextWalletCounter.current}`;
    nextWalletCounter.current += 1;

    setWalletDrafts((prev) => [
      ...prev,
      {
        tempId,
        name: candidateName,
        type: nextType,
        balanceText: "",
      },
    ]);
  };

  const handleRemoveWallet = (tempId: string) => {
    setWalletDrafts((prev) =>
      prev.length <= 1 ? prev : prev.filter((w) => w.tempId !== tempId)
    );
    setBalanceErrors((prev) => {
      if (!(tempId in prev)) return prev;
      const next = { ...prev };
      delete next[tempId];
      return next;
    });
  };

  const handleUpdateWalletName = (tempId: string, name: string) => {
    setWalletDrafts((prev) =>
      prev.map((w) => (w.tempId === tempId ? { ...w, name } : w))
    );
  };

  const handleUpdateWalletType = (tempId: string, newType: WalletType) => {
    setWalletDrafts((prev) =>
      prev.map((w) => {
        if (w.tempId !== tempId) return w;
        const trimmedLower = w.name.trim().toLowerCase();
        const shouldAutoRename =
          !trimmedLower || DEFAULT_WALLET_NAMES.has(trimmedLower);
        return {
          ...w,
          type: newType,
          name: shouldAutoRename
            ? DEFAULT_WALLET_META_BY_TYPE[newType].defaultName
            : w.name,
        };
      })
    );
  };

  const handleUpdateWalletBalance = (tempId: string, rawValue: string) => {
    const hasNegativeSign = rawValue.includes("-");
    const formatted = formatRupiahInput(rawValue, false);
    setWalletDrafts((prev) =>
      prev.map((w) =>
        w.tempId === tempId ? { ...w, balanceText: formatted } : w
      )
    );
    setBalanceErrors((prev) => {
      if (hasNegativeSign) {
        return {
          ...prev,
          [tempId]: messages.validation.balanceMin,
        };
      }
      if (!(tempId in prev)) return prev;
      const next = { ...prev };
      delete next[tempId];
      return next;
    });
  };

  const handleNext = () => {
    setStepDirection(1);
    if (step === 1 && step1Validation.valid) {
      setStep(2);
    } else if (step === 2 && step2Validation.valid) {
      setStep(3);
    }
  };

  const handleBack = () => {
    if (isSubmitting) return;
    setStepDirection(-1);
    if (step === 2) setStep(1);
    else if (step === 3) setStep(2);
  };

  const handleFinish = async () => {
    if (!step1Validation.valid || !step2Validation.valid || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const walletsPayload = walletDrafts.map((draft) => {
        const meta = DEFAULT_WALLET_META_BY_TYPE[draft.type];
        return {
          name: draft.name.trim(),
          type: draft.type,
          balance: Math.max(0, parseRupiahInput(draft.balanceText)),
          color: meta.color,
          icon: meta.icon,
        };
      });

      const categoriesPayload = [
        ...selectedExpenseCategories,
        ...selectedIncomeCategories,
      ].map((cat) => ({
        name: cat.name,
        type: cat.type,
        color: cat.color,
        icon: cat.icon,
        is_default: true,
      }));

      await completeOnboardingWithSetup({
        wallets: walletsPayload,
        categories: categoriesPayload,
      });

      toast.success(o.toastReadyTitle, {
        description: interpolate(o.toastReadyDesc, {
          wallets: walletsPayload.length,
          categories: categoriesPayload.length,
        }),
      });
    } catch (err) {
      toast.error(o.toastSaveErrorTitle, {
        description:
          err instanceof Error ? err.message : o.toastSaveErrorFallback,
      });
      setIsSubmitting(false);
    }
  };

  const headerCopy: Record<WizardStep, { title: string; subtitle: string }> = {
    1: {
      title: interpolate(o.step1Title, { name: displayName }),
      subtitle: o.step1Subtitle,
    },
    2: {
      title: o.step2Title,
      subtitle: o.step2Subtitle,
    },
    3: {
      title: o.step3Title,
      subtitle: o.step3Subtitle,
    },
  };

  return (
    <Dialog open={needsOnboarding} disablePointerDismissal>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-2xl max-h-[90vh] flex flex-col rounded-3xl bg-card dark:bg-surface-container-low border-outline-variant p-0 overflow-hidden gap-0"
      >
        {/* Top Header + 3-Step Indicator */}
        <div className="px-6 pt-6 pb-4 sm:px-8 sm:pt-7 border-b border-outline-variant bg-surface-container-low/60 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2">
              <span className="w-8 h-8 rounded-lg bg-primary text-primary-foreground inline-flex items-center justify-center shrink-0">
                <Wallet
                  className="w-4 h-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <span className="font-display text-sm font-semibold text-foreground">
                {o.brandTitle}
              </span>
            </div>
            <span className="text-xs font-semibold text-muted-foreground">
              {interpolate(o.stepCounter, { step })}
            </span>
          </div>

          {/* Stepper Bar */}
          <ol
            aria-label={o.stepperAria}
            className="grid grid-cols-3 gap-2"
          >
            {stepItems.map((item) => {
              const isActive = step === item.step;
              const isCompleted = step > item.step;
              return (
                <li key={item.step} className="flex flex-col gap-1.5">
                  <div className="h-1.5 rounded-full bg-outline-variant/60 overflow-hidden">
                    <motion.div
                      className="h-full rounded-full bg-primary origin-left"
                      initial={false}
                      animate={{ scaleX: isCompleted || isActive ? 1 : 0 }}
                      transition={{ duration: 0.3, ease: WARM_EASE }}
                    />
                  </div>
                  <span
                    className={cn(
                      "text-[11px] font-medium truncate",
                      isActive
                        ? "text-foreground font-semibold"
                        : isCompleted
                          ? "text-primary"
                          : "text-muted-foreground"
                    )}
                  >
                    {item.step}. {item.label}
                  </span>
                </li>
              );
            })}
          </ol>

          <DialogHeader className="text-left gap-1">
            <DialogTitle className="font-display text-xl sm:text-2xl font-semibold tracking-tight text-foreground">
              {headerCopy[step].title}
            </DialogTitle>
            <DialogDescription className="text-xs sm:text-sm text-muted-foreground text-pretty">
              {headerCopy[step].subtitle}
            </DialogDescription>
          </DialogHeader>
        </div>

        {/* Scrollable Step Body */}
        <div
          data-lenis-prevent
          className="flex-1 overflow-y-auto overflow-x-hidden px-6 py-5 sm:px-8 sm:py-6"
        >
          <AnimatePresence mode="wait" initial={false} custom={stepDirection}>
            <motion.div
              key={step}
              custom={stepDirection}
              initial={{ opacity: 0, x: stepDirection * 24 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: stepDirection * -24 }}
              transition={{ duration: 0.22, ease: WARM_EASE }}
              className="flex flex-col gap-5"
            >
          {/* ==================== STEP 1: PROFIL & KATEGORI ==================== */}
          {step === 1 && (
            <>
              <div className="flex flex-col gap-2.5">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {o.chooseProfileHeading}
                </span>
                <div
                  role="radiogroup"
                  aria-label={o.profileRadiogroupAria}
                  className="grid grid-cols-1 sm:grid-cols-2 gap-3"
                >
                  {ONBOARDING_PROFILES.map((profile) => {
                    const isSelected = selectedProfileId === profile.id;
                    const pCopy = profileCopy[profile.id];
                    return (
                      <button
                        key={profile.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={isSubmitting}
                        onClick={() => handleSelectProfile(profile.id)}
                        className={cn(
                          "text-left rounded-2xl p-4 flex items-start gap-3 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                          isSelected
                            ? "border-2 border-primary bg-surface-container-low ring-2 ring-primary/15"
                            : "border border-outline-variant bg-card dark:bg-surface-container hover:bg-surface-container-low"
                        )}
                      >
                        <span
                          className={cn(
                            "w-9 h-9 rounded-xl inline-flex items-center justify-center shrink-0 mt-0.5",
                            isSelected
                              ? "bg-primary-container text-on-primary-container"
                              : "bg-surface-container-high text-foreground"
                          )}
                        >
                          <FinanceIcon
                            name={profile.icon}
                            className="w-4 h-4"
                            aria-hidden="true"
                          />
                        </span>
                        <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-semibold text-foreground">
                              {pCopy.label}
                            </span>
                            {isSelected ? (
                              <CheckCircle2
                                className="w-4 h-4 text-primary shrink-0"
                                strokeWidth={2}
                                aria-hidden="true"
                              />
                            ) : (
                              <span
                                className="w-4 h-4 rounded-full border-2 border-outline-variant shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground leading-relaxed text-pretty">
                            {pCopy.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Category Toggle Chips */}
              {selectedProfile ? (
                <div className="flex flex-col gap-4 pt-2 border-t border-outline-variant">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {interpolate(o.customizeCategoriesHeading, {
                        count: selectedCategoryKeys.length,
                      })}
                    </span>
                    <span className="text-[11px] text-muted-foreground">
                      {o.customizeCategoriesHint}
                    </span>
                  </div>

                  {/* Pengeluaran */}
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {interpolate(o.expenseCount, {
                        count: selectedExpenseCategories.length,
                      })}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {EXPENSE_POOL.map((cat) => {
                        const active = selectedKeySet.has(cat.key);
                        return (
                          <button
                            key={cat.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleToggleCategory(cat.key)}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                              active
                                ? "bg-primary text-primary-foreground border border-primary"
                                : "bg-surface-container-low text-muted-foreground border border-outline-variant hover:text-foreground hover:bg-surface-container"
                            )}
                          >
                            <FinanceIcon
                              name={cat.icon}
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{cat.name}</span>
                            {active && (
                              <Check
                                className="w-3 h-3 shrink-0"
                                strokeWidth={2.25}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Pemasukan */}
                  <div className="flex flex-col gap-2">
                    <span className="text-xs font-semibold text-foreground">
                      {interpolate(o.incomeCount, {
                        count: selectedIncomeCategories.length,
                      })}
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {INCOME_POOL.map((cat) => {
                        const active = selectedKeySet.has(cat.key);
                        return (
                          <button
                            key={cat.key}
                            type="button"
                            aria-pressed={active}
                            onClick={() => handleToggleCategory(cat.key)}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                              active
                                ? "bg-secondary text-secondary-foreground border border-secondary"
                                : "bg-surface-container-low text-muted-foreground border border-outline-variant hover:text-foreground hover:bg-surface-container"
                            )}
                          >
                            <FinanceIcon
                              name={cat.icon}
                              className="w-3.5 h-3.5 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{cat.name}</span>
                            {active && (
                              <Check
                                className="w-3 h-3 shrink-0"
                                strokeWidth={2.25}
                                aria-hidden="true"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low/50 px-4 py-5 text-center text-xs text-muted-foreground">
                  {o.pickProfilePrompt}
                </div>
              )}
            </>
          )}

          {/* ==================== STEP 2: DOMPET DINAMIS ==================== */}
          {step === 2 && (
            <div className="flex flex-col gap-4">
              <div className="flex flex-col gap-3">
                <AnimatePresence initial={false}>
                {walletDrafts.map((draft, index) => {
                  const meta = DEFAULT_WALLET_META_BY_TYPE[draft.type];
                  return (
                    <motion.div
                      key={draft.tempId}
                      layout
                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -8, scale: 0.96 }}
                      transition={{ duration: 0.2, ease: WARM_EASE }}
                      className="rounded-2xl border border-outline-variant bg-surface-container-low/60 p-4 flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-7 h-7 rounded-lg text-white inline-flex items-center justify-center shrink-0"
                            style={{ backgroundColor: meta.color }}
                          >
                            <FinanceIcon
                              name={meta.icon}
                              className="w-3.5 h-3.5"
                              aria-hidden="true"
                            />
                          </span>
                          <span className="text-xs font-semibold text-foreground">
                            {interpolate(o.walletIndexLabel, {
                              index: index + 1,
                            })}
                          </span>
                        </div>

                        {walletDrafts.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveWallet(draft.tempId)}
                            aria-label={interpolate(o.removeWalletAria, {
                              index: index + 1,
                            })}
                            className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-danger hover:bg-danger-container/60 transition-colors cursor-pointer"
                          >
                            <Trash2
                              className="w-3.5 h-3.5"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <span>{messages.common.delete}</span>
                          </button>
                        )}
                      </div>

                      {/* Tipe Dompet Pills */}
                      <div className="flex flex-wrap gap-2">
                        {WALLET_TYPE_OPTIONS.map((opt) => {
                          const isTypeActive = draft.type === opt.value;
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={isTypeActive}
                              onClick={() =>
                                handleUpdateWalletType(draft.tempId, opt.value)
                              }
                              className={cn(
                                "rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                                isTypeActive
                                  ? "bg-primary text-primary-foreground"
                                  : "bg-card dark:bg-surface-container text-muted-foreground border border-outline-variant hover:text-foreground"
                              )}
                            >
                              {messages.enums.walletType[opt.value]}
                            </button>
                          );
                        })}
                      </div>

                      {/* Nama & Saldo Awal */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1.5">
                          <Label
                            htmlFor={`wallet-name-${draft.tempId}`}
                            className="text-xs font-medium text-muted-foreground"
                          >
                            {o.walletNameLabel}
                          </Label>
                          <Input
                            id={`wallet-name-${draft.tempId}`}
                            value={draft.name}
                            maxLength={60}
                            placeholder={messages.enums.walletPlaceholder[draft.type]}
                            onChange={(e) =>
                              handleUpdateWalletName(
                                draft.tempId,
                                e.target.value
                              )
                            }
                            className="bg-card dark:bg-surface-container border-outline-variant"
                          />
                        </div>

                        <div className="flex flex-col gap-1.5">
                          <Label
                            htmlFor={`wallet-balance-${draft.tempId}`}
                            className="text-xs font-medium text-muted-foreground"
                          >
                            {o.initialBalanceLabel}{" "}
                            <span className="font-normal opacity-75">
                              {o.optionalLabel}
                            </span>
                          </Label>
                          <div className="relative flex items-center">
                            <span className="pointer-events-none absolute left-3 text-xs font-mono font-medium text-muted-foreground">
                              Rp
                            </span>
                            <Input
                              id={`wallet-balance-${draft.tempId}`}
                              inputMode="numeric"
                              value={draft.balanceText}
                              placeholder="0"
                              aria-invalid={Boolean(balanceErrors[draft.tempId])}
                              onChange={(e) =>
                                handleUpdateWalletBalance(
                                  draft.tempId,
                                  e.target.value
                                )
                              }
                              className="pl-9 font-mono tabular-nums bg-card dark:bg-surface-container border-outline-variant"
                            />
                          </div>
                          {balanceErrors[draft.tempId] && (
                            <p className="text-[11px] text-danger">
                              {balanceErrors[draft.tempId]}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
                </AnimatePresence>
              </div>

              <button
                type="button"
                onClick={handleAddWallet}
                disabled={walletDrafts.length >= MAX_ONBOARDING_WALLETS}
                className="w-full rounded-2xl border border-dashed border-outline-variant hover:border-primary/60 hover:bg-surface-container-low py-3 px-4 inline-flex items-center justify-center gap-2 text-xs font-semibold text-foreground transition-colors disabled:opacity-50 disabled:pointer-events-none cursor-pointer"
              >
                <Plus className="w-4 h-4 text-primary" strokeWidth={2} aria-hidden="true" />
                <span>
                  {interpolate(o.addWalletBtn, {
                    count: walletDrafts.length,
                    max: MAX_ONBOARDING_WALLETS,
                  })}
                </span>
              </button>

              {!step2Validation.valid && step2Validation.message && (
                <div
                  role="alert"
                  className="rounded-xl bg-danger-container text-on-danger-container px-3.5 py-2.5 flex items-center gap-2 text-xs font-medium"
                >
                  <AlertCircle
                    className="w-4 h-4 shrink-0"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>{step2Validation.message}</span>
                </div>
              )}
            </div>
          )}

          {/* ==================== STEP 3: RINGKASAN ==================== */}
          {step === 3 && (
            <div className="flex flex-col gap-4">
              {/* Total Saldo Awal Card */}
              <div className="rounded-2xl bg-primary-container text-on-primary-container p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs font-medium opacity-90">
                    {interpolate(o.totalInitialBalance, {
                      count: walletDrafts.length,
                    })}
                  </span>
                  <p className="font-display text-2xl sm:text-3xl font-bold tabular-nums text-primary-foreground">
                    {formatRupiah(totalInitialBalance)}
                  </p>
                </div>
                {selectedProfile && (
                  <span className="inline-flex items-center gap-1.5 self-start sm:self-center rounded-full bg-background text-foreground px-3 py-1 text-xs font-semibold">
                    <FinanceIcon
                      name={selectedProfile.icon}
                      className="w-3.5 h-3.5 text-primary"
                      aria-hidden="true"
                    />
                    <span>{profileCopy[selectedProfile.id].label}</span>
                  </span>
                )}
              </div>

              {/* Daftar Dompet */}
              <div className="rounded-2xl border border-outline-variant bg-surface-container-low/60 p-4 flex flex-col gap-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {interpolate(o.walletsToCreate, {
                    count: walletDrafts.length,
                  })}
                </span>
                <ul className="flex flex-col divide-y divide-outline-variant/60">
                  {walletDrafts.map((draft) => {
                    const meta = DEFAULT_WALLET_META_BY_TYPE[draft.type];
                    const amount = Math.max(
                      0,
                      parseRupiahInput(draft.balanceText)
                    );
                    return (
                      <li
                        key={draft.tempId}
                        className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className="w-8 h-8 rounded-lg text-white inline-flex items-center justify-center shrink-0"
                            style={{ backgroundColor: meta.color }}
                          >
                            <FinanceIcon
                              name={meta.icon}
                              className="w-4 h-4"
                              aria-hidden="true"
                            />
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-foreground truncate">
                              {draft.name.trim()}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {messages.enums.walletType[draft.type]}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-sm font-semibold tabular-nums text-foreground shrink-0">
                          {formatRupiah(amount)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Ringkasan Kategori */}
              <div className="rounded-2xl border border-outline-variant bg-surface-container-low/60 p-4 flex flex-col gap-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {interpolate(o.categoriesToCreate, {
                    count:
                      selectedExpenseCategories.length +
                      selectedIncomeCategories.length,
                  })}
                </span>
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-foreground mr-1">
                      {interpolate(o.expenseSummaryLabel, {
                        count: selectedExpenseCategories.length,
                      })}
                    </span>
                    {selectedExpenseCategories.map((cat) => (
                      <span
                        key={cat.key}
                        className="inline-flex items-center gap-1 rounded-full bg-card dark:bg-surface-container border border-outline-variant px-2.5 py-0.5 text-[11px] font-medium text-foreground"
                      >
                        <FinanceIcon
                          name={cat.icon}
                          className="w-3 h-3 text-primary"
                          aria-hidden="true"
                        />
                        {cat.name}
                      </span>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-xs font-semibold text-foreground mr-1">
                      {interpolate(o.incomeSummaryLabel, {
                        count: selectedIncomeCategories.length,
                      })}
                    </span>
                    {selectedIncomeCategories.map((cat) => (
                      <span
                        key={cat.key}
                        className="inline-flex items-center gap-1 rounded-full bg-card dark:bg-surface-container border border-outline-variant px-2.5 py-0.5 text-[11px] font-medium text-foreground"
                      >
                        <FinanceIcon
                          name={cat.icon}
                          className="w-3 h-3 text-secondary"
                          aria-hidden="true"
                        />
                        {cat.name}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <p className="text-xs text-muted-foreground text-pretty">
                {o.summaryFootnote}
              </p>
            </div>
          )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Sticky Footer Navigation */}
        <div className="px-6 py-4 sm:px-8 border-t border-outline-variant bg-surface-container-low/60 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {step > 1 ? (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={handleBack}
                className="inline-flex items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-card dark:bg-surface-container hover:bg-surface-container-high px-4 py-2 text-sm font-semibold text-foreground transition-colors disabled:opacity-50 cursor-pointer"
              >
                <ArrowLeft
                  className="w-4 h-4"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>{messages.common.back}</span>
              </button>
            ) : (
              <p className="text-xs font-medium text-muted-foreground">
                {step1Validation.message ??
                  (selectedProfile
                    ? interpolate(o.selectedProfileLabel, {
                        label: profileCopy[selectedProfile.id].label,
                      })
                    : "")}
              </p>
            )}
          </div>

          {step < 3 ? (
            <button
              type="button"
              disabled={
                (step === 1 && !step1Validation.valid) ||
                (step === 2 && !step2Validation.valid)
              }
              onClick={handleNext}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground px-6 py-2.5 text-sm font-semibold transition-all duration-150 hover:opacity-90 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer"
            >
              <span>{o.continueBtn}</span>
              <ArrowRight
                className="w-4 h-4 shrink-0"
                strokeWidth={1.75}
                aria-hidden="true"
              />
            </button>
          ) : (
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleFinish}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground px-6 py-2.5 text-sm font-semibold transition-all duration-150 hover:opacity-90 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2
                    className="w-4 h-4 animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <span>{o.savingBtn}</span>
                </>
              ) : (
                <>
                  <Check
                    className="w-4 h-4 shrink-0"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{o.finishBtn}</span>
                </>
              )}
            </button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
