import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Landmark,
  PieChart,
  ShieldCheck,
  Smartphone,
  TrendingUp,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { LandingMotion } from "@/components/landing/landing-motion";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  DemoModeButton,
  GoogleSignInButton,
} from "@/components/auth/auth-buttons";

const PREVIEW_WALLETS = [
  {
    name: "BCA",
    type: "Bank",
    balance: "Rp 15.860.000",
    icon: Landmark,
    tone: "bg-tertiary-container text-on-tertiary-container",
  },
  {
    name: "GoPay",
    type: "E-Wallet",
    balance: "Rp 1.640.000",
    icon: Smartphone,
    tone: "bg-secondary-container text-on-secondary-container",
  },
  {
    name: "Tunai",
    type: "Tunai",
    balance: "Rp 1.250.000",
    icon: Banknote,
    tone: "bg-warning-container text-on-warning-container",
  },
];

const PREVIEW_BUDGETS = [
  {
    label: "Makan & Minum",
    used: 64,
    amount: "Rp 1.600.000",
    limit: "Rp 2.500.000",
    barTone: "bg-income",
    badgeTone: "bg-income-container text-on-income-container",
  },
  {
    label: "Transportasi",
    used: 86,
    amount: "Rp 860.000",
    limit: "Rp 1.000.000",
    barTone: "bg-warning",
    badgeTone: "bg-warning-container text-on-warning-container",
  },
  {
    label: "Tagihan & Utilitas",
    used: 104,
    amount: "Rp 1.250.000",
    limit: "Rp 1.200.000",
    barTone: "bg-danger",
    badgeTone: "bg-danger-container text-on-danger-container",
  },
];

const CASHFLOW_BARS = [
  { month: "Jul", income: 72, expense: 48 },
  { month: "Agu", income: 78, expense: 56 },
  { month: "Sep", income: 68, expense: 52 },
  { month: "Okt", income: 85, expense: 60 },
  { month: "Nov", income: 80, expense: 58 },
  { month: "Des", income: 92, expense: 55 },
];

export default function LandingPage() {
  return (
    <LandingMotion>
    <noscript>
      <style>{`.gsap-hero-init [data-hero-item]{opacity:1 !important}`}</style>
    </noscript>
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Header */}
      <header
        data-site-header
        className="site-header sticky top-0 z-20 border-b border-outline-variant/80 bg-background/90 backdrop-blur-sm"
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <BrandLogo href="/" />
          <div className="flex items-center gap-2 sm:gap-3">
            <ThemeToggle size="sm" />
            <Link
              href="/login"
              className="inline-flex items-center justify-center rounded-full border border-outline-variant bg-surface-container-low hover:bg-surface-container-high px-4 py-2 text-sm font-semibold text-foreground transition-colors"
            >
              Masuk
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section
          data-hero-section
          className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-12 sm:pt-12 sm:pb-16 lg:pt-20 lg:pb-24"
        >
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-6 flex flex-col items-start gap-6">
              <div data-hero-item="copy" className="flex flex-col gap-3">
                <h1 className="font-display text-4xl sm:text-5xl font-bold leading-[1.1] tracking-tight text-foreground text-balance">
                  Keuangan Rapi, Tanpa Rumit.
                </h1>
                <p className="text-base sm:text-lg text-muted-foreground max-w-prose leading-relaxed text-pretty">
                  Catat pemasukan, pengeluaran, multi-dompet, anggaran bulanan,
                  dan jadwal rutin dalam satu tempat yang tenang dan nyaman
                  dibuka setiap hari.
                </p>
              </div>

              <div
                data-hero-item="copy"
                className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto"
              >
                <DemoModeButton
                  label="Coba Mode Demo"
                  variant="primary"
                  size="lg"
                />
                <GoogleSignInButton
                  label="Masuk dengan Google"
                  variant="outline"
                  size="lg"
                />
              </div>

              <div
                data-hero-item="copy"
                className="flex items-center gap-2 text-xs font-medium text-muted-foreground"
              >
                <ShieldCheck
                  className="w-4 h-4 text-secondary shrink-0"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span>
                  Mode Demo berjalan lokal di browser tanpa perlu daftar akun.
                </span>
              </div>
            </div>

            {/* Hero Mini Dashboard Preview (Warm Ledger style) */}
            <div data-hero-item="preview" className="lg:col-span-6">
              <div
                data-hero-parallax
                className="rounded-3xl border border-outline-variant bg-surface-container-low p-5 sm:p-6 flex flex-col gap-4 will-change-transform"
              >
                {/* Saldo Hero Card */}
                <div
                  data-hero-sub
                  className="rounded-2xl bg-primary-container text-on-primary-container p-5 flex flex-col gap-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium opacity-90">
                      Total Saldo (3 Dompet Aktif)
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-background text-foreground px-2.5 py-0.5 text-xs font-medium font-mono tabular-nums">
                      <TrendingUp
                        className="w-3 h-3 text-income"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      +Rp 5,08jt
                    </span>
                  </div>
                  <p
                    data-hero-countup
                    data-countup="18750000"
                    className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-white"
                  >
                    Rp 18.750.000
                  </p>
                </div>

                {/* Strip 3 Dompet */}
                <div data-hero-sub className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {PREVIEW_WALLETS.map((wallet, idx) => {
                    const Icon = wallet.icon;
                    return (
                      <div
                        key={wallet.name}
                        className={`rounded-xl border border-outline-variant bg-card dark:bg-surface-container p-3 flex flex-col gap-1.5 ${
                          idx === 2 ? "col-span-2 sm:col-span-1" : ""
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className={`inline-flex size-6 shrink-0 items-center justify-center rounded-lg ${wallet.tone}`}
                          >
                            <Icon
                              className="w-3.5 h-3.5"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                          </span>
                          <span className="truncate text-xs font-semibold text-foreground">
                            {wallet.name}
                          </span>
                        </div>
                        <p className="font-mono text-xs font-semibold tabular-nums text-foreground">
                          {wallet.balance}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Pemasukan & Pengeluaran */}
                <div data-hero-sub className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-outline-variant bg-card dark:bg-surface-container p-3.5 sm:p-4 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1 text-xs font-medium text-muted-foreground">
                      <span>Pemasukan</span>
                      <ArrowDownLeft
                        className="w-4 h-4 text-income"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="font-mono text-xs sm:text-base font-semibold tabular-nums text-income truncate">
                      +Rp 12.500.000
                    </p>
                  </div>

                  <div className="rounded-2xl border border-outline-variant bg-card dark:bg-surface-container p-3.5 sm:p-4 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1 text-xs font-medium text-muted-foreground">
                      <span>Pengeluaran</span>
                      <ArrowUpRight
                        className="w-4 h-4 text-danger"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="font-mono text-xs sm:text-base font-semibold tabular-nums text-danger truncate">
                      -Rp 7.420.000
                    </p>
                  </div>
                </div>

                {/* Preview Progres Anggaran */}
                <div
                  data-hero-sub
                  className="rounded-2xl border border-outline-variant bg-card dark:bg-surface-container p-4 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-foreground">
                      Progres Anggaran Bulan Ini
                    </span>
                    <span className="text-xs font-medium text-muted-foreground">
                      Des 2026
                    </span>
                  </div>

                  <div className="flex flex-col gap-3">
                    {PREVIEW_BUDGETS.map((item) => (
                      <div key={item.label} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="truncate font-medium text-foreground">
                              {item.label}
                            </span>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums leading-none ${item.badgeTone}`}
                            >
                              {item.used}%
                            </span>
                          </div>
                          <span className="shrink-0 font-mono tabular-nums text-muted-foreground">
                            {item.amount}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-surface-container-high overflow-hidden">
                          <div
                            data-hero-bar
                            className={`h-full rounded-full ${item.barTone}`}
                            style={{ width: `${Math.min(item.used, 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features Bento Grid */}
        <section
          aria-labelledby="fitur-utama"
          data-feature-section
          className="border-t border-outline-variant/80 bg-surface-container-low/60 py-10 sm:py-16 lg:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
            <div data-feature-heading className="flex flex-col gap-2 max-w-2xl">
              <h2
                id="fitur-utama"
                className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground"
              >
                Dirancang untuk pencatatan harian yang jujur dan jelas
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Semua fitur inti tersedia baik di Mode Demo maupun saat akun
                Google Anda tersinkronisasi ke Supabase.
              </p>
            </div>

            {/* Bento Grid Asimetris: 7/5 & 5/7 di Desktop, list horizontal ringkas di Mobile */}
            <div data-feature-grid className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* 1. Multi-Dompet & Transfer (7) */}
              <article data-feature-card className="card-lift lg:col-span-7 rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="flex items-start gap-4 sm:flex-col sm:gap-3">
                  <span className="size-10 shrink-0 rounded-xl bg-tertiary-container text-on-tertiary-container inline-flex items-center justify-center">
                    <CreditCard
                      className="w-5 h-5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <h3 className="font-display text-lg font-semibold text-foreground">
                      Multi-Dompet &amp; Transfer
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed text-pretty max-w-prose">
                      Kelola saldo Tunai, Bank, dan E-Wallet dalam satu layar.
                      Transfer antar dompet tidak pernah terhitung ganda sebagai
                      pengeluaran.
                    </p>
                  </div>
                </div>

                {/* Micro-visual: Chip transfer */}
                <div className="rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-foreground">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-card dark:bg-surface-container-highest border border-outline-variant px-2.5 py-1">
                      <Landmark className="w-3.5 h-3.5 text-tertiary" strokeWidth={1.75} aria-hidden="true" />
                      BCA
                    </span>
                    <ArrowRight data-transfer-arrow className="w-4 h-4 text-muted-foreground shrink-0" strokeWidth={1.75} aria-hidden="true" />
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-card dark:bg-surface-container-highest border border-outline-variant px-2.5 py-1">
                      <Smartphone className="w-3.5 h-3.5 text-secondary" strokeWidth={1.75} aria-hidden="true" />
                      GoPay
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-tertiary-container text-on-tertiary-container px-2.5 py-0.5 text-[11px] font-semibold">
                      <ArrowLeftRight className="w-3 h-3" strokeWidth={1.75} aria-hidden="true" />
                      Transfer
                    </span>
                    <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                      Rp 500.000
                    </span>
                  </div>
                </div>
              </article>

              {/* 2. Anggaran Bulanan (5) */}
              <article data-feature-card className="card-lift lg:col-span-5 rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="flex items-start gap-4 sm:flex-col sm:gap-3">
                  <span className="size-10 shrink-0 rounded-xl bg-warning-container text-on-warning-container inline-flex items-center justify-center">
                    <PieChart
                      className="w-5 h-5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <h3 className="font-display text-lg font-semibold text-foreground">
                      Anggaran Bulanan
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed text-pretty">
                      Tetapkan batas pengeluaran per kategori dengan indikator
                      status warna yang tenang dan jelas.
                    </p>
                  </div>
                </div>

                {/* Micro-visual: Pill legenda status anggaran */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-income-container text-on-income-container px-3 py-1 text-xs font-semibold">
                    <span className="size-1.5 rounded-full bg-income" aria-hidden="true" />
                    Aman &lt;80%
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-warning-container text-on-warning-container px-3 py-1 text-xs font-semibold">
                    <span className="size-1.5 rounded-full bg-warning" aria-hidden="true" />
                    80–99%
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-container text-on-danger-container px-3 py-1 text-xs font-semibold">
                    <span className="size-1.5 rounded-full bg-danger" aria-hidden="true" />
                    &ge;100%
                  </span>
                </div>
              </article>

              {/* 3. Pengingat Jadwal Rutin (5) */}
              <article data-feature-card className="card-lift lg:col-span-5 rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="flex items-start gap-4 sm:flex-col sm:gap-3">
                  <span className="size-10 shrink-0 rounded-xl bg-primary-container text-on-primary-container inline-flex items-center justify-center">
                    <CalendarClock
                      className="w-5 h-5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <h3 className="font-display text-lg font-semibold text-foreground">
                      Pengingat Jadwal Rutin
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed text-pretty">
                      Catat gaji, sewa, atau langganan sekali saja. Saat jatuh
                      tempo, konfirmasi dengan satu klik atau lewati siklus.
                    </p>
                  </div>
                </div>

                {/* Micro-visual: Mini pengingat jatuh tempo */}
                <div className="rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container px-3.5 py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-foreground">
                      Internet &amp; WiFi
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-muted-foreground">
                      Jatuh tempo &bull; Rp 350.000
                    </p>
                  </div>
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary text-primary-foreground px-2.5 py-1 text-[11px] font-semibold">
                    <CheckCircle2 className="w-3 h-3" strokeWidth={2} aria-hidden="true" />
                    Konfirmasi
                  </span>
                </div>
              </article>

              {/* 4. Grafik Arus Kas (7) */}
              <article data-feature-card className="card-lift lg:col-span-7 rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-5 sm:p-6 flex flex-col justify-between gap-5">
                <div className="flex items-start gap-4 sm:flex-col sm:gap-3">
                  <span className="size-10 shrink-0 rounded-xl bg-secondary-container text-on-secondary-container inline-flex items-center justify-center">
                    <BarChart3
                      className="w-5 h-5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="flex flex-col gap-1.5 min-w-0">
                    <h3 className="font-display text-lg font-semibold text-foreground">
                      Grafik Arus Kas
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed text-pretty max-w-prose">
                      Pantau tren pemasukan dan pengeluaran 6 bulan terakhir
                      serta proporsi kategori terbesar dalam format Rupiah yang
                      sejajar presisi.
                    </p>
                  </div>
                </div>

                {/* Micro-visual: Mini bar chart 6 bulan */}
                <div className="rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container px-4 pt-3 pb-2.5 flex flex-col gap-2">
                  <div className="flex items-center justify-between text-[11px] font-medium text-muted-foreground">
                    <span>Tren 6 Bulan Terakhir</span>
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <span className="size-2 rounded-sm bg-income" aria-hidden="true" />
                        Masuk
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="size-2 rounded-sm bg-primary-container" aria-hidden="true" />
                        Keluar
                      </span>
                    </div>
                  </div>
                  <div
                    data-cashflow-chart
                    className="grid grid-cols-6 gap-2 sm:gap-3 items-end h-16"
                    aria-hidden="true"
                  >
                    {CASHFLOW_BARS.map((bar) => (
                      <div key={bar.month} className="flex flex-col items-center gap-1 h-full justify-end">
                        <div className="flex items-end gap-1 h-11 w-full justify-center">
                          <div
                            data-cashflow-bar
                            className="w-2.5 sm:w-3 rounded-t bg-income"
                            style={{ height: `${bar.income}%` }}
                          />
                          <div
                            data-cashflow-bar
                            className="w-2.5 sm:w-3 rounded-t bg-primary-container"
                            style={{ height: `${bar.expense}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-muted-foreground">
                          {bar.month}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* Bottom CTA Strip */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 lg:py-20">
          <div
            data-cta-strip
            className="rounded-3xl border border-outline-variant bg-surface-container-low p-6 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6"
          >
            <div className="flex flex-col gap-1.5 max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                Siap merapikan arus kas Anda?
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground text-pretty">
                3 dompet, riwayat 6 bulan, siap uji tanpa login — atau masuk
                dengan Google untuk menyimpan catatan pribadi secara aman.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
              <DemoModeButton
                label="Coba Mode Demo"
                variant="primary"
                size="lg"
              />
              <GoogleSignInButton
                label="Masuk dengan Google"
                variant="outline"
                size="lg"
              />
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-outline-variant/80 py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
          <p>DompetKu &bull; Dibuat oleh tinzz</p>
          <p>Dibangun dengan Next.js, Tailwind CSS, dan Supabase</p>
        </div>
      </footer>
    </div>
    </LandingMotion>
  );
}
