"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { OnboardingDialog } from "@/components/auth/onboarding-dialog";
import { PageTransition } from "@/components/motion/motion-primitives";
import {
  hasDemoModeCookie,
  useFinance,
} from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { DemoModeBanner } from "@/components/layout/demo-mode-banner";
import { DesktopSidebar } from "@/components/layout/desktop-sidebar";
import { MobileBottomNav } from "@/components/layout/mobile-bottom-nav";
import { MobileHeader } from "@/components/layout/mobile-header";
import { TransactionModalProvider } from "@/components/layout/transaction-modal-context";
import { useSidebarWidth } from "@/components/layout/use-sidebar-width";
import { useTodayISO } from "@/components/shared/use-current-month";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

function getUserInitials(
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

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { messages } = useLanguage();
  const {
    mode,
    user,
    isLoading,
    recurringSchedules,
    exitDemoMode,
  } = useFinance();

  const isSigningOutRef = React.useRef(false);

  // Client-side safeguard jika cookie demo dihapus atau sesi berakhir di tab lain
  React.useEffect(() => {
    if (isLoading || isSigningOutRef.current) return;
    if (mode === "demo" && !user && !hasDemoModeCookie()) {
      router.replace("/login");
    }
  }, [isLoading, mode, user, router]);

  const todayISO = useTodayISO();

  const dueRecurringCount = React.useMemo(() => {
    if (!todayISO) return 0;
    return recurringSchedules.filter(
      (schedule) => schedule.is_active && schedule.next_due_date <= todayISO
    ).length;
  }, [recurringSchedules, todayISO]);

  const userInitials = React.useMemo(
    () => getUserInitials(user?.fullName, user?.email),
    [user?.fullName, user?.email]
  );

  const handleSignOut = React.useCallback(async () => {
    isSigningOutRef.current = true;
    if (mode === "demo") {
      exitDemoMode();
      router.replace("/");
      return;
    }

    if (isSupabaseConfigured()) {
      const supabase = createClient();
      await supabase.auth.signOut();
    }
    router.replace("/");
  }, [mode, exitDemoMode, router]);

  const {
    width: sidebarWidth,
    isResizing: isSidebarResizing,
    startResizing: startSidebarResize,
    setWidth: setSidebarWidth,
    resetWidth: resetSidebarWidth,
  } = useSidebarWidth();

  return (
    <TransactionModalProvider>
      <div
        style={
          { "--sidebar-width": `${sidebarWidth}px` } as React.CSSProperties
        }
        className="min-h-screen flex bg-background text-foreground"
      >
        {/* Onboarding Wizard untuk User Google Baru */}
        <OnboardingDialog />

        {/* Sidebar Desktop (>= lg) */}
        <DesktopSidebar
          dueRecurringCount={dueRecurringCount}
          userInitials={userInitials}
          onSignOut={handleSignOut}
          width={sidebarWidth}
          isResizing={isSidebarResizing}
          onStartResize={startSidebarResize}
          onSetWidth={setSidebarWidth}
          onResetWidth={resetSidebarWidth}
        />

        {/* Area Konten Utama */}
        <div
          className={cn(
            "flex-1 flex flex-col min-w-0 lg:pl-(--sidebar-width)",
            !isSidebarResizing && "transition-[padding-left] duration-150 ease-out"
          )}
        >
          <MobileHeader userInitials={userInitials} />
          <DemoModeBanner />

          <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-8">
            <PageTransition key={pathname}>{children}</PageTransition>
          </main>

          <footer className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 pb-24 lg:pb-6 border-t border-outline-variant/60 flex items-center justify-center sm:justify-between gap-1 text-xs font-medium text-muted-foreground">
            <p className="sm:hidden">
              {messages.common.appName} &bull; {messages.common.madeBy}
            </p>
            <p className="hidden sm:block">{messages.common.appName}</p>
            <p className="hidden sm:block">{messages.common.madeBy}</p>
          </footer>
        </div>

        {/* Bottom Navigation Bar Mobile (< lg) */}
        <MobileBottomNav
          dueRecurringCount={dueRecurringCount}
          userInitials={userInitials}
          onSignOut={handleSignOut}
        />
      </div>
    </TransactionModalProvider>
  );
}
