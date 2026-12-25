"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { toast } from "sonner";
import {
  SNAPPY_SPRING,
  TACTILE_HOVER,
  TACTILE_TAP,
} from "@/components/motion/motion-primitives";
import { useFinance } from "@/components/providers/finance-provider";
import { createClient, isSupabaseConfigured } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg
      className={cn("w-4 h-4 shrink-0", className)}
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81Z"
      />
    </svg>
  );
}

interface GoogleSignInButtonProps {
  nextPath?: string;
  label?: string;
  variant?: "primary" | "outline";
  size?: "md" | "lg";
  className?: string;
}

export function GoogleSignInButton({
  nextPath = "/dashboard",
  label = "Masuk dengan Google",
  variant = "primary",
  size = "md",
  className,
}: GoogleSignInButtonProps) {
  const [isLoading, setIsLoading] = React.useState(false);

  const handleGoogleSignIn = async () => {
    if (!isSupabaseConfigured()) {
      toast.error("Konfigurasi Supabase belum lengkap.", {
        description:
          "Pastikan NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY sudah diisi di .env.local, atau gunakan Mode Demo.",
      });
      return;
    }

    setIsLoading(true);
    try {
      const supabase = createClient();
      const safeNext =
        nextPath.startsWith("/") && !nextPath.startsWith("//")
          ? nextPath
          : "/dashboard";
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        safeNext
      )}`;

      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
        },
      });

      if (error) {
        throw error;
      }
    } catch (err) {
      setIsLoading(false);
      toast.error("Gagal memulai login Google.", {
        description:
          err instanceof Error
            ? err.message
            : "Periksa konfigurasi Google OAuth di Supabase Dashboard.",
      });
    }
  };

  return (
    <motion.button
      type="button"
      onClick={handleGoogleSignIn}
      disabled={isLoading}
      whileHover={isLoading ? undefined : TACTILE_HOVER}
      whileTap={isLoading ? undefined : TACTILE_TAP}
      transition={SNAPPY_SPRING}
      className={cn(
        "inline-flex items-center justify-center gap-2.5 rounded-full font-semibold transition-colors duration-150 disabled:opacity-60 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer",
        size === "lg" ? "px-6 py-3 text-sm" : "px-5 py-2.5 text-sm",
        variant === "primary"
          ? "bg-primary text-primary-foreground hover:opacity-90"
          : "border border-outline-variant bg-surface-container-low text-foreground hover:bg-surface-container-high",
        className
      )}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        <GoogleIcon />
      )}
      <span>{isLoading ? "Menghubungkan..." : label}</span>
    </motion.button>
  );
}

interface DemoModeButtonProps {
  label?: string;
  variant?: "primary" | "secondary";
  size?: "md" | "lg";
  className?: string;
}

export function DemoModeButton({
  label = "Coba Mode Demo",
  variant = "secondary",
  size = "md",
  className,
}: DemoModeButtonProps) {
  const router = useRouter();
  const { enterDemoMode } = useFinance();
  const [isLoading, setIsLoading] = React.useState(false);

  const handleEnterDemo = async () => {
    setIsLoading(true);
    try {
      await enterDemoMode();
      toast.success("Mode Demo aktif", {
        description: "Data contoh disimpan lokal di browser dan bisa direset kapan saja.",
      });
      router.push("/dashboard");
    } catch {
      toast.error("Gagal mengaktifkan Mode Demo. Silakan coba lagi.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.button
      type="button"
      onClick={handleEnterDemo}
      disabled={isLoading}
      whileHover={isLoading ? undefined : TACTILE_HOVER}
      whileTap={isLoading ? undefined : TACTILE_TAP}
      transition={SNAPPY_SPRING}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-colors duration-150 disabled:opacity-60 disabled:pointer-events-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 cursor-pointer",
        size === "lg" ? "px-6 py-3 text-sm" : "px-5 py-2.5 text-sm",
        variant === "primary"
          ? "bg-primary text-primary-foreground hover:opacity-90"
          : "border border-outline-variant bg-surface-container-low text-foreground hover:bg-surface-container-high",
        className
      )}
    >
      {isLoading ? (
        <Loader2 className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
      ) : (
        <Sparkles
          className={cn(
            "w-4 h-4 shrink-0",
            variant === "primary" ? "text-primary-foreground" : "text-primary"
          )}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      )}
      <span>{isLoading ? "Memuat Data Demo..." : label}</span>
    </motion.button>
  );
}
