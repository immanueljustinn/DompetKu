"use client";

import Link from "next/link";
import * as React from "react";
import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { tweenCountUp } from "@/components/landing/landing-motion";
import {
  AlertCircle,
  ArrowLeft,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  DemoModeButton,
  GoogleSignInButton,
} from "@/components/auth/auth-buttons";

interface LoginViewProps {
  nextPath?: string;
  errorCode?: string;
}

const ERROR_MESSAGES: Record<string, string> = {
  missing_code:
    "Kode autentikasi Google tidak ditemukan. Silakan coba masuk kembali.",
  auth_callback_failed:
    "Proses masuk dengan Google gagal atau dibatalkan. Silakan coba lagi atau gunakan Mode Demo.",
};

export function LoginView({
  nextPath = "/dashboard",
  errorCode,
}: LoginViewProps) {
  const errorMessage = errorCode
    ? ERROR_MESSAGES[errorCode] ?? "Terjadi kendala saat masuk. Silakan coba lagi."
    : null;

  const scopeRef = React.useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.fromTo(
          "[data-hero-item='editorial']",
          { opacity: 0, x: -24 },
          { opacity: 1, x: 0, duration: 0.8, stagger: 0.1 }
        )
          .fromTo(
            "[data-hero-item='auth']",
            { opacity: 0, y: 28, scale: 0.98 },
            { opacity: 1, y: 0, scale: 1, duration: 0.85 },
            0.1
          )
          .from(
            "[data-login-action]",
            { opacity: 0, y: 10, duration: 0.5, stagger: 0.07, ease: "power2.out" },
            0.35
          );

        gsap.utils
          .toArray<HTMLElement>("[data-login-countup]")
          .forEach((el) => tweenCountUp(el, { duration: 1.2, delay: 0.3 }));
      });
      return () => mm.revert();
    },
    { scope: scopeRef }
  );

  return (
    <div
      ref={scopeRef}
      className="gsap-hero-init min-h-screen flex flex-col justify-between bg-background text-foreground"
    >
      {/* Top Bar — selaras dengan Landing Page (tinggi & garis pemisah sama) */}
      <header className="sticky top-0 z-20 border-b border-outline-variant/80 bg-background/90 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          {/* Desktop Logo */}
          <div className="hidden lg:flex">
            <BrandLogo href="/" />
          </div>

          {/* Mobile Back Link */}
          <Link
            href="/"
            className="inline-flex lg:hidden items-center gap-1.5 text-muted-foreground hover:text-foreground min-h-10 px-2 -ml-2 text-sm font-semibold transition-colors rounded-lg"
          >
            <ArrowLeft className="w-4 h-4" strokeWidth={1.75} aria-hidden="true" />
            <span>Beranda</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/"
              className="hidden lg:inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground hover:text-foreground hover:bg-surface-container transition-colors"
            >
              <ArrowLeft
                className="w-4 h-4"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>Kembali ke Beranda</span>
            </Link>
            <ThemeToggle size="sm" />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-6xl w-full mx-auto flex-1 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center px-4 sm:px-6 lg:px-8 py-8 lg:py-10">
        {/* Left Editorial & Snapshot Column (Desktop Only, sesuai Stitch) */}
        <section
          aria-label="Ringkasan nilai DompetKu"
          className="hidden lg:flex lg:col-span-6 flex-col gap-6 pr-6"
        >
          <div data-hero-item="editorial" className="flex flex-col gap-2">
            <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight text-foreground text-balance">
              Keuangan Rapi, Tanpa Rumit.
            </h1>
            <p className="text-base text-muted-foreground max-w-prose text-pretty">
              Catat pemasukan, pengeluaran, dan anggaran bulanan dalam satu
              tempat.
            </p>
          </div>

          {/* Compact Snapshot Card */}
          <div
            data-hero-item="editorial"
            className="card-lift rounded-3xl bg-surface-container-low border border-outline-variant p-6 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <span className="text-xs font-medium text-muted-foreground">
                  Contoh Saldo Demo
                </span>
                <p
                  data-login-countup
                  data-countup="18750000"
                  className="font-mono text-xl font-semibold tabular-nums text-foreground mt-0.5"
                >
                  Rp 18.750.000
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-income-container text-on-income-container text-xs font-medium">
                <TrendingUp
                  className="w-3.5 h-3.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>+Rp 5,08jt</span>
              </span>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-outline-variant">
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Dompet
                </span>
                <span className="text-sm font-semibold text-foreground">
                  Tunai, Bank, E-Wallet
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Anggaran
                </span>
                <span className="text-sm font-semibold text-foreground">
                  Batas Bulanan
                </span>
              </div>
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-medium text-muted-foreground">
                  Jadwal
                </span>
                <span className="text-sm font-semibold text-foreground">
                  Pengingat Rutin
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Auth Card Column (Centered on Mobile, Right-aligned on Desktop) */}
        <section
          aria-label="Pilihan masuk akun"
          className="col-span-1 lg:col-span-6 flex justify-center lg:justify-end"
        >
          <div
            data-hero-item="auth"
            className="w-full max-w-md rounded-3xl bg-card dark:bg-surface-container-low border border-outline-variant p-6 lg:p-8 flex flex-col gap-6"
          >
            {/* Brand & Heading — centered on mobile, left-aligned on desktop */}
            <div className="flex flex-col items-center text-center lg:items-start lg:text-left gap-2">
              <span className="w-12 h-12 rounded-2xl bg-primary text-primary-foreground inline-flex lg:hidden items-center justify-center mb-1">
                <Wallet
                  className="w-6 h-6"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
              </span>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-foreground">
                Masuk ke DompetKu
              </h2>
              <p className="text-sm text-muted-foreground text-pretty">
                <span className="hidden lg:inline">
                  Sinkronkan dengan Google atau coba Mode Demo langsung.
                </span>
                <span className="lg:hidden">
                  Sinkronkan keuangan Anda dengan Google, atau langsung coba
                  Mode Demo tanpa akun.
                </span>
              </p>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="rounded-2xl bg-danger-container text-on-danger-container border border-danger/20 px-4 py-3 flex items-start gap-2.5 text-sm"
              >
                <AlertCircle
                  className="w-4 h-4 shrink-0 mt-0.5"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <p>{errorMessage}</p>
              </div>
            )}

            {/* Actions */}
            <div data-login-action className="flex flex-col gap-3">
              <GoogleSignInButton
                nextPath={nextPath}
                size="lg"
                variant="primary"
                className="w-full"
              />

              <div className="flex items-center gap-3 py-0.5">
                <span className="flex-1 h-px bg-outline-variant" />
                <span className="text-xs font-medium text-muted-foreground">
                  atau
                </span>
                <span className="flex-1 h-px bg-outline-variant" />
              </div>

              <DemoModeButton
                size="lg"
                variant="secondary"
                className="w-full"
              />
            </div>

            {/* Demo Mode Info Box */}
            <div
              data-login-action
              className="rounded-2xl bg-surface-container-low dark:bg-surface-container border border-outline-variant p-4 flex items-start gap-3"
            >
              <ShieldCheck
                className="w-4 h-4 text-secondary shrink-0 mt-0.5"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-semibold text-foreground lg:hidden">
                  Tanpa perlu daftar
                </span>
                <p className="text-xs font-medium text-muted-foreground text-pretty">
                  <span className="hidden lg:inline">
                    Mode Demo berjalan lokal di browser dan bisa direset kapan
                    saja.
                  </span>
                  <span className="lg:hidden">
                    Mode Demo berjalan lokal di browser dengan data contoh siap
                    pakai.
                  </span>
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-outline-variant/80 py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row items-center justify-between gap-2 text-center">
          <p className="text-xs font-medium text-muted-foreground">
            DompetKu &bull; Pelacak Keuangan Pribadi (IDR) &bull; Dibuat oleh tinzz
          </p>
          <p className="hidden lg:block text-xs font-medium text-muted-foreground">
            Tersinkronisasi aman dengan Supabase Auth
          </p>
        </div>
      </footer>
    </div>
  );
}
