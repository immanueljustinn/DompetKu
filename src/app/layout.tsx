import type { Metadata, Viewport } from "next";
import { Outfit, Hanken_Grotesk, Source_Code_Pro } from "next/font/google";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { LanguageProvider } from "@/components/providers/language-provider";
import { FinanceDataProvider } from "@/components/providers/finance-provider";
import { MotionProvider } from "@/components/providers/motion-provider";
import { PwaProvider } from "@/components/providers/pwa-provider";
import { COLOR_THEME_INIT_SCRIPT } from "@/lib/color-themes";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const hankenGrotesk = Hanken_Grotesk({
  variable: "--font-hanken-grotesk",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const sourceCodePro = Source_Code_Pro({
  variable: "--font-source-code-pro",
  subsets: ["latin"],
  weight: ["500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  applicationName: "DompetKu",
  title: {
    default: "DompetKu | Catatan Keuangan Pribadi",
    template: "%s | DompetKu",
  },
  description:
    "Aplikasi pelacakan pemasukan, pengeluaran, multi-dompet, anggaran bulanan, dan pengingat transaksi rutin dalam Rupiah.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "DompetKu",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FFF8F4" },
    { media: "(prefers-color-scheme: dark)", color: "#151310" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${outfit.variable} ${hankenGrotesk.variable} ${sourceCodePro.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: COLOR_THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-full flex flex-col bg-background text-foreground font-sans">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
        >
          <LanguageProvider>
            <FinanceDataProvider>
              <PwaProvider>
                <MotionProvider>{children}</MotionProvider>
              </PwaProvider>
            </FinanceDataProvider>
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
