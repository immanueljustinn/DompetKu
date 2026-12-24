import type {
  CategoryType,
  RecurringFrequency,
  TransactionType,
  WalletType,
} from "@/types/finance";

export const DEMO_STORAGE_KEY = "dompetku_demo_data_v1";
export const DEMO_USER_ID = "00000000-0000-0000-0000-000000000001";

export interface OptionItem<T extends string = string> {
  value: T;
  label: string;
  description?: string;
}

export const WALLET_TYPE_OPTIONS: OptionItem<WalletType>[] = [
  { value: "cash", label: "Tunai", description: "Uang fisik di dompet harian" },
  { value: "bank", label: "Bank", description: "Rekening tabungan atau giro" },
  {
    value: "ewallet",
    label: "E-Wallet",
    description: "Dompet digital seperti GoPay, OVO, Dana, ShopeePay",
  },
];

export const TRANSACTION_TYPE_OPTIONS: OptionItem<TransactionType>[] = [
  { value: "expense", label: "Pengeluaran" },
  { value: "income", label: "Pemasukan" },
  { value: "transfer", label: "Transfer" },
];

export const CATEGORY_TYPE_OPTIONS: OptionItem<CategoryType>[] = [
  { value: "expense", label: "Pengeluaran" },
  { value: "income", label: "Pemasukan" },
];

export const RECURRING_FREQUENCY_OPTIONS: OptionItem<RecurringFrequency>[] = [
  { value: "daily", label: "Harian" },
  { value: "weekly", label: "Mingguan" },
  { value: "monthly", label: "Bulanan" },
  { value: "yearly", label: "Tahunan" },
];

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  cash: "Tunai",
  bank: "Bank",
  ewallet: "E-Wallet",
};

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  transfer: "Transfer",
};

export const RECURRING_FREQUENCY_LABELS: Record<RecurringFrequency, string> = {
  daily: "Harian",
  weekly: "Mingguan",
  monthly: "Bulanan",
  yearly: "Tahunan",
};

export interface ColorOption {
  value: string;
  label: string;
}

/** Palet warna hangat (Warm Ledger) untuk dompet & kategori */
export const COLOR_PALETTE: ColorOption[] = [
  { value: "#B4432C", label: "Terracotta" },
  { value: "#39684C", label: "Sage" },
  { value: "#005869", label: "Deep Teal" },
  { value: "#006D30", label: "Emerald" },
  { value: "#C27D1A", label: "Amber" },
  { value: "#6B4E71", label: "Plum" },
  { value: "#8C4A32", label: "Rust" },
  { value: "#2E6F95", label: "Slate Blue" },
  { value: "#BF0715", label: "Crimson" },
  { value: "#007288", label: "Ocean" },
  { value: "#4F772D", label: "Olive" },
  { value: "#B85D19", label: "Copper" },
  { value: "#7A5195", label: "Violet" },
  { value: "#6E655F", label: "Warm Gray" },
];

export interface IconOption {
  value: string;
  label: string;
}

export const WALLET_ICON_OPTIONS: IconOption[] = [
  { value: "banknote", label: "Tunai" },
  { value: "landmark", label: "Bank" },
  { value: "smartphone", label: "E-Wallet" },
  { value: "wallet", label: "Dompet" },
  { value: "credit-card", label: "Kartu" },
  { value: "piggy-bank", label: "Tabungan" },
  { value: "coins", label: "Koin" },
  { value: "vault", label: "Brankas" },
];

export const CATEGORY_ICON_OPTIONS: IconOption[] = [
  { value: "utensils", label: "Makan" },
  { value: "coffee", label: "Kopi" },
  { value: "car", label: "Transport" },
  { value: "shopping-bag", label: "Belanja" },
  { value: "shopping-cart", label: "Groseri" },
  { value: "zap", label: "Tagihan" },
  { value: "home", label: "Tempat Tinggal" },
  { value: "film", label: "Hiburan" },
  { value: "gamepad-2", label: "Game" },
  { value: "heart-pulse", label: "Kesehatan" },
  { value: "graduation-cap", label: "Pendidikan" },
  { value: "plane", label: "Liburan" },
  { value: "heart-handshake", label: "Donasi" },
  { value: "users", label: "Keluarga" },
  { value: "shirt", label: "Fashion" },
  { value: "wrench", label: "Perawatan" },
  { value: "briefcase", label: "Gaji" },
  { value: "award", label: "Bonus" },
  { value: "laptop", label: "Freelance" },
  { value: "trending-up", label: "Investasi" },
  { value: "gift", label: "Hadiah" },
  { value: "store", label: "Usaha" },
  { value: "tag", label: "Label" },
  { value: "ellipsis", label: "Lainnya" },
  { value: "plus-circle", label: "Pemasukan Lain" },
];

export interface DefaultWalletTemplate {
  key: "cash" | "bank" | "ewallet";
  name: string;
  type: WalletType;
  color: string;
  icon: string;
}

/** Opsi A: 3 Dompet Bawaan Generik */
export const DEFAULT_WALLETS: DefaultWalletTemplate[] = [
  {
    key: "cash",
    name: "Tunai",
    type: "cash",
    color: "#39684C",
    icon: "banknote",
  },
  {
    key: "bank",
    name: "Rekening Bank",
    type: "bank",
    color: "#005869",
    icon: "landmark",
  },
  {
    key: "ewallet",
    name: "E-Wallet",
    type: "ewallet",
    color: "#B4432C",
    icon: "smartphone",
  },
];

export interface DefaultCategoryTemplate {
  key: string;
  name: string;
  type: CategoryType;
  color: string;
  icon: string;
}

/** 14 Kategori Bawaan Lengkap (8 Pengeluaran + 6 Pemasukan) */
export const DEFAULT_CATEGORIES: DefaultCategoryTemplate[] = [
  // Pengeluaran (8)
  {
    key: "exp-food",
    name: "Makanan & Minuman",
    type: "expense",
    color: "#B4432C",
    icon: "utensils",
  },
  {
    key: "exp-transport",
    name: "Transportasi",
    type: "expense",
    color: "#005869",
    icon: "car",
  },
  {
    key: "exp-shopping",
    name: "Belanja",
    type: "expense",
    color: "#C27D1A",
    icon: "shopping-bag",
  },
  {
    key: "exp-bills",
    name: "Tagihan & Utilitas",
    type: "expense",
    color: "#6B4E71",
    icon: "zap",
  },
  {
    key: "exp-housing",
    name: "Kos / Tempat Tinggal",
    type: "expense",
    color: "#8C4A32",
    icon: "home",
  },
  {
    key: "exp-entertainment",
    name: "Hiburan",
    type: "expense",
    color: "#2E6F95",
    icon: "film",
  },
  {
    key: "exp-health",
    name: "Kesehatan",
    type: "expense",
    color: "#BF0715",
    icon: "heart-pulse",
  },
  {
    key: "exp-other",
    name: "Lainnya",
    type: "expense",
    color: "#6E655F",
    icon: "ellipsis",
  },

  // Pemasukan (6)
  {
    key: "inc-salary",
    name: "Gaji",
    type: "income",
    color: "#006D30",
    icon: "briefcase",
  },
  {
    key: "inc-bonus",
    name: "Bonus",
    type: "income",
    color: "#39684C",
    icon: "award",
  },
  {
    key: "inc-freelance",
    name: "Freelance",
    type: "income",
    color: "#007288",
    icon: "laptop",
  },
  {
    key: "inc-investment",
    name: "Investasi",
    type: "income",
    color: "#4F772D",
    icon: "trending-up",
  },
  {
    key: "inc-gift",
    name: "Hadiah",
    type: "income",
    color: "#B85D19",
    icon: "gift",
  },
  {
    key: "inc-other",
    name: "Lainnya",
    type: "income",
    color: "#6E655F",
    icon: "plus-circle",
  },
];

export const DEFAULT_WALLET_META_BY_TYPE: Record<
  WalletType,
  { color: string; icon: string; placeholder: string; defaultName: string }
> = {
  cash: {
    color: "#39684C",
    icon: "banknote",
    placeholder: "Contoh: Dompet Tunai",
    defaultName: "Tunai",
  },
  bank: {
    color: "#005869",
    icon: "landmark",
    placeholder: "Contoh: BCA, Mandiri, BRI",
    defaultName: "Rekening Bank",
  },
  ewallet: {
    color: "#B4432C",
    icon: "smartphone",
    placeholder: "Contoh: GoPay, OVO, Dana",
    defaultName: "E-Wallet",
  },
};

/** Pool kategori untuk Onboarding Wizard (14 kategori bawaan + 3 kategori profil opsional) */
export const ONBOARDING_CATEGORY_POOL: DefaultCategoryTemplate[] = [
  ...DEFAULT_CATEGORIES.filter((c) => c.type === "expense" && c.key !== "exp-other"),
  {
    key: "exp-education",
    name: "Pendidikan",
    type: "expense",
    color: "#7A5195",
    icon: "graduation-cap",
  },
  ...DEFAULT_CATEGORIES.filter((c) => c.key === "exp-other"),
  ...DEFAULT_CATEGORIES.filter((c) => c.type === "income" && c.key !== "inc-other"),
  {
    key: "inc-allowance",
    name: "Uang Saku",
    type: "income",
    color: "#C27D1A",
    icon: "coins",
  },
  {
    key: "inc-business",
    name: "Usaha",
    type: "income",
    color: "#005869",
    icon: "store",
  },
  ...DEFAULT_CATEGORIES.filter((c) => c.key === "inc-other"),
];

export type OnboardingProfileId =
  | "employee"
  | "student"
  | "freelancer"
  | "general";

export interface OnboardingProfilePreset {
  id: OnboardingProfileId;
  label: string;
  description: string;
  icon: string;
  categoryKeys: string[];
}

export const ONBOARDING_PROFILES: OnboardingProfilePreset[] = [
  {
    id: "employee",
    label: "Pekerja / Karyawan",
    description: "Gaji bulanan, bonus, pengeluaran rutin & tagihan harian.",
    icon: "briefcase",
    categoryKeys: [
      "exp-food",
      "exp-transport",
      "exp-shopping",
      "exp-bills",
      "exp-housing",
      "exp-entertainment",
      "exp-health",
      "exp-other",
      "inc-salary",
      "inc-bonus",
      "inc-investment",
      "inc-other",
    ],
  },
  {
    id: "student",
    label: "Mahasiswa / Pelajar",
    description: "Uang saku, kos, makan harian, transportasi & pendidikan.",
    icon: "graduation-cap",
    categoryKeys: [
      "exp-food",
      "exp-transport",
      "exp-housing",
      "exp-education",
      "exp-entertainment",
      "exp-shopping",
      "exp-other",
      "inc-allowance",
      "inc-freelance",
      "inc-gift",
      "inc-other",
    ],
  },
  {
    id: "freelancer",
    label: "Freelancer / Wirausaha",
    description: "Pendapatan proyek/usaha, investasi, dan pengeluaran fleksibel.",
    icon: "laptop",
    categoryKeys: [
      "exp-food",
      "exp-transport",
      "exp-bills",
      "exp-shopping",
      "exp-health",
      "exp-entertainment",
      "exp-other",
      "inc-freelance",
      "inc-business",
      "inc-investment",
      "inc-bonus",
      "inc-other",
    ],
  },
  {
    id: "general",
    label: "Umum",
    description: "Paket lengkap 14 kategori standar untuk kebutuhan serbaguna.",
    icon: "wallet",
    categoryKeys: DEFAULT_CATEGORIES.map((c) => c.key),
  },
];
