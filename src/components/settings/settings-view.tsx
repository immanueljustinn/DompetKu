"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useThemeTransition } from "@/components/shared/use-theme-transition";
import {
  Check,
  CheckCircle2,
  Cloud,
  Database,
  Download,
  FileJson,
  FileSpreadsheet,
  Globe,
  HardDrive,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { motion } from "motion/react";

import { SNAPPY_SPRING } from "@/components/motion/motion-primitives";
import { GoogleSignInButton } from "@/components/auth/auth-buttons";
import { useColorTheme } from "@/components/providers/color-theme-provider";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { usePwaInstall } from "@/components/providers/pwa-provider";
import {
  COLOR_THEME_PRESETS,
  type ColorThemeId,
} from "@/lib/color-themes";
import { ConfirmActionDialog } from "@/components/shared/confirm-action-dialog";
import { ProfileFormDialog } from "@/components/settings/profile-form-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  exportFinanceToJson,
  exportFinanceToXlsx,
} from "@/lib/export-data";
import { getMessages, interpolate, type Locale } from "@/lib/i18n";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

type ThemeOptionValue = "light" | "dark" | "system";

function getInitials(
  fullName: string | null | undefined,
  email: string | null | undefined
): string {
  const source = fullName?.trim() || email?.split("@")[0]?.trim() || "DK";
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function SettingsSkeleton() {
  const { messages } = useLanguage();
  return (
    <div
      className="max-w-3xl flex flex-col gap-6"
      aria-busy="true"
      aria-label={messages.settings.loadingAria}
    >
      <div className="flex flex-col gap-2">
        <Skeleton className="h-8 w-40 rounded-lg" />
        <Skeleton className="h-4 w-72 rounded-md" />
      </div>
      <Skeleton className="h-44 w-full rounded-2xl" />
      <Skeleton className="h-44 w-full rounded-2xl" />
      <Skeleton className="h-40 w-full rounded-2xl" />
      <Skeleton className="h-32 w-full rounded-2xl" />
    </div>
  );
}

export function SettingsView() {
  const router = useRouter();
  const { locale, setLocale, messages } = useLanguage();
  const s = messages.settings;
  const { theme, resolvedTheme, setThemeWithTransition } = useThemeTransition();
  const { colorTheme, setColorTheme } = useColorTheme();
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const {
    mode,
    user,
    wallets,
    categories,
    transactions,
    budgets,
    recurringSchedules,
    isLoading,
    refresh,
    resetDemoData,
    exitDemoMode,
  } = useFinance();

  const [resetDialogOpen, setResetDialogOpen] = React.useState(false);
  const [isResetting, setIsResetting] = React.useState(false);

  const [profileDialogOpen, setProfileDialogOpen] = React.useState(false);

  const [signOutDialogOpen, setSignOutDialogOpen] = React.useState(false);
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [isExportingXlsx, setIsExportingXlsx] = React.useState(false);

  const {
    canInstall,
    isInstalled,
    isIos,
    isInstalling,
    promptInstall,
  } = usePwaInstall();

  const handleInstallApp = async () => {
    const outcome = await promptInstall();
    if (outcome === "accepted") {
      toast.success(s.appInstallSuccessToast);
    } else if (outcome === "dismissed") {
      toast.info(s.appInstallDismissedToast);
    }
  };

  const themeOptions = React.useMemo<
    {
      value: ThemeOptionValue;
      label: string;
      description: string;
      icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
    }[]
  >(
    () => [
      {
        value: "light",
        label: s.themeLightLabel,
        description: s.themeLightDesc,
        icon: Sun,
      },
      {
        value: "dark",
        label: s.themeDarkLabel,
        description: s.themeDarkDesc,
        icon: Moon,
      },
      {
        value: "system",
        label: s.themeSystemLabel,
        description: s.themeSystemDesc,
        icon: Monitor,
      },
    ],
    [s]
  );

  const languageOptions = React.useMemo<
    {
      value: Locale;
      code: string;
      label: string;
      description: string;
    }[]
  >(
    () => [
      {
        value: "id",
        code: "ID",
        label: s.languageIdLabel,
        description: s.languageIdDesc,
      },
      {
        value: "en",
        code: "EN",
        label: s.languageEnLabel,
        description: s.languageEnDesc,
      },
    ],
    [s]
  );

  const displayName =
    mode === "demo"
      ? messages.shell.demoUser
      : user?.fullName ?? user?.email?.split("@")[0] ?? messages.shell.defaultUser;

  const displayEmail =
    mode === "demo"
      ? s.demoEmailDesc
      : user?.email ?? s.cloudEmailFallback;

  const userInitials = React.useMemo(
    () => getInitials(user?.fullName, user?.email),
    [user?.fullName, user?.email]
  );

  const activeWalletsCount = React.useMemo(
    () => wallets.filter((w) => !w.is_archived).length,
    [wallets]
  );

  const activeCategoriesCount = React.useMemo(
    () => categories.filter((c) => !c.is_archived).length,
    [categories]
  );

  const handleSelectTheme = (
    nextTheme: ThemeOptionValue,
    event: React.MouseEvent<HTMLButtonElement>
  ) => {
    setThemeWithTransition(nextTheme, event);
    const labelMap: Record<ThemeOptionValue, string> = {
      light: s.themeToastLight,
      dark: s.themeToastDark,
      system: s.themeToastSystem,
    };
    toast.success(labelMap[nextTheme]);
  };

  const handleSelectLocale = (nextLocale: Locale) => {
    if (nextLocale === locale) return;
    setLocale(nextLocale);
    const nextMessages = getMessages(nextLocale);
    toast.success(nextMessages.settings.languageSwitchedToast);
  };

  const handleConfirmResetDemo = async () => {
    setIsResetting(true);
    try {
      await resetDemoData();
      setResetDialogOpen(false);
      toast.success(messages.shell.resetDemoSuccess);
    } catch {
      toast.error(messages.shell.resetDemoError);
    } finally {
      setIsResetting(false);
    }
  };

  const handleRefreshCloud = async () => {
    setIsRefreshing(true);
    try {
      await refresh();
      toast.success(s.syncSuccess);
    } catch {
      toast.error(s.syncError);
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleDownloadJson = () => {
    try {
      const filename = exportFinanceToJson({
        mode,
        wallets,
        categories,
        transactions,
        budgets,
        recurringSchedules,
      });
      toast.success(s.exportJsonSuccess, {
        description: filename,
      });
    } catch {
      toast.error(s.exportJsonError);
    }
  };

  const handleDownloadXlsx = async () => {
    if (transactions.length === 0 && wallets.length === 0) {
      toast.info(s.exportXlsxEmpty);
      return;
    }

    setIsExportingXlsx(true);
    try {
      const filename = await exportFinanceToXlsx({
        wallets,
        categories,
        transactions,
        budgets,
        recurringSchedules,
        locale,
      });
      toast.success(s.exportXlsxSuccess, {
        description: interpolate(s.exportXlsxSuccessDesc, { filename }),
      });
    } catch {
      toast.error(s.exportXlsxError);
    } finally {
      setIsExportingXlsx(false);
    }
  };

  const handleConfirmSignOut = async () => {
    setIsSigningOut(true);
    try {
      if (mode === "demo") {
        exitDemoMode();
        setSignOutDialogOpen(false);
        toast.info(s.signOutDemoToast);
        router.replace("/");
        return;
      }

      if (isSupabaseConfigured()) {
        const supabase = createClient();
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }
      setSignOutDialogOpen(false);
      toast.info(s.signOutCloudToast);
      router.replace("/");
    } catch (err) {
      toast.error(s.signOutErrorToast, {
        description:
          err instanceof Error ? err.message : messages.common.tryAgain,
      });
    } finally {
      setIsSigningOut(false);
    }
  };

  if (isLoading) {
    return <SettingsSkeleton />;
  }

  const currentTheme: ThemeOptionValue =
    mounted && (theme === "light" || theme === "dark" || theme === "system")
      ? theme
      : "system";

  const activeLanguageLabel =
    locale === "en" ? s.languageEnLabel : s.languageIdLabel;

  const isDarkMode = mounted && resolvedTheme === "dark";

  const colorThemeLabels: Record<ColorThemeId, string> = {
    terracotta: s.colorThemeTerracotta,
    sage: s.colorThemeSage,
    ocean: s.colorThemeOcean,
    indigo: s.colorThemeIndigo,
    plum: s.colorThemePlum,
    amber: s.colorThemeAmber,
  };

  const activeColorThemeLabel = colorThemeLabels[colorTheme];

  return (
    <div className="motion-stagger max-w-3xl flex flex-col gap-6">
      {/* Page Header */}
      <header className="flex flex-col gap-0.5">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          {s.title}
        </h1>
        <p className="text-sm text-muted-foreground">{s.subtitle}</p>
      </header>

      {/* 1. Kartu Profil & Status Akun */}
      <section
        aria-labelledby="settings-profile-heading"
        className="rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 sm:p-6 flex flex-col gap-5"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="settings-profile-heading"
            className="font-sans text-base sm:text-lg font-semibold text-foreground"
          >
            {s.profileHeading}
          </h2>
          {mode === "demo" ? (
            <Badge className="rounded-full bg-warning-container text-on-warning-container border-0 gap-1">
              <HardDrive className="size-3" strokeWidth={2} aria-hidden="true" />
              <span>{s.badgeDemo}</span>
            </Badge>
          ) : (
            <Badge className="rounded-full bg-income-container text-on-income-container border-0 gap-1">
              <Cloud className="size-3" strokeWidth={2} aria-hidden="true" />
              <span>{s.badgeCloud}</span>
            </Badge>
          )}
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-outline-variant/80 bg-surface-container-low/70 dark:bg-surface-container/60 p-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar className="size-12 shrink-0">
              {mode === "supabase" && user?.avatarUrl ? (
                <AvatarImage src={user.avatarUrl} alt={displayName} />
              ) : null}
              <AvatarFallback
                className={cn(
                  "text-sm font-semibold",
                  mode === "demo"
                    ? "bg-primary-container/20 text-primary"
                    : "bg-secondary-container text-on-secondary-container"
                )}
              >
                {mode === "demo" ? (
                  <Sparkles className="size-5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  userInitials
                )}
              </AvatarFallback>
            </Avatar>

            <div className="min-w-0">
              <p className="text-base font-semibold text-foreground truncate">
                {displayName}
              </p>
              <p className="text-xs sm:text-sm text-muted-foreground truncate">
                {displayEmail}
              </p>
            </div>
          </div>

          {mode === "demo" ? (
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled
                className="rounded-full gap-1.5 text-xs sm:text-sm"
              >
                <Pencil className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>{s.editProfileAction}</span>
              </Button>
              <GoogleSignInButton
                nextPath="/dashboard"
                label={messages.shell.signInGoogle}
                variant="primary"
                className="shrink-0 text-xs sm:text-sm"
              />
            </div>
          ) : (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setProfileDialogOpen(true)}
              className="rounded-full gap-1.5 shrink-0 text-xs sm:text-sm cursor-pointer"
            >
              <Pencil className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>{s.editProfileAction}</span>
            </Button>
          )}
        </div>

        {mode === "demo" && (
          <p className="text-xs text-muted-foreground -mt-2">
            {s.editProfileDemoHint}
          </p>
        )}

        <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
          <ShieldCheck
            className="size-4 text-secondary shrink-0 mt-0.5"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            {mode === "demo" ? s.demoSecurityNote : s.cloudSecurityNote}
          </p>
        </div>
      </section>

      {/* 2. Kartu Tampilan / Tema */}
      <section
        aria-labelledby="settings-theme-heading"
        className="rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2
              id="settings-theme-heading"
              className="font-sans text-base sm:text-lg font-semibold text-foreground"
            >
              {s.themeHeading}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              {s.themeSubtitle}
            </p>
          </div>
          {mounted && resolvedTheme && (
            <span className="text-xs font-medium text-muted-foreground">
              {interpolate(s.themeActiveLabel, {
                theme:
                  resolvedTheme === "dark"
                    ? s.themeDarkLabel
                    : s.themeLightLabel,
              })}
            </span>
          )}
        </div>

        <div
          role="radiogroup"
          aria-label={s.themeRadiogroupAria}
          className="grid grid-cols-3 gap-2 sm:gap-3"
        >
          {themeOptions.map((option) => {
            const Icon = option.icon;
            const isSelected = currentTheme === option.value;

            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={(event) => handleSelectTheme(option.value, event)}
                className={cn(
                  "relative rounded-xl border p-3 sm:p-4 text-center sm:text-left transition-colors duration-150 flex flex-col items-center sm:items-stretch gap-2 sm:gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                  isSelected
                    ? "border-transparent"
                    : "border-outline-variant bg-surface-container-low/50 hover:bg-surface-container-high/70"
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="settings-theme-active-ring"
                    aria-hidden="true"
                    transition={SNAPPY_SPRING}
                    className="pointer-events-none absolute inset-0 rounded-xl border-2 border-primary bg-primary-container/10 dark:bg-primary-container/25"
                  />
                )}
                <div className="relative z-10 flex items-center justify-center sm:justify-between gap-2 w-full">
                  <span
                    className={cn(
                      "size-9 rounded-full inline-flex items-center justify-center transition-colors",
                      isSelected
                        ? "bg-primary text-primary-foreground"
                        : "bg-surface-container text-muted-foreground"
                    )}
                  >
                    <Icon className="size-4" strokeWidth={1.75} aria-hidden="true" />
                  </span>

                  {isSelected && (
                    <span className="hidden sm:inline-flex size-5 rounded-full bg-primary text-primary-foreground items-center justify-center">
                      <Check className="size-3" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                  )}
                </div>

                <div className="relative z-10">
                  <p className="text-xs sm:text-sm font-semibold text-foreground">
                    {option.label}
                  </p>
                  <p className="hidden sm:block text-xs text-muted-foreground mt-0.5">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Sub-bagian Warna Tema */}
        <div className="pt-4 border-t border-outline-variant/70 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-sans text-sm sm:text-base font-semibold text-foreground">
                {s.colorThemeHeading}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {s.colorThemeSubtitle}
              </p>
            </div>
            {mounted && (
              <span className="text-xs font-medium text-muted-foreground">
                {interpolate(s.colorThemeActiveLabel, {
                  color: activeColorThemeLabel,
                })}
              </span>
            )}
          </div>

          <div
            role="radiogroup"
            aria-label={s.colorThemeRadiogroupAria}
            className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-2.5"
          >
            {COLOR_THEME_PRESETS.map((preset) => {
              const isSelected = mounted
                ? colorTheme === preset.id
                : preset.id === "terracotta";
              const label = colorThemeLabels[preset.id];
              const swatchColor = isDarkMode
                ? preset.swatchDark
                : preset.swatchLight;
              const checkColor = isDarkMode
                ? preset.checkOnDark
                : preset.checkOnLight;

              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setColorTheme(preset.id)}
                  className={cn(
                    "relative rounded-xl border px-2.5 py-3 text-center transition-colors duration-150 flex flex-col items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                    isSelected
                      ? "border-transparent"
                      : "border-outline-variant bg-surface-container-low/50 hover:bg-surface-container-high/70"
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="settings-color-theme-active-ring"
                      aria-hidden="true"
                      transition={SNAPPY_SPRING}
                      className="pointer-events-none absolute inset-0 rounded-xl border-2 border-primary bg-primary-container/10 dark:bg-primary-container/25"
                    />
                  )}

                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: swatchColor }}
                    className="relative z-10 size-8 rounded-full inline-flex items-center justify-center ring-1 ring-black/10 dark:ring-white/15 shrink-0"
                  >
                    {isSelected && (
                      <Check
                        className="size-4"
                        strokeWidth={2.5}
                        style={{ color: checkColor }}
                      />
                    )}
                  </span>

                  <span className="relative z-10 text-xs font-medium text-foreground">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Kartu Bahasa (ID & EN) */}
      <section
        aria-labelledby="settings-language-heading"
        className="rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-start gap-3">
            <span className="size-9 rounded-full bg-surface-container text-primary inline-flex items-center justify-center shrink-0 mt-0.5">
              <Globe className="size-4" strokeWidth={1.75} aria-hidden="true" />
            </span>
            <div>
              <h2
                id="settings-language-heading"
                className="font-sans text-base sm:text-lg font-semibold text-foreground"
              >
                {s.languageHeading}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                {s.languageSubtitle}
              </p>
            </div>
          </div>
          {mounted && (
            <span className="text-xs font-medium text-muted-foreground">
              {interpolate(s.languageActiveLabel, {
                language: activeLanguageLabel,
              })}
            </span>
          )}
        </div>

        <div
          role="radiogroup"
          aria-label={s.languageRadiogroupAria}
          className="grid grid-cols-2 gap-2.5 sm:gap-3"
        >
          {languageOptions.map((option) => {
            const isSelected = locale === option.value;

            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => handleSelectLocale(option.value)}
                className={cn(
                  "relative rounded-xl border p-3.5 sm:p-4 text-left transition-colors duration-150 flex flex-col gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                  isSelected
                    ? "border-transparent"
                    : "border-outline-variant bg-surface-container-low/50 hover:bg-surface-container-high/70"
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="settings-locale-active-ring"
                    aria-hidden="true"
                    transition={SNAPPY_SPRING}
                    className="pointer-events-none absolute inset-0 rounded-xl border-2 border-primary bg-primary-container/10 dark:bg-primary-container/25"
                  />
                )}
                <div className="relative z-10 flex items-center justify-between gap-2 w-full">
                  <span
                    className={cn(
                      "h-8 min-w-10 px-2.5 rounded-full inline-flex items-center justify-center font-mono text-xs font-semibold tracking-wide transition-colors",
                      isSelected
                        ? "bg-primary text-primary-foreground"
                        : "bg-surface-container text-muted-foreground"
                    )}
                  >
                    {option.code}
                  </span>

                  {isSelected && (
                    <span className="inline-flex size-5 rounded-full bg-primary text-primary-foreground items-center justify-center">
                      <Check className="size-3" strokeWidth={2.5} aria-hidden="true" />
                    </span>
                  )}
                </div>

                <div className="relative z-10">
                  <p className="text-xs sm:text-sm font-semibold text-foreground">
                    {option.label}
                  </p>
                  <p className="hidden sm:block text-xs text-muted-foreground mt-0.5">
                    {option.description}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Sub-bagian Warna Tema */}
        <div className="pt-4 border-t border-outline-variant/70 flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-sans text-sm sm:text-base font-semibold text-foreground">
                {s.colorThemeHeading}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                {s.colorThemeSubtitle}
              </p>
            </div>
            {mounted && (
              <span className="text-xs font-medium text-muted-foreground">
                {interpolate(s.colorThemeActiveLabel, {
                  color: activeColorThemeLabel,
                })}
              </span>
            )}
          </div>

          <div
            role="radiogroup"
            aria-label={s.colorThemeRadiogroupAria}
            className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-2.5"
          >
            {COLOR_THEME_PRESETS.map((preset) => {
              const isSelected = mounted
                ? colorTheme === preset.id
                : preset.id === "terracotta";
              const label = colorThemeLabels[preset.id];
              const swatchColor = isDarkMode
                ? preset.swatchDark
                : preset.swatchLight;
              const checkColor = isDarkMode
                ? preset.checkOnDark
                : preset.checkOnLight;

              return (
                <button
                  key={preset.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setColorTheme(preset.id)}
                  className={cn(
                    "relative rounded-xl border px-2.5 py-3 text-center transition-colors duration-150 flex flex-col items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
                    isSelected
                      ? "border-transparent"
                      : "border-outline-variant bg-surface-container-low/50 hover:bg-surface-container-high/70"
                  )}
                >
                  {isSelected && (
                    <motion.span
                      layoutId="settings-color-theme-active-ring"
                      aria-hidden="true"
                      transition={SNAPPY_SPRING}
                      className="pointer-events-none absolute inset-0 rounded-xl border-2 border-primary bg-primary-container/10 dark:bg-primary-container/25"
                    />
                  )}

                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: swatchColor }}
                    className="relative z-10 size-8 rounded-full inline-flex items-center justify-center ring-1 ring-black/10 dark:ring-white/15 shrink-0"
                  >
                    {isSelected && (
                      <Check
                        className="size-4"
                        strokeWidth={2.5}
                        style={{ color: checkColor }}
                      />
                    )}
                  </span>

                  <span className="relative z-10 text-xs font-medium text-foreground">
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. Kartu Unduh / Pasang Aplikasi (PWA) */}
      <section
        aria-labelledby="settings-app-install-heading"
        className="rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-start gap-3">
          <span className="size-9 rounded-full bg-surface-container text-primary inline-flex items-center justify-center shrink-0 mt-0.5">
            <Smartphone className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
              <h2
                id="settings-app-install-heading"
                className="font-sans text-base sm:text-lg font-semibold text-foreground"
              >
                {s.appInstallHeading}
              </h2>

              {mounted && isInstalled && (
                <Badge className="rounded-full bg-income-container text-on-income-container border-0 gap-1 shrink-0 whitespace-nowrap">
                  <CheckCircle2
                    className="size-3 shrink-0"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span>{s.appInstallBadgeInstalled}</span>
                </Badge>
              )}
              {mounted && !isInstalled && canInstall && (
                <Badge className="rounded-full bg-secondary-container text-on-secondary-container border-0 gap-1.5 shrink-0 whitespace-nowrap">
                  <span
                    className="size-1.5 rounded-full bg-current shrink-0"
                    aria-hidden="true"
                  />
                  <span>{s.appInstallBadgeReady}</span>
                </Badge>
              )}
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              {s.appInstallSubtitle}
            </p>
          </div>
        </div>

        <div className="rounded-xl border border-outline-variant/80 bg-surface-container-low/70 dark:bg-surface-container/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {mounted && isInstalled ? (
            <div className="flex items-start gap-2.5 min-w-0">
              <CheckCircle2
                className="size-5 text-secondary shrink-0 mt-0.5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {s.appInstallInstalledTitle}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  {s.appInstallInstalledDesc}
                </p>
              </div>
            </div>
          ) : mounted && canInstall ? (
            <>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-foreground">
                  {s.appInstallReadyTitle}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                  {s.appInstallReadyDesc}
                </p>
              </div>
              <Button
                type="button"
                onClick={() => void handleInstallApp()}
                disabled={isInstalling}
                className="w-full sm:w-auto h-10 sm:h-9 rounded-full shrink-0 cursor-pointer"
              >
                {isInstalling ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Download className="size-4" strokeWidth={1.75} aria-hidden="true" />
                )}
                <span>
                  {isInstalling ? s.appInstallInstalling : s.appInstallAction}
                </span>
              </Button>
            </>
          ) : (
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {s.appInstallReadyTitle}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                {mounted && isIos ? s.appInstallIosGuide : s.appInstallManualGuide}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 5. Kartu Pengelolaan Data */}
      <section
        aria-labelledby="settings-data-heading"
        className="rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 sm:p-6 flex flex-col gap-4"
      >
        <div className="flex items-start gap-3">
          <span className="size-9 rounded-full bg-surface-container text-primary inline-flex items-center justify-center shrink-0 mt-0.5">
            <Database className="size-4" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <div>
            <h2
              id="settings-data-heading"
              className="font-sans text-base sm:text-lg font-semibold text-foreground"
            >
              {s.dataHeading}
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              {mode === "demo" ? s.dataDemoSubtitle : s.dataCloudSubtitle}
            </p>
          </div>
        </div>

        {/* Ringkasan Statistik Data */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            { label: s.statWallets, count: activeWalletsCount },
            { label: s.statCategories, count: activeCategoriesCount },
            { label: s.statTransactions, count: transactions.length },
            { label: s.statBudgets, count: budgets.length },
            { label: s.statSchedules, count: recurringSchedules.length },
          ].map((stat, idx) => (
            <div
              key={stat.label}
              className={cn(
                "rounded-xl border border-outline-variant/70 bg-surface-container-low/70 dark:bg-surface-container/60 px-3 py-2.5 flex flex-col gap-0.5",
                idx === 4 && "col-span-2 sm:col-span-1"
              )}
            >
              <span className="text-[11px] font-medium text-muted-foreground">
                {stat.label}
              </span>
              <span className="font-mono text-base font-semibold tabular-nums text-foreground">
                {stat.count}
              </span>
            </div>
          ))}
        </div>

        {/* Ekspor / Unduh Data (JSON & Excel .xlsx) */}
        <div className="pt-3 border-t border-outline-variant/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-foreground">
              {s.exportTitle}
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              {s.exportSubtitle}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2 w-full sm:w-auto sm:flex sm:flex-wrap sm:items-center shrink-0">
            <Button
              type="button"
              variant="outline"
              onClick={handleDownloadJson}
              className="h-10 sm:h-9 rounded-full cursor-pointer"
            >
              <FileJson className="size-4 text-primary shrink-0" strokeWidth={1.75} aria-hidden="true" />
              <span className="truncate">{s.downloadJson}</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleDownloadXlsx()}
              disabled={
                isExportingXlsx ||
                (transactions.length === 0 && wallets.length === 0)
              }
              className="h-10 sm:h-9 rounded-full cursor-pointer"
            >
              {isExportingXlsx ? (
                <Loader2 className="size-4 animate-spin text-secondary shrink-0" aria-hidden="true" />
              ) : (
                <FileSpreadsheet className="size-4 text-secondary shrink-0" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span className="sm:hidden truncate">
                {isExportingXlsx ? s.preparingExport : s.downloadExcelShort}
              </span>
              <span className="hidden sm:inline">
                {isExportingXlsx ? s.preparingExport : s.downloadExcelFull}
              </span>
            </Button>
          </div>
        </div>

        {mode === "demo" ? (
          <div className="pt-2 border-t border-outline-variant/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {s.resetDemoTitle}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {s.resetDemoSubtitle}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetDialogOpen(true)}
              className="w-full sm:w-auto h-10 sm:h-9 rounded-full shrink-0 border-warning/40 text-warning hover:bg-warning-container/40 cursor-pointer"
            >
              <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden="true" />
              <span>{s.resetDemoAction}</span>
            </Button>
          </div>
        ) : (
          <div className="pt-2 border-t border-outline-variant/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                {s.syncTitle}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {s.syncSubtitle}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={isRefreshing}
              onClick={() => void handleRefreshCloud()}
              className="w-full sm:w-auto h-10 sm:h-9 rounded-full shrink-0 cursor-pointer"
            >
              {isRefreshing ? (
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              ) : (
                <RefreshCw className="size-4" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{isRefreshing ? s.syncing : s.syncAction}</span>
            </Button>
          </div>
        )}
      </section>

      {/* 5. Kartu Sesi & Keluar */}
      <section
        aria-labelledby="settings-session-heading"
        className="rounded-2xl border border-danger/30 bg-surface-container-lowest dark:bg-surface-container-low p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="min-w-0">
          <h2
            id="settings-session-heading"
            className="font-sans text-base font-semibold text-foreground"
          >
            {mode === "demo" ? s.sessionDemoHeading : s.sessionCloudHeading}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {mode === "demo" ? s.sessionDemoSubtitle : s.sessionCloudSubtitle}
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setSignOutDialogOpen(true)}
          className="w-full sm:w-auto h-10 sm:h-9 rounded-full shrink-0 bg-danger text-white hover:bg-danger/90 dark:text-[#410002] cursor-pointer"
        >
          <LogOut className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span>
            {mode === "demo" ? s.sessionDemoAction : s.sessionCloudAction}
          </span>
        </Button>
      </section>

      {/* Dialog Edit Profil (showCloseButton=true sesuai DESIGN.md) */}
      <ProfileFormDialog
        open={profileDialogOpen}
        onOpenChange={setProfileDialogOpen}
      />

      {/* Dialog Konfirmasi Reset Data Demo (showCloseButton=false sesuai DESIGN.md) */}
      <ConfirmActionDialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        variant="warning"
        icon={<RotateCcw className="size-5" strokeWidth={1.75} />}
        title={s.resetDialogTitle}
        description={s.resetDialogDescription}
        confirmLabel={s.resetDialogConfirm}
        cancelLabel={messages.common.cancel}
        isLoading={isResetting}
        onConfirm={handleConfirmResetDemo}
      />

      {/* Dialog Konfirmasi Keluar (showCloseButton=false sesuai DESIGN.md) */}
      <ConfirmActionDialog
        open={signOutDialogOpen}
        onOpenChange={setSignOutDialogOpen}
        variant="destructive"
        icon={<LogOut className="size-5" strokeWidth={1.75} />}
        title={
          mode === "demo" ? s.signOutDemoDialogTitle : s.signOutCloudDialogTitle
        }
        description={
          mode === "demo"
            ? s.signOutDemoDialogDescription
            : s.signOutCloudDialogDescription
        }
        confirmLabel={
          mode === "demo" ? messages.shell.exitDemo : s.sessionCloudAction
        }
        cancelLabel={messages.common.cancel}
        isLoading={isSigningOut}
        onConfirm={handleConfirmSignOut}
      />
    </div>
  );
}
