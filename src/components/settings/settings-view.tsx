"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { useThemeTransition } from "@/components/shared/use-theme-transition";
import {
  Check,
  Cloud,
  Database,
  FileJson,
  FileSpreadsheet,
  HardDrive,
  Loader2,
  LogOut,
  Monitor,
  Moon,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
} from "lucide-react";
import { toast } from "sonner";
import { motion } from "motion/react";

import { SNAPPY_SPRING } from "@/components/motion/motion-primitives";
import { GoogleSignInButton } from "@/components/auth/auth-buttons";
import { useFinance } from "@/components/providers/finance-provider";
import { ConfirmActionDialog } from "@/components/shared/confirm-action-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  exportFinanceToJson,
  exportFinanceToXlsx,
} from "@/lib/export-data";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

type ThemeOptionValue = "light" | "dark" | "system";

const THEME_OPTIONS: {
  value: ThemeOptionValue;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
}[] = [
  {
    value: "light",
    label: "Terang",
    description: "Permukaan alabaster hangat",
    icon: Sun,
  },
  {
    value: "dark",
    label: "Gelap",
    description: "Nyaman di ruangan redup",
    icon: Moon,
  },
  {
    value: "system",
    label: "Sistem",
    description: "Ikuti pengaturan perangkat",
    icon: Monitor,
  },
];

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
  return (
    <div
      className="max-w-3xl flex flex-col gap-6"
      aria-busy="true"
      aria-label="Memuat pengaturan"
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
  const { theme, resolvedTheme, setThemeWithTransition } = useThemeTransition();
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

  const [signOutDialogOpen, setSignOutDialogOpen] = React.useState(false);
  const [isSigningOut, setIsSigningOut] = React.useState(false);

  const [isRefreshing, setIsRefreshing] = React.useState(false);
  const [isExportingXlsx, setIsExportingXlsx] = React.useState(false);

  const displayName =
    mode === "demo"
      ? "Pengguna Demo"
      : user?.fullName ?? user?.email?.split("@")[0] ?? "Pengguna";

  const displayEmail =
    mode === "demo"
      ? "Data contoh tersimpan lokal di browser ini"
      : user?.email ?? "Akun Google terhubung";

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
      light: "Tema Terang diaktifkan",
      dark: "Tema Gelap diaktifkan",
      system: "Tema mengikuti pengaturan sistem",
    };
    toast.success(labelMap[nextTheme]);
  };

  const handleConfirmResetDemo = async () => {
    setIsResetting(true);
    try {
      await resetDemoData();
      setResetDialogOpen(false);
      toast.success("Data Mode Demo telah direset ke kondisi awal.");
    } catch {
      toast.error("Gagal mereset data demo. Silakan coba lagi.");
    } finally {
      setIsResetting(false);
    }
  };

  const handleRefreshCloud = async () => {
    setIsRefreshing(true);
    try {
      await refresh();
      toast.success("Data berhasil disinkronkan ulang.");
    } catch {
      toast.error("Gagal memuat ulang data. Periksa koneksi internet Anda.");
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
      toast.success("Backup JSON berhasil diunduh", {
        description: filename,
      });
    } catch {
      toast.error("Gagal mengekspor data JSON. Silakan coba lagi.");
    }
  };

  const handleDownloadXlsx = async () => {
    if (transactions.length === 0 && wallets.length === 0) {
      toast.info("Belum ada data untuk diekspor ke Excel.");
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
      });
      toast.success("Laporan Excel (.xlsx) berhasil diunduh", {
        description: `Tersimpan di ${filename} (dilengkapi filter Bulan otomatis di Excel).`,
      });
    } catch {
      toast.error("Gagal mengekspor laporan Excel. Silakan coba lagi.");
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
        toast.info("Keluar dari Mode Demo.");
        router.replace("/");
        return;
      }

      if (isSupabaseConfigured()) {
        const supabase = createClient();
        const { error } = await supabase.auth.signOut();
        if (error) throw error;
      }
      setSignOutDialogOpen(false);
      toast.info("Anda telah keluar dari akun.");
      router.replace("/");
    } catch (err) {
      toast.error("Gagal keluar dari akun.", {
        description:
          err instanceof Error ? err.message : "Silakan coba lagi.",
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

  return (
    <div className="motion-stagger max-w-3xl flex flex-col gap-6">
      {/* Page Header */}
      <header className="flex flex-col gap-0.5">
        <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
          Pengaturan
        </h1>
        <p className="text-sm text-muted-foreground">
          Kelola profil, preferensi tampilan tema, data aplikasi, dan sesi akun Anda.
        </p>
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
            Profil &amp; Status Akun
          </h2>
          {mode === "demo" ? (
            <Badge className="rounded-full bg-warning-container text-on-warning-container border-0 gap-1">
              <HardDrive className="size-3" strokeWidth={2} aria-hidden="true" />
              <span>Mode Demo Lokal</span>
            </Badge>
          ) : (
            <Badge className="rounded-full bg-income-container text-on-income-container border-0 gap-1">
              <Cloud className="size-3" strokeWidth={2} aria-hidden="true" />
              <span>Tersinkronisasi Cloud</span>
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

          {mode === "demo" && (
            <GoogleSignInButton
              nextPath="/dashboard"
              label="Masuk dengan Google"
              variant="primary"
              className="shrink-0 text-xs sm:text-sm"
            />
          )}
        </div>

        <div className="flex items-start gap-2.5 text-xs text-muted-foreground">
          <ShieldCheck
            className="size-4 text-secondary shrink-0 mt-0.5"
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <p className="leading-relaxed">
            {mode === "demo"
              ? "Saat menggunakan Mode Demo, seluruh perubahan hanya disimpan di localStorage browser Anda. Masuk dengan Google kapan saja untuk menyimpan data secara aman di Supabase."
              : "Data keuangan Anda dilindungi oleh Row Level Security (RLS) Supabase sehingga hanya akun Anda yang dapat membaca dan mengubahnya."}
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
              Tema Tampilan
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              Pilih tampilan warna yang paling nyaman untuk mata Anda.
            </p>
          </div>
          {mounted && resolvedTheme && (
            <span className="text-xs font-medium text-muted-foreground">
              Aktif: {resolvedTheme === "dark" ? "Gelap" : "Terang"}
            </span>
          )}
        </div>

        <div
          role="radiogroup"
          aria-label="Pilihan tema tampilan"
          className="grid grid-cols-3 gap-2 sm:gap-3"
        >
          {THEME_OPTIONS.map((option) => {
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
      </section>

      {/* 3. Kartu Pengelolaan Data */}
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
              Pengelolaan Data
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
              {mode === "demo"
                ? "Ringkasan data contoh lokal yang tersimpan di browser saat ini."
                : "Ringkasan data keuangan Anda yang tersimpan di Supabase."}
            </p>
          </div>
        </div>

        {/* Ringkasan Statistik Data */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {[
            { label: "Dompet", count: activeWalletsCount },
            { label: "Kategori", count: activeCategoriesCount },
            { label: "Transaksi", count: transactions.length },
            { label: "Anggaran", count: budgets.length },
            { label: "Jadwal", count: recurringSchedules.length },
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
              Unduh &amp; Cadangkan Data
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Unduh cadangan lengkap dalam format JSON, atau laporan tabel rapi dalam format Excel (.xlsx) dengan filter per bulan.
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
              <span className="truncate">Unduh JSON</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleDownloadXlsx()}
              disabled={isExportingXlsx || (transactions.length === 0 && wallets.length === 0)}
              className="h-10 sm:h-9 rounded-full cursor-pointer"
            >
              {isExportingXlsx ? (
                <Loader2 className="size-4 animate-spin text-secondary shrink-0" aria-hidden="true" />
              ) : (
                <FileSpreadsheet className="size-4 text-secondary shrink-0" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span className="sm:hidden truncate">
                {isExportingXlsx ? "Menyiapkan..." : "Unduh Excel"}
              </span>
              <span className="hidden sm:inline">
                {isExportingXlsx ? "Menyiapkan..." : "Unduh Excel (.xlsx)"}
              </span>
            </Button>
          </div>
        </div>

        {mode === "demo" ? (
          <div className="pt-2 border-t border-outline-variant/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Reset Data Contoh Demo
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Kembalikan seluruh dompet, transaksi 6 bulan, anggaran, dan jadwal jatuh tempo ke data contoh awal.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setResetDialogOpen(true)}
              className="w-full sm:w-auto h-10 sm:h-9 rounded-full shrink-0 border-warning/40 text-warning hover:bg-warning-container/40 cursor-pointer"
            >
              <RotateCcw className="size-4" strokeWidth={1.75} aria-hidden="true" />
              <span>Reset Data Demo</span>
            </Button>
          </div>
        ) : (
          <div className="pt-2 border-t border-outline-variant/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-foreground">
                Sinkronkan Ulang Data
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Ambil ulang data terbaru dari server Supabase jika Anda membuka akun di perangkat lain.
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
              <span>{isRefreshing ? "Menyinkronkan..." : "Muat Ulang Data"}</span>
            </Button>
          </div>
        )}
      </section>

      {/* 4. Kartu Sesi & Keluar */}
      <section
        aria-labelledby="settings-session-heading"
        className="rounded-2xl border border-danger/30 bg-surface-container-lowest dark:bg-surface-container-low p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="min-w-0">
          <h2
            id="settings-session-heading"
            className="font-sans text-base font-semibold text-foreground"
          >
            {mode === "demo" ? "Keluar dari Mode Demo" : "Keluar Akun"}
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
            {mode === "demo"
              ? "Akhiri sesi Mode Demo dan kembali ke halaman utama. Data contoh lokal tetap tersimpan di browser."
              : "Akhiri sesi masuk Anda di perangkat ini dan kembali ke halaman utama."}
          </p>
        </div>

        <Button
          type="button"
          onClick={() => setSignOutDialogOpen(true)}
          className="w-full sm:w-auto h-10 sm:h-9 rounded-full shrink-0 bg-danger text-white hover:bg-danger/90 dark:text-[#410002] cursor-pointer"
        >
          <LogOut className="size-4" strokeWidth={1.75} aria-hidden="true" />
          <span>{mode === "demo" ? "Keluar Mode Demo" : "Keluar Akun"}</span>
        </Button>
      </section>

      {/* Dialog Konfirmasi Reset Data Demo (showCloseButton=false sesuai DESIGN.md) */}
      <ConfirmActionDialog
        open={resetDialogOpen}
        onOpenChange={setResetDialogOpen}
        variant="warning"
        icon={<RotateCcw className="size-5" strokeWidth={1.75} />}
        title="Reset Data Mode Demo?"
        description="Seluruh perubahan yang Anda buat di Mode Demo (dompet, kategori, transaksi, anggaran, dan jadwal rutin) akan dikembalikan ke data contoh awal."
        confirmLabel="Ya, Reset Data"
        cancelLabel="Batal"
        isLoading={isResetting}
        onConfirm={handleConfirmResetDemo}
      />

      {/* Dialog Konfirmasi Keluar (showCloseButton=false sesuai DESIGN.md) */}
      <ConfirmActionDialog
        open={signOutDialogOpen}
        onOpenChange={setSignOutDialogOpen}
        variant="destructive"
        icon={<LogOut className="size-5" strokeWidth={1.75} />}
        title={mode === "demo" ? "Keluar dari Mode Demo?" : "Keluar dari Akun?"}
        description={
          mode === "demo"
            ? "Anda akan diarahkan kembali ke halaman utama. Anda dapat masuk lagi ke Mode Demo kapan saja."
            : "Sesi akun Google Anda di browser ini akan diakhiri. Anda perlu masuk kembali untuk mengakses data Anda."
        }
        confirmLabel={mode === "demo" ? "Keluar Demo" : "Keluar Akun"}
        cancelLabel="Batal"
        isLoading={isSigningOut}
        onConfirm={handleConfirmSignOut}
      />
    </div>
  );
}
