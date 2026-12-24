import Link from "next/link";
import {
  ArrowDownLeft,
  ArrowUpRight,
  BarChart3,
  CalendarClock,
  CreditCard,
  PieChart,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { BrandLogo } from "@/components/shared/brand-logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import {
  DemoModeButton,
  GoogleSignInButton,
} from "@/components/auth/auth-buttons";

const FEATURES = [
  {
    icon: CreditCard,
    title: "Multi-Dompet & Transfer",
    description:
      "Kelola saldo Tunai, Bank, dan E-Wallet dalam satu layar. Transfer antar dompet tidak pernah terhitung ganda sebagai pengeluaran.",
  },
  {
    icon: PieChart,
    title: "Anggaran Bulanan",
    description:
      "Tetapkan batas pengeluaran per kategori dengan indikator status warna yang tenang: aman, waspada, dan melebihi batas.",
  },
  {
    icon: CalendarClock,
    title: "Pengingat Jadwal Rutin",
    description:
      "Catat gaji, sewa, atau langganan bulanan sekali saja. Saat jatuh tempo, konfirmasi dengan satu klik atau lewati siklus.",
  },
  {
    icon: BarChart3,
    title: "Grafik Arus Kas",
    description:
      "Pantau tren pemasukan dan pengeluaran 6 bulan terakhir serta proporsi kategori terbesar dalam format Rupiah yang sejajar presisi.",
  },
];

const PREVIEW_BUDGETS = [
  { label: "Makan & Minum", used: 64, amount: "Rp 1.600.000", limit: "Rp 2.500.000", tone: "bg-income" },
  { label: "Transportasi", used: 86, amount: "Rp 860.000", limit: "Rp 1.000.000", tone: "bg-warning" },
  { label: "Tagihan & Utilitas", used: 104, amount: "Rp 1.250.000", limit: "Rp 1.200.000", tone: "bg-danger" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Header */}
      <header className="sticky top-0 z-20 border-b border-outline-variant/80 bg-background/90 backdrop-blur-sm">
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
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 lg:pt-20 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-6 flex flex-col items-start gap-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-outline-variant bg-surface-container-low px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
                <Sparkles
                  className="w-3.5 h-3.5 text-primary"
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                Pelacak Keuangan Pribadi &bull; Rupiah (IDR)
              </span>

              <div className="flex flex-col gap-3">
                <h1 className="font-display text-4xl sm:text-5xl font-bold leading-[1.1] tracking-tight text-foreground text-balance">
                  Keuangan Rapi, Tanpa Rumit.
                </h1>
                <p className="text-base sm:text-lg text-muted-foreground max-w-prose leading-relaxed text-pretty">
                  Catat pemasukan, pengeluaran, multi-dompet, anggaran bulanan,
                  dan jadwal rutin dalam satu tempat yang tenang dan nyaman
                  dibuka setiap hari.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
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

              <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground">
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
            <div className="lg:col-span-6">
              <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-5 sm:p-6 flex flex-col gap-4">
                {/* Saldo Hero Card */}
                <div className="rounded-2xl bg-primary-container text-on-primary-container p-5 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium opacity-90">
                      Total Saldo (3 Dompet Aktif)
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-background text-foreground px-2.5 py-0.5 text-xs font-medium">
                      <TrendingUp
                        className="w-3 h-3 text-income"
                        strokeWidth={2}
                        aria-hidden="true"
                      />
                      +Rp 5,08jt
                    </span>
                  </div>
                  <p className="font-display text-3xl sm:text-4xl font-bold tabular-nums text-primary-foreground">
                    Rp 18.750.000
                  </p>
                </div>

                {/* Pemasukan & Pengeluaran */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-outline-variant bg-card dark:bg-surface-container p-4 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1 text-xs font-medium text-muted-foreground">
                      <span>Pemasukan</span>
                      <ArrowDownLeft
                        className="w-4 h-4 text-income"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="font-mono text-sm sm:text-base font-semibold tabular-nums text-income">
                      +Rp 12.500.000
                    </p>
                  </div>

                  <div className="rounded-2xl border border-outline-variant bg-card dark:bg-surface-container p-4 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1 text-xs font-medium text-muted-foreground">
                      <span>Pengeluaran</span>
                      <ArrowUpRight
                        className="w-4 h-4 text-danger"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </div>
                    <p className="font-mono text-sm sm:text-base font-semibold tabular-nums text-danger">
                      -Rp 7.420.000
                    </p>
                  </div>
                </div>

                {/* Preview Progres Anggaran */}
                <div className="rounded-2xl border border-outline-variant bg-card dark:bg-surface-container p-4 flex flex-col gap-3">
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
                          <span className="font-medium text-foreground">
                            {item.label}
                          </span>
                          <span className="font-mono tabular-nums text-muted-foreground">
                            {item.amount} / {item.limit}
                          </span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-surface-container-high overflow-hidden">
                          <div
                            className={`h-full rounded-full ${item.tone}`}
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

        {/* Features Grid */}
        <section
          aria-labelledby="fitur-utama"
          className="border-t border-outline-variant/80 bg-surface-container-low/60 py-16 lg:py-20"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-10">
            <div className="flex flex-col gap-2 max-w-2xl">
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

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {FEATURES.map((feature) => {
                const Icon = feature.icon;
                return (
                  <article
                    key={feature.title}
                    className="rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-6 flex flex-col gap-3"
                  >
                    <span className="w-10 h-10 rounded-xl bg-surface-container text-primary inline-flex items-center justify-center">
                      <Icon
                        className="w-5 h-5"
                        strokeWidth={1.75}
                        aria-hidden="true"
                      />
                    </span>
                    <h3 className="font-display text-base font-semibold text-foreground">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed text-pretty">
                      {feature.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom CTA Strip */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="rounded-3xl border border-outline-variant bg-surface-container-low p-8 sm:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
            <div className="flex flex-col gap-1.5 max-w-xl">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
                Siap merapikan arus kas Anda?
              </h2>
              <p className="text-sm sm:text-base text-muted-foreground">
                Mulai eksplorasi dengan data contoh instan, atau masuk dengan
                Google untuk menyimpan catatan pribadi secara aman.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full lg:w-auto shrink-0">
              <DemoModeButton
                label="Coba Mode Demo"
                variant="primary"
                size="lg"
              />
              <Link
                href="/login"
                className="inline-flex items-center justify-center rounded-full border border-outline-variant bg-card dark:bg-surface-container hover:bg-surface-container-high px-6 py-3 text-sm font-semibold text-foreground transition-colors"
              >
                Masuk
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-outline-variant/80 py-6">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs font-medium text-muted-foreground">
          <p>DompetKu &bull; Pelacak Keuangan Pribadi (IDR)</p>
          <p>Dibangun dengan Next.js, Tailwind CSS, dan Supabase</p>
        </div>
      </footer>
    </div>
  );
}
