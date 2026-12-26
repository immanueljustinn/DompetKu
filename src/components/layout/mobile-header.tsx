"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sparkles } from "lucide-react";
import { BalanceVisibilityToggle } from "@/components/shared/balance-visibility-toggle";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { getPageTitleByPath } from "@/components/layout/nav-items";
import { cn } from "@/lib/utils";

interface MobileHeaderProps {
  userInitials: string;
}

export function MobileHeader({ userInitials }: MobileHeaderProps) {
  const pathname = usePathname();
  const { mode, user } = useFinance();
  const { messages } = useLanguage();
  const pageTitle = getPageTitleByPath(pathname, messages);

  return (
    <header className="lg:hidden sticky top-0 z-30 h-14 border-b border-outline-variant bg-surface-container-low/95 backdrop-blur-sm">
      <div className="h-full px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo href="/dashboard" size="sm" />
          <span
            className="h-4 w-px bg-outline-variant shrink-0"
            aria-hidden="true"
          />
          <span className="font-display text-sm font-semibold text-foreground truncate">
            {pageTitle}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <BalanceVisibilityToggle size="sm" />
          <ThemeToggle size="sm" />
          <Link
            href="/settings"
            aria-label={messages.shell.openSettingsAria}
            className="rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Avatar size="default">
              {mode === "supabase" && user?.avatarUrl ? (
                <AvatarImage
                  src={user.avatarUrl}
                  alt={user.fullName ?? messages.shell.userProfileAlt}
                />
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
          </Link>
        </div>
      </div>
    </header>
  );
}
