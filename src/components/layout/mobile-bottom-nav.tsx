"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Loader2,
  LogOut,
  Menu,
  Plus,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { motion } from "motion/react";
import { SNAPPY_SPRING } from "@/components/motion/motion-primitives";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { interpolate } from "@/lib/i18n";
import { useTransactionModal } from "@/components/layout/transaction-modal-context";
import {
  APP_NAV_ITEMS,
  MOBILE_MORE_HREFS,
  MOBILE_PRIMARY_HREFS,
  isMobileMoreActive,
  isNavItemActive,
} from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

interface MobileBottomNavProps {
  dueRecurringCount: number;
  userInitials: string;
  onSignOut: () => void;
}

export function MobileBottomNav({
  dueRecurringCount,
  userInitials,
  onSignOut,
}: MobileBottomNavProps) {
  const pathname = usePathname();
  const { mode, user, resetDemoData } = useFinance();
  const { messages } = useLanguage();
  const { openTransactionModal } = useTransactionModal();
  const [moreOpen, setMoreOpen] = React.useState(false);
  const [isResetting, setIsResetting] = React.useState(false);

  const primaryItems = React.useMemo(
    () =>
      MOBILE_PRIMARY_HREFS.map((href) =>
        APP_NAV_ITEMS.find((item) => item.href === href)
      ).filter((item): item is NonNullable<typeof item> => Boolean(item)),
    []
  );

  const moreItems = React.useMemo(
    () =>
      MOBILE_MORE_HREFS.map((href) =>
        APP_NAV_ITEMS.find((item) => item.href === href)
      ).filter((item): item is NonNullable<typeof item> => Boolean(item)),
    []
  );

  const moreActive = isMobileMoreActive(pathname);
  const dashboardItem = primaryItems[0];
  const transactionsItem = primaryItems[1];
  const budgetsItem = primaryItems[2];

  const displayName =
    mode === "demo"
      ? messages.shell.demoUser
      : user?.fullName ?? user?.email?.split("@")[0] ?? messages.shell.defaultUser;

  const displaySubtitle =
    mode === "demo"
      ? messages.shell.localDemoMode
      : user?.email ?? messages.shell.googleAccount;

  const handleResetDemo = async () => {
    setIsResetting(true);
    try {
      await resetDemoData();
      toast.success(messages.shell.resetDemoSuccess);
      setMoreOpen(false);
    } catch {
      toast.error(messages.shell.resetDemoErrorShort);
    } finally {
      setIsResetting(false);
    }
  };

  const renderPrimaryTab = (item: (typeof APP_NAV_ITEMS)[number]) => {
    const Icon = item.icon;
    const active = isNavItemActive(pathname, item.href);
    const navCopy = messages.nav[item.key];

    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex flex-col items-center justify-center gap-1 py-1.5 text-[11px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-lg",
          active
            ? "text-primary font-semibold"
            : "text-muted-foreground hover:text-foreground font-medium"
        )}
      >
        {active && (
          <motion.span
            layoutId="mobile-bottom-nav-indicator"
            aria-hidden="true"
            transition={SNAPPY_SPRING}
            className="absolute -top-1.25 left-1/2 -translate-x-1/2 h-0.75 w-7 rounded-full bg-primary"
          />
        )}
        <Icon
          className="w-5 h-5 shrink-0"
          strokeWidth={active ? 2.1 : 1.75}
          aria-hidden="true"
        />
        <span className="truncate">{navCopy.shortLabel ?? navCopy.label}</span>
      </Link>
    );
  };

  return (
    <>
      <nav
        aria-label={messages.shell.mobileNavAria}
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-outline-variant bg-surface-container-low/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 items-center h-16 px-1">
          {dashboardItem && renderPrimaryTab(dashboardItem)}
          {transactionsItem && renderPrimaryTab(transactionsItem)}

          {/* Center FAB: + Catat Transaksi */}
          <div className="flex flex-col items-center justify-center">
            <motion.button
              type="button"
              onClick={() => openTransactionModal()}
              aria-label={messages.shell.recordTransaction}
              whileHover={{ scale: 1.06 }}
              whileTap={{ scale: 0.9 }}
              transition={SNAPPY_SPRING}
              className="w-12 h-12 -mt-5 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md ring-4 ring-background hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <Plus className="w-6 h-6" strokeWidth={2.25} aria-hidden="true" />
            </motion.button>
          </div>

          {budgetsItem && renderPrimaryTab(budgetsItem)}

          {/* Lainnya Drawer Trigger */}
          <button
            type="button"
            onClick={() => setMoreOpen(true)}
            aria-expanded={moreOpen}
            aria-controls="mobile-more-sheet"
            className={cn(
              "relative flex flex-col items-center justify-center gap-1 py-1.5 text-[11px] transition-colors rounded-lg cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              moreActive
                ? "text-primary font-semibold"
                : "text-muted-foreground hover:text-foreground font-medium"
            )}
          >
            {moreActive && (
              <motion.span
                layoutId="mobile-bottom-nav-indicator"
                aria-hidden="true"
                transition={SNAPPY_SPRING}
                className="absolute -top-1.25 left-1/2 -translate-x-1/2 h-0.75 w-7 rounded-full bg-primary"
              />
            )}
            <span className="relative inline-flex">
              <Menu
                className="w-5 h-5 shrink-0"
                strokeWidth={moreActive ? 2.1 : 1.75}
                aria-hidden="true"
              />
              {dueRecurringCount > 0 && (
                <span
                  aria-label={interpolate(messages.shell.dueSchedulesAria, {
                    count: dueRecurringCount,
                  })}
                  className="absolute -top-0.5 -right-1 w-2 h-2 rounded-full bg-warning ring-2 ring-surface-container-low"
                />
              )}
            </span>
            <span>{messages.shell.moreTab}</span>
          </button>
        </div>
      </nav>

      {/* Bottom Sheet Drawer untuk Menu Lainnya */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent
          id="mobile-more-sheet"
          side="bottom"
          className="rounded-t-2xl border-t border-outline-variant bg-card dark:bg-surface-container-high px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] max-h-[85dvh] overflow-y-auto"
        >
          <div className="mx-auto mb-2 h-1 w-10 rounded-full bg-outline-variant/80" />
          <SheetHeader className="p-0 pb-2 text-left">
            <SheetTitle className="font-display text-base font-semibold text-foreground">
              {messages.shell.moreSheetTitle}
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              {messages.shell.moreSheetDescription}
            </SheetDescription>
          </SheetHeader>

          {/* Secondary Navigation Links */}
          <div className="flex flex-col gap-1.5">
            {moreItems.map((item) => {
              const Icon = item.icon;
              const active = isNavItemActive(pathname, item.href);
              const showDueBadge =
                item.href === "/recurring" && dueRecurringCount > 0;
              const navCopy = messages.nav[item.key];

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMoreOpen(false)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm transition-colors",
                    active
                      ? "bg-primary-container/15 text-primary dark:bg-primary-container/30 font-semibold"
                      : "bg-surface-container-low text-foreground hover:bg-surface-container-high font-medium"
                  )}
                >
                  <Icon
                    className={cn(
                      "w-5 h-5 shrink-0",
                      active ? "text-primary" : "text-muted-foreground"
                    )}
                    strokeWidth={active ? 2 : 1.75}
                    aria-hidden="true"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="truncate">{navCopy.label}</p>
                    <p className="text-[11px] font-normal text-muted-foreground truncate">
                      {navCopy.description}
                    </p>
                  </div>
                  {showDueBadge && (
                    <span className="inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-warning-container text-on-warning-container font-mono text-[11px] font-semibold tabular-nums">
                      {dueRecurringCount}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Account Info & Quick Actions */}
          <div className="mt-2 pt-3 border-t border-outline-variant flex flex-col gap-2.5">
            <Link
              href="/settings"
              onClick={() => setMoreOpen(false)}
              aria-label={messages.shell.openSettingsAria}
              className="flex items-center gap-3 rounded-xl bg-surface-container-low hover:bg-surface-container-high border border-outline-variant/70 transition-colors p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Avatar size="default">
                {mode === "supabase" && user?.avatarUrl ? (
                  <AvatarImage src={user.avatarUrl} alt={displayName} />
                ) : null}
                <AvatarFallback
                  className={cn(
                    "text-xs font-semibold",
                    mode === "demo"
                      ? "bg-primary-container/20 text-primary"
                      : "bg-secondary-container text-on-secondary-container"
                  )}
                >
                  {mode === "demo" ? (
                    <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    userInitials
                  )}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-foreground truncate">
                  {displayName}
                </p>
                <p className="text-xs text-muted-foreground truncate">
                  {displaySubtitle}
                </p>
              </div>
            </Link>

            <div className="flex items-center gap-2">
              {mode === "demo" && (
                <button
                  type="button"
                  onClick={handleResetDemo}
                  disabled={isResetting}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low hover:bg-surface-container-high px-3.5 py-2.5 text-xs font-semibold text-foreground transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {isResetting ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
                  )}
                  <span>
                    {isResetting
                      ? messages.shell.resetting
                      : messages.shell.resetDemoShort}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  onSignOut();
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low hover:bg-surface-container-high px-3.5 py-2.5 text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span>
                  {mode === "demo"
                    ? messages.shell.exitDemo
                    : messages.shell.signOut}
                </span>
              </button>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
