"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { Loader2, RotateCcw, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import { WARM_EASE } from "@/components/motion/motion-primitives";
import { GoogleSignInButton } from "@/components/auth/auth-buttons";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";

export function DemoModeBanner() {
  const pathname = usePathname();
  const { mode, resetDemoData } = useFinance();
  const { messages } = useLanguage();
  const [isResetting, setIsResetting] = React.useState(false);

  if (mode !== "demo") return null;

  const handleResetDemo = async () => {
    setIsResetting(true);
    try {
      await resetDemoData();
      toast.success(messages.shell.resetDemoSuccess);
    } catch {
      toast.error(messages.shell.resetDemoError);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: WARM_EASE }}
      className="border-b border-outline-variant bg-warning-container/60 dark:bg-warning-container/35 text-on-warning-container"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 sm:py-2.5 flex items-center justify-between gap-2 sm:flex-wrap sm:gap-2.5">
        <div className="flex items-center gap-2 min-w-0 text-xs sm:text-sm">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-warning/15 text-warning dark:text-on-warning-container shrink-0">
            <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
          </span>
          <p className="font-medium leading-snug truncate sm:whitespace-normal">
            <span className="font-semibold sm:hidden">
              {messages.shell.demoBannerShort}
            </span>
            <span className="hidden sm:inline font-semibold">
              {messages.shell.demoBannerTitle}
            </span>
            <span className="hidden sm:inline">
              {messages.shell.demoBannerDesc}
            </span>
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetDemo}
            disabled={isResetting}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-warning/30 bg-background/80 dark:bg-surface-container-low/80 hover:bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors disabled:opacity-60 cursor-pointer"
          >
            {isResetting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RotateCcw className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>
              {isResetting
                ? messages.shell.resetting
                : messages.shell.resetDemoButton}
            </span>
          </button>

          <GoogleSignInButton
            nextPath={pathname || "/dashboard"}
            label={messages.shell.signInGoogleShort}
            variant="primary"
            className="sm:hidden px-3 py-1.5 text-xs gap-1.5"
          />

          <GoogleSignInButton
            nextPath={pathname || "/dashboard"}
            label={messages.shell.signInGoogle}
            variant="primary"
            className="hidden sm:inline-flex px-3.5 py-1.5 text-xs gap-1.5"
          />
        </div>
      </div>
    </motion.div>
  );
}
