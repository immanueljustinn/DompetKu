"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Sparkles,
} from "lucide-react";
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
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { interpolate } from "@/lib/i18n";
import { useTransactionModal } from "@/components/layout/transaction-modal-context";
import { APP_NAV_ITEMS, isNavItemActive } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

interface DesktopSidebarProps {
  dueRecurringCount: number;
  userInitials: string;
  onSignOut: () => void;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
}

function RailTooltip({
  enabled,
  content,
  children,
}: {
  enabled: boolean;
  content: React.ReactNode;
  children: React.ReactElement;
}) {
  if (!enabled) return children;
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="right" sideOffset={10}>
        {content}
      </TooltipContent>
    </Tooltip>
  );
}

export function DesktopSidebar({
  dueRecurringCount,
  userInitials,
  onSignOut,
  isCollapsed,
  onToggleCollapse,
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

  const signOutLabel =
    mode === "demo" ? messages.shell.exitDemo : messages.shell.signOut;

  const toggleAriaLabel = isCollapsed
    ? messages.shell.expandSidebarAria
    : messages.shell.collapseSidebarAria;

  const toggleTooltipText = isCollapsed
    ? messages.shell.expandSidebarTitle
    : messages.shell.collapseSidebarTitle;

  return (
    <TooltipProvider delay={120}>
      <aside
        data-collapsed={isCollapsed ? "true" : "false"}
        className="hidden lg:flex lg:flex-col lg:w-(--sidebar-width) lg:shrink-0 lg:fixed lg:inset-y-0 lg:left-0 z-30 border-r border-sidebar-border bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-(--ease-warm-out)"
      >
        {/* Header: Logo & Collapse Toggle */}
        <div
          className={cn(
            "border-b border-sidebar-border/70 flex items-center",
            isCollapsed
              ? "flex-col justify-center gap-2 py-3 px-2"
              : "h-16 px-4 justify-between gap-2"
          )}
        >
          <RailTooltip enabled={isCollapsed} content={messages.common.appName}>
            <span className="inline-flex">
              <BrandLogo
                href="/dashboard"
                size="md"
                collapsed={isCollapsed}
              />
            </span>
          </RailTooltip>

          <Tooltip>
            <TooltipTrigger
              render={
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  aria-label={toggleAriaLabel}
                  aria-expanded={!isCollapsed}
                  className="inline-flex items-center justify-center size-8 rounded-lg text-muted-foreground hover:bg-surface-container-high hover:text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer shrink-0"
                >
                  {isCollapsed ? (
                    <PanelLeftOpen
                      className="size-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  ) : (
                    <PanelLeftClose
                      className="size-4"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  )}
                </button>
              }
            />
            <TooltipContent side="right" sideOffset={10}>
              {toggleTooltipText}
            </TooltipContent>
          </Tooltip>
        </div>

        {/* Primary CTA */}
        <div
          className={cn(
            isCollapsed
              ? "px-2 pt-3 pb-2 flex justify-center"
              : "px-3.5 pt-5 pb-3"
          )}
        >
          <RailTooltip
            enabled={isCollapsed}
            content={messages.shell.recordTransaction}
          >
            <motion.button
              type="button"
              onClick={() => openTransactionModal()}
              aria-label={
                isCollapsed ? messages.shell.recordTransaction : undefined
              }
              whileHover={TACTILE_HOVER}
              whileTap={TACTILE_TAP}
              transition={SNAPPY_SPRING}
              className={cn(
                "group inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground text-sm font-semibold shadow-xs transition-opacity duration-150 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer",
                isCollapsed ? "size-10 p-0" : "w-full gap-2 px-3.5 py-2.5"
              )}
            >
              <Plus
                className="w-4 h-4 shrink-0 transition-transform duration-200 ease-(--ease-warm-out) group-hover:rotate-90"
                strokeWidth={2.25}
                aria-hidden="true"
              />
              {!isCollapsed && (
                <span className="truncate">
                  {messages.shell.recordTransaction}
                </span>
              )}
            </motion.button>
          </RailTooltip>
        </div>

        {/* Main Navigation */}
        <nav
          aria-label={messages.shell.mainNavAria}
          data-lenis-prevent
          className={cn(
            "flex-1 overflow-y-auto py-2 flex flex-col gap-1",
            isCollapsed ? "px-2 items-center" : "px-3"
          )}
        >
          {APP_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isNavItemActive(pathname, item.href);
            const showDueBadge =
              item.href === "/recurring" && dueRecurringCount > 0;
            const navCopy = messages.nav[item.key];

            return (
              <RailTooltip
                key={item.href}
                enabled={isCollapsed}
                content={
                  showDueBadge ? (
                    <span className="inline-flex items-center gap-2">
                      <span>{navCopy.label}</span>
                      <span className="inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-warning-container text-on-warning-container font-mono text-[10px] font-semibold tabular-nums">
                        {dueRecurringCount}
                      </span>
                    </span>
                  ) : (
                    navCopy.label
                  )
                }
              >
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  aria-label={isCollapsed ? navCopy.label : undefined}
                  className={cn(
                    "relative group flex items-center rounded-xl text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isCollapsed
                      ? "size-10 justify-center p-0"
                      : "gap-3 px-3 py-2.5",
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
                  {!isCollapsed && (
                    <span className="relative z-10 flex-1 truncate">
                      {navCopy.label}
                    </span>
                  )}
                  {showDueBadge &&
                    (isCollapsed ? (
                      <span
                        aria-label={interpolate(
                          messages.shell.dueSchedulesAria,
                          {
                            count: dueRecurringCount,
                          }
                        )}
                        className="absolute -top-0.5 -right-0.5 z-20 inline-flex items-center justify-center min-w-4 h-4 px-1 rounded-full bg-warning-container text-on-warning-container font-mono text-[10px] font-semibold tabular-nums leading-none ring-2 ring-sidebar"
                      >
                        {dueRecurringCount}
                      </span>
                    ) : (
                      <span
                        aria-label={interpolate(
                          messages.shell.dueSchedulesAria,
                          {
                            count: dueRecurringCount,
                          }
                        )}
                        className="relative z-10 inline-flex items-center justify-center min-w-5 h-5 px-1.5 rounded-full bg-warning-container text-on-warning-container font-mono text-[11px] font-semibold tabular-nums"
                      >
                        {dueRecurringCount}
                      </span>
                    ))}
                </Link>
              </RailTooltip>
            );
          })}
        </nav>

        {/* Footer: Profile, Theme Toggle & Sign Out */}
        {isCollapsed ? (
          <div className="p-2.5 border-t border-sidebar-border/80 flex flex-col items-center gap-2">
            <RailTooltip
              enabled
              content={
                <div className="flex flex-col">
                  <span className="font-semibold text-foreground">
                    {displayName}
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    {displaySubtitle}
                  </span>
                </div>
              }
            >
              <Link
                href="/settings"
                aria-label={messages.shell.openSettingsAria}
                className="inline-flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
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
                      <Sparkles
                        className="w-3.5 h-3.5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    ) : (
                      userInitials
                    )}
                  </AvatarFallback>
                </Avatar>
              </Link>
            </RailTooltip>

            <BalanceVisibilityToggle size="sm" className="shrink-0" />
            <ThemeToggle size="sm" className="shrink-0" />

            <RailTooltip enabled content={signOutLabel}>
              <button
                type="button"
                onClick={onSignOut}
                aria-label={signOutLabel}
                className="inline-flex items-center justify-center size-9 rounded-full border border-outline-variant bg-surface-container-low hover:bg-surface-container-high text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer"
              >
                <LogOut
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </button>
            </RailTooltip>
          </div>
        ) : (
          <div className="p-3 border-t border-sidebar-border/80 flex flex-col gap-2.5">
            <Link
              href="/settings"
              aria-label={messages.shell.openSettingsAria}
              className="flex items-center gap-2.5 rounded-xl bg-surface-container/80 dark:bg-surface-container-high/70 border border-outline-variant/70 hover:bg-surface-container-high dark:hover:bg-surface-container-highest transition-colors p-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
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
                    <Sparkles
                      className="w-3.5 h-3.5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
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
            </Link>

            <div className="flex items-center justify-between gap-2 px-0.5">
              <BalanceVisibilityToggle size="sm" className="shrink-0" />
              <ThemeToggle size="sm" className="shrink-0" />
              <button
                type="button"
                onClick={onSignOut}
                className="flex-1 min-w-0 inline-flex items-center justify-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low hover:bg-surface-container-high px-2.5 py-2 text-xs font-semibold text-foreground transition-colors cursor-pointer"
              >
                <LogOut
                  className="w-3.5 h-3.5 shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="truncate">{signOutLabel}</span>
              </button>
            </div>
          </div>
        )}
      </aside>
    </TooltipProvider>
  );
}
