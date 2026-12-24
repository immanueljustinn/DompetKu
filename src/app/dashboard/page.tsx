"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  LogOut,
  RotateCcw,
  Sparkles,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { OnboardingDialog } from "@/components/auth/onboarding-dialog";
import { useFinance } from "@/components/providers/finance-provider";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { formatRupiah } from "@/lib/format";

export default function DashboardPlaceholderPage() {
  const router = useRouter();
  const {
    mode,
    user,
    wallets,
    categories,
    transactions,
    isLoading,
    resetDemoData,
    exitDemoMode,
  } = useFinance();

  const totalBalance = React.useMemo(
    () =>
      wallets
        .filter((w) => !w.is_archived)
        .reduce((acc, w) => acc + w.balance, 0),
    [wallets]
  );

  const handleResetDemo = async () => {
    try {
      await resetDemoData();
      toast.success("Data Mode Demo telah direset ke kondisi awal.");
    } catch {
      toast.error("Gagal mereset data demo.");
    }
  };

  const handleSignOut = async () => {
    if (mode === "demo") {
      exitDemoMode();
      router.push("/");
      return;
    }

    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    router.push("/login");
  };

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Onboarding Modal untuk User Google Baru */}
      <OnboardingDialog />

      {/* Top Bar Sementara */}
      <header className="border-b border-outline-variant bg-surface-container-low">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <BrandLogo href="/dashboard" size="sm" />
          <div className="flex items-center gap-2">
            <ThemeToggle size="sm" />
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-card dark:bg-surface-container hover:bg-surface-container-high px-3.5 py-1.5 text-xs font-semibold text-foreground transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              <span>{mode === "demo" ? "Keluar Demo" : "Keluar"}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl w-full mx-auto flex-1 px-4 sm:px-6 py-10 flex flex-col gap-6">
        <div className="rounded-3xl border border-outline-variant bg-card dark:bg-surface-container-low p-6 sm:p-8 flex flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-income-container text-on-income-container px-3 py-1 text-xs font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
              {mode === "demo"
                ? "Fase 3 aktif • Mode Demo lokal"
                : `Fase 3 aktif • Masuk sebagai ${user?.email ?? "Google User"}`}
            </span>

            {mode === "demo" && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low hover:bg-surface-container-high px-3 py-1 text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                <span>Reset Demo</span>
              </button>
            )}
          </div>

          <div className="flex flex-col gap-1">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
              Halo, {mode === "demo" ? "Pengguna Demo" : user?.fullName ?? "Pengguna"}!
            </h1>
            <p className="text-sm text-muted-foreground max-w-2xl">
              Autentikasi &amp; Onboarding (Fase 3) sudah siap. Sidebar Desktop,
              Bottom Navigation Mobile, serta Dashboard penuh sesuai desain
              Stitch <strong>Warm Ledger</strong> akan dibangun berikutnya pada{" "}
              <strong>Fase 4</strong> dan <strong>Fase 8</strong>.
            </p>
          </div>

          {/* Ringkasan Cepat Data Aktif */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
                Total Saldo
              </span>
              <p className="font-mono text-base font-semibold tabular-nums text-foreground">
                {isLoading ? "Memuat..." : formatRupiah(totalBalance)}
              </p>
            </div>
            <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                Dompet Aktif
              </span>
              <p className="font-mono text-base font-semibold tabular-nums text-foreground">
                {isLoading ? "..." : wallets.filter((w) => !w.is_archived).length}
              </p>
            </div>
            <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                Kategori
              </span>
              <p className="font-mono text-base font-semibold tabular-nums text-foreground">
                {isLoading
                  ? "..."
                  : categories.filter((c) => !c.is_archived).length}
              </p>
            </div>
            <div className="rounded-2xl border border-outline-variant bg-surface-container-low p-4 flex flex-col gap-1">
              <span className="text-xs font-medium text-muted-foreground">
                Transaksi
              </span>
              <p className="font-mono text-base font-semibold tabular-nums text-foreground">
                {isLoading ? "..." : transactions.length}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-outline-variant">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low hover:bg-surface-container-high px-4 py-2 text-xs font-semibold text-foreground transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5 text-primary" strokeWidth={1.75} aria-hidden="true" />
              <span>Lihat Landing Page</span>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
