"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Plus, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import {
  SNAPPY_SPRING,
  TACTILE_HOVER,
  TACTILE_TAP,
} from "@/components/motion/motion-primitives";
import { BalanceVisibilityToggle } from "@/components/shared/balance-visibility-toggle";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { interpolate } from "@/lib/i18n";
import { useTransactionModal } from "@/components/layout/transaction-modal-context";
import { APP_NAV_ITEMS, isNavItemActive } from "@/components/layout/nav-items";
import {
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
  SIDEBAR_STEP_PX,
} from "@/components/layout/use-sidebar-width";
import { cn } from "@/lib/utils";

interface DesktopSidebarProps {
  dueRecurringCount: number;
  userInitials: string;
  onSignOut: () => void;
  width: number;
  isResizing: boolean;
  onStartResize: (event: React.PointerEvent<HTMLDivElement>) => void;
  onSetWidth: (nextWidth: number) => void;
  onResetWidth: () => void;
}

export function DesktopSidebar({
  dueRecurringCount,
  userInitials,
  onSignOut,
  width,
  isResizing,
  onStartResize,
  onSetWidth,
  onResetWidth,
}: DesktopSidebarProps) {
  const pathname = usePathname();
  const { mode, user } = useFinance();
  const { messages } = useLanguage();
  const { openTransactionModal } = useTransactionModal();

  const displayName =
    mode === "demo"
      ? messages.shell.demoUser
      : user?.fullName ?? user?.email?.split("@")[0] ?? messages.shell.defaultUser;

  const displaySubtitle =
    mode === "demo"
      ? messages.shell.localDemoMode
      : user?.email ?? messages.shell.googleAccount;

  const handleResizeKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      onSetWidth(width - SIDEBAR_STEP_PX);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      onSetWidth(width + SIDEBAR_STEP_PX);
    } else if (event.key === "Home") {
      event.preventDefault();
      onSetWidth(SIDEBAR_MIN_WIDTH);
    } else if (event.key === "End") {
      event.preventDefault();
      onSetWidth(SIDEBAR_MAX_WIDTH);
    } else if (event.key === "Enter") {
      event.preventDefault();
      onResetWidth();
    }
  };

  return (
    <aside
      className={cn(
        "hidden lg:flex lg:flex-col lg:w-(--sidebar-width) lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-sidebar-border bg-sidebar text-sidebar-foreground",
        !isResizing && "transition-[width] duration-150 ease-out"
      )}
    >
      {/* Logo */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-sidebar-border/70">
        <BrandLogo href="/dashboard" size="md" />
      </div>

      {/* Primary CTA */}
      <div className="px-3.5 pt-5 pb-3">
        <motion.button
          type="button"
          onClick={() => openTransactionModal()}
          whileHover={TACTILE_HOVER}
          whileTap={TACTILE_TAP}
          transition={SNAPPY_SPRING}
          className="group w-full inline-flex items-center justify-center gap-2 rounded-full bg-primary text-primary-foreground px-3.5 py-2.5 text-sm font-semibold shadow-xs transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer"
        >
          <Plus
            className="w-4 h-4 shrink-0 transition-transform duration-200 ease-(--ease-warm-out) group-hover:rotate-90"
            strokeWidth={2.25}
            aria-hidden="true"
          />
          <span className="truncate">{messages.shell.recordTransaction}</span>
        </motion.button>
      </div>

      {/* Main Navigation */}
      <nav
        aria-label={messages.shell.mainNavAria}
        data-lenis-prevent
        className="flex-1 overflow-y-auto px-3 py-2 flex flex-col gap-1"
      >
        {APP_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isNavItemActive(pathname, item.href);
          const showDueBadge =
            item.href === "/recurring" && dueRecurringCount > 0;
          const navCopy = messages.nav[item.key];

          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:bg-surface-container-high hover:text-foreground font-medium"
              )}
            >
              {active && (
                <motion.span
                  layoutId="desktop-sidebar-active-pill"
                  aria-hidden="true"
                  transition={SNAPPY_SPRING}
                  className="absolute inset-0 rounded-xl bg-primary-container/15 dark:bg-primary-container/30"
                />
              )}
              <Icon
                className={cn(
                  "relative z-10 w-4.5 h-4.5 shrink-0 transition-colors",
                  active
                    ? "text-primary"
                    : "text-muted-foreground group-hover:text-foreground"
                )}
                strokeWidth={active ? 2 : 1.75}
                aria-hidden="true"
              />
              <span className="relative z-10 flex-1 truncate">{navCopy.label}</span>
              {showDueBadge && (
                <span
                  aria-label={interpolate(messages.shell.dueSchedulesAria, {
                    count: dueRecurringCount,
                  })}
                  className="relative z-10 inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-warning-container text-on-warning-container font-mono text-[11px] font-semibold tabular-nums"
                >
                  {dueRecurringCount}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer: Profile, Theme Toggle & Sign Out */}
      <div className="p-3 border-t border-sidebar-border/80 flex flex-col gap-2.5">
        <div className="flex items-center gap-2.5 rounded-xl bg-surface-container/80 dark:bg-surface-container-high/70 border border-outline-variant/70 p-2.5">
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
            <p className="text-xs font-semibold text-foreground truncate">
              {displayName}
            </p>
            <p className="text-[11px] text-muted-foreground truncate">
              {displaySubtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-0.5">
          <BalanceVisibilityToggle size="sm" className="shrink-0" />
          <ThemeToggle size="sm" className="shrink-0" />
          <button
            type="button"
            onClick={onSignOut}
            className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low hover:bg-surface-container-high px-2.5 py-2 text-xs font-semibold text-foreground transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            <span className="truncate">
              {mode === "demo"
                ? messages.shell.exitDemo
                : messages.shell.signOut}
            </span>
          </button>
        </div>
      </div>

      {/* Drag Resize Handle (Tepi Kanan Sidebar) */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label={messages.shell.resizeSidebarAria}
        aria-valuemin={SIDEBAR_MIN_WIDTH}
        aria-valuemax={SIDEBAR_MAX_WIDTH}
        aria-valuenow={width}
        tabIndex={0}
        title={messages.shell.resizeSidebarTitle}
        onPointerDown={onStartResize}
        onDoubleClick={onResetWidth}
        onKeyDown={handleResizeKeyDown}
        className={cn(
          "group absolute inset-y-0 right-0 -mr-1.5 w-3 z-40 cursor-col-resize select-none touch-none flex items-center justify-center focus-visible:outline-none",
          "after:content-[''] after:absolute after:inset-y-0 after:left-1/2 after:-translate-x-1/2 after:w-0.5 after:transition-colors after:duration-150",
          isResizing
            ? "after:bg-primary"
            : "after:bg-transparent hover:after:bg-primary/50 focus-visible:after:bg-primary"
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "h-8 w-1 rounded-full transition-opacity duration-150",
            isResizing
              ? "bg-primary opacity-100"
              : "bg-outline/60 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
          )}
        />
      </div>
    </aside>
  );
}
