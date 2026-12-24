import {
  addDays,
  endOfMonth,
  getDate,
  setDate,
  subDays,
  subMonths,
} from "date-fns";
import {
  DEFAULT_CATEGORIES,
  DEFAULT_WALLETS,
  DEMO_USER_ID,
} from "@/lib/constants";
import { formatDateISO, formatMonthKey } from "@/lib/format";
import type {
  Budget,
  Category,
  FinanceDataset,
  Profile,
  RecurringSchedule,
  Transaction,
  Wallet,
} from "@/types/finance";

function generateId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (char) => {
    const r = (Math.random() * 16) | 0;
    const v = char === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Mengembalikan tanggal ISO pada bulan ke-`monthsAgo` pada hari `preferredDay`,
 * dibatasi agar tidak melebihi akhir bulan maupun tanggal referensi hari ini.
 */
function buildMonthDate(
  referenceDate: Date,
  monthsAgo: number,
  preferredDay: number
): string {
  const targetMonth = subMonths(referenceDate, monthsAgo);
  const maxDayInMonth = getDate(endOfMonth(targetMonth));
  const cappedByMonth = Math.min(preferredDay, maxDayInMonth);
  const candidate = setDate(targetMonth, cappedByMonth);

  if (monthsAgo === 0 && candidate > referenceDate) {
    return formatDateISO(referenceDate);
  }

  return formatDateISO(candidate);
}

/**
 * Menerapkan seluruh transaksi terhadap saldo awal dompet agar saldo 100% akurat.
 */
export function reconcileWalletBalances(
  wallets: Wallet[],
  transactions: Transaction[],
  openingBalances: Record<string, number> = {}
): Wallet[] {
  const balanceMap = new Map<string, number>();

  for (const wallet of wallets) {
    balanceMap.set(wallet.id, openingBalances[wallet.id] ?? 0);
  }

  for (const tx of transactions) {
    if (tx.type === "income") {
      balanceMap.set(tx.wallet_id, (balanceMap.get(tx.wallet_id) ?? 0) + tx.amount);
    } else if (tx.type === "expense") {
      balanceMap.set(tx.wallet_id, (balanceMap.get(tx.wallet_id) ?? 0) - tx.amount);
    } else if (tx.type === "transfer") {
      balanceMap.set(tx.wallet_id, (balanceMap.get(tx.wallet_id) ?? 0) - tx.amount);
      if (tx.to_wallet_id) {
        balanceMap.set(
          tx.to_wallet_id,
          (balanceMap.get(tx.to_wallet_id) ?? 0) + tx.amount
        );
      }
    }
  }

  return wallets.map((wallet) => ({
    ...wallet,
    balance: balanceMap.get(wallet.id) ?? wallet.balance,
  }));
}

/**
 * Membangun 3 dompet bawaan (saldo Rp 0) dan 14 kategori bawaan
 * untuk onboarding user baru yang memilih "Mulai dari Awal (Kosong)".
 */
export function createStarterWalletsAndCategories(
  userId: string,
  nowISO: string = new Date().toISOString()
): { wallets: Wallet[]; categories: Category[] } {
  const wallets: Wallet[] = DEFAULT_WALLETS.map((tpl) => ({
    id: generateId(),
    user_id: userId,
    name: tpl.name,
    type: tpl.type,
    balance: 0,
    color: tpl.color,
    icon: tpl.icon,
    is_archived: false,
    created_at: nowISO,
    updated_at: nowISO,
  }));

  const categories: Category[] = DEFAULT_CATEGORIES.map((tpl) => ({
    id: generateId(),
    user_id: userId,
    name: tpl.name,
    type: tpl.type,
    color: tpl.color,
    icon: tpl.icon,
    is_default: true,
    is_archived: false,
    created_at: nowISO,
  }));

  return { wallets, categories };
}

export interface DemoOpeningBalances {
  dataset: FinanceDataset;
  openingBalances: Record<string, number>;
}

/**
 * Menghasilkan dataset contoh realistis (3 dompet generik, 14 kategori,
 * transaksi 6 bulan terakhir, 5 anggaran bulan berjalan dengan 3 status warna,
 * dan 4 jadwal rutin termasuk 2 jadwal jatuh tempo).
 */
export function generateDemoDatasetWithOpeningBalances(
  userId: string = DEMO_USER_ID,
  referenceDate: Date = new Date()
): DemoOpeningBalances {
  const nowISO = referenceDate.toISOString();
  const currentMonthKey = formatMonthKey(referenceDate);

  const profile: Profile = {
    id: userId,
    full_name: "Pengguna Demo",
    avatar_url: null,
    onboarding_completed: true,
    created_at: nowISO,
    updated_at: nowISO,
  };

  // 1. 3 Dompet Bawaan (Opsi A: Generik)
  const walletIdByKey: Record<"cash" | "bank" | "ewallet", string> = {
    cash: generateId(),
    bank: generateId(),
    ewallet: generateId(),
  };

  const rawWallets: Wallet[] = DEFAULT_WALLETS.map((tpl) => ({
    id: walletIdByKey[tpl.key],
    user_id: userId,
    name: tpl.name,
    type: tpl.type,
    balance: 0,
    color: tpl.color,
    icon: tpl.icon,
    is_archived: false,
    created_at: nowISO,
    updated_at: nowISO,
  }));

  // Saldo pembuka sebelum 6 bulan transaksi seed agar saldo akhir realistis & positif
  const openingBalances: Record<string, number> = {
    [walletIdByKey.cash]: 750_000,
    [walletIdByKey.bank]: 7_500_000,
    [walletIdByKey.ewallet]: 600_000,
  };

  // 2. 14 Kategori Lengkap (8 Pengeluaran + 6 Pemasukan)
  const categoryIdByKey: Record<string, string> = {};
  const categories: Category[] = DEFAULT_CATEGORIES.map((tpl) => {
    const id = generateId();
    categoryIdByKey[tpl.key] = id;
    return {
      id,
      user_id: userId,
      name: tpl.name,
      type: tpl.type,
      color: tpl.color,
      icon: tpl.icon,
      is_default: true,
      is_archived: false,
      created_at: nowISO,
    };
  });

  // 3. Jadwal Transaksi Berulang (4 jadwal, 2 di antaranya sudah jatuh tempo)
  const recurringSchedules: RecurringSchedule[] = [
    {
      id: generateId(),
      user_id: userId,
      title: "Bayar Kos Bulanan",
      type: "expense",
      amount: 1_800_000,
      wallet_id: walletIdByKey.bank,
      category_id: categoryIdByKey["exp-housing"],
      frequency: "monthly",
      next_due_date: formatDateISO(subDays(referenceDate, 1)),
      note: "Sewa kamar kos termasuk air & kebersihan",
      is_active: true,
      created_at: nowISO,
      updated_at: nowISO,
    },
    {
      id: generateId(),
      user_id: userId,
      title: "Internet WiFi & Streaming",
      type: "expense",
      amount: 350_000,
      wallet_id: walletIdByKey.ewallet,
      category_id: categoryIdByKey["exp-bills"],
      frequency: "monthly",
      next_due_date: formatDateISO(referenceDate),
      note: "Tagihan WiFi rumah & langganan musik",
      is_active: true,
      created_at: nowISO,
      updated_at: nowISO,
    },
    {
      id: generateId(),
      user_id: userId,
      title: "Gaji Bulanan",
      type: "income",
      amount: 8_500_000,
      wallet_id: walletIdByKey.bank,
      category_id: categoryIdByKey["inc-salary"],
      frequency: "monthly",
      next_due_date: formatDateISO(addDays(referenceDate, 7)),
      note: "Gaji pokok bulanan",
      is_active: true,
      created_at: nowISO,
      updated_at: nowISO,
    },
    {
      id: generateId(),
      user_id: userId,
      title: "Paket Data & Pulsa",
      type: "expense",
      amount: 100_000,
      wallet_id: walletIdByKey.ewallet,
      category_id: categoryIdByKey["exp-bills"],
      frequency: "monthly",
      next_due_date: formatDateISO(addDays(referenceDate, 12)),
      note: "Paket internet bulanan HP",
      is_active: true,
      created_at: nowISO,
      updated_at: nowISO,
    },
  ];

  // 4. Transaksi 6 Bulan Terakhir (bulan 5 s/d bulan 1 lalu + bulan berjalan)
  const transactions: Transaction[] = [];

  const pushTx = (tx: {
    type: Transaction["type"];
    amount: number;
    walletKey: "cash" | "bank" | "ewallet";
    toWalletKey?: "cash" | "bank" | "ewallet";
    categoryKey?: string;
    date: string;
    note: string;
  }) => {
    transactions.push({
      id: generateId(),
      user_id: userId,
      type: tx.type,
      amount: tx.amount,
      wallet_id: walletIdByKey[tx.walletKey],
      to_wallet_id: tx.toWalletKey ? walletIdByKey[tx.toWalletKey] : null,
      category_id: tx.categoryKey ? categoryIdByKey[tx.categoryKey] : null,
      date: tx.date,
      note: tx.note,
      recurring_id: null,
      created_at: nowISO,
      updated_at: nowISO,
    });
  };

  // Riwayat 5 bulan sebelumnya (untuk grafik tren arus kas 6 bulan yang kaya & realistis)
  const historicalMonths: Array<{
    monthsAgo: number;
    salary: number;
    freelance: number;
    food: number;
    transport: number;
    shopping: number;
    bills: number;
    housing: number;
    entertainment: number;
    health: number;
    topup: number;
  }> = [
    {
      monthsAgo: 5,
      salary: 8_200_000,
      freelance: 1_200_000,
      food: 1_650_000,
      transport: 520_000,
      shopping: 850_000,
      bills: 540_000,
      housing: 1_800_000,
      entertainment: 420_000,
      health: 180_000,
      topup: 2_000_000,
    },
    {
      monthsAgo: 4,
      salary: 8_200_000,
      freelance: 0,
      food: 1_780_000,
      transport: 580_000,
      shopping: 1_150_000,
      bills: 560_000,
      housing: 1_800_000,
      entertainment: 390_000,
      health: 240_000,
      topup: 2_100_000,
    },
    {
      monthsAgo: 3,
      salary: 8_500_000,
      freelance: 1_750_000,
      food: 1_820_000,
      transport: 610_000,
      shopping: 920_000,
      bills: 550_000,
      housing: 1_800_000,
      entertainment: 510_000,
      health: 150_000,
      topup: 2_250_000,
    },
    {
      monthsAgo: 2,
      salary: 8_500_000,
      freelance: 950_000,
      food: 1_720_000,
      transport: 540_000,
      shopping: 1_480_000,
      bills: 580_000,
      housing: 1_800_000,
      entertainment: 480_000,
      health: 320_000,
      topup: 2_150_000,
    },
    {
      monthsAgo: 1,
      salary: 8_500_000,
      freelance: 1_500_000,
      food: 1_890_000,
      transport: 590_000,
      shopping: 1_050_000,
      bills: 575_000,
      housing: 1_800_000,
      entertainment: 450_000,
      health: 210_000,
      topup: 2_250_000,
    },
  ];

  for (const h of historicalMonths) {
    pushTx({
      type: "income",
      amount: h.salary,
      walletKey: "bank",
      categoryKey: "inc-salary",
      date: buildMonthDate(referenceDate, h.monthsAgo, 2),
      note: "Gaji bulanan",
    });

    if (h.freelance > 0) {
      pushTx({
        type: "income",
        amount: h.freelance,
        walletKey: "bank",
        categoryKey: "inc-freelance",
        date: buildMonthDate(referenceDate, h.monthsAgo, 16),
        note: "Proyek freelance web & UI",
      });
    }

    pushTx({
      type: "transfer",
      amount: h.topup,
      walletKey: "bank",
      toWalletKey: "ewallet",
      date: buildMonthDate(referenceDate, h.monthsAgo, 3),
      note: "Top up E-Wallet kebutuhan bulanan",
    });

    pushTx({
      type: "transfer",
      amount: 1_000_000,
      walletKey: "bank",
      toWalletKey: "cash",
      date: buildMonthDate(referenceDate, h.monthsAgo, 4),
      note: "Tarik tunai ATM",
    });

    pushTx({
      type: "expense",
      amount: h.housing,
      walletKey: "bank",
      categoryKey: "exp-housing",
      date: buildMonthDate(referenceDate, h.monthsAgo, 5),
      note: "Bayar kos bulanan",
    });

    pushTx({
      type: "expense",
      amount: h.bills,
      walletKey: "bank",
      categoryKey: "exp-bills",
      date: buildMonthDate(referenceDate, h.monthsAgo, 8),
      note: "Listrik, air & internet",
    });

    pushTx({
      type: "expense",
      amount: Math.round(h.food * 0.6),
      walletKey: "ewallet",
      categoryKey: "exp-food",
      date: buildMonthDate(referenceDate, h.monthsAgo, 12),
      note: "Makan siang, kopi & belanja dapur",
    });

    pushTx({
      type: "expense",
      amount: Math.round(h.food * 0.4),
      walletKey: "cash",
      categoryKey: "exp-food",
      date: buildMonthDate(referenceDate, h.monthsAgo, 21),
      note: "Jajan & makan harian",
    });

    pushTx({
      type: "expense",
      amount: h.transport,
      walletKey: "ewallet",
      categoryKey: "exp-transport",
      date: buildMonthDate(referenceDate, h.monthsAgo, 15),
      note: "Transportasi harian & bensin",
    });

    pushTx({
      type: "expense",
      amount: h.shopping,
      walletKey: "bank",
      categoryKey: "exp-shopping",
      date: buildMonthDate(referenceDate, h.monthsAgo, 18),
      note: "Belanja kebutuhan bulanan",
    });

    pushTx({
      type: "expense",
      amount: h.entertainment,
      walletKey: "ewallet",
      categoryKey: "exp-entertainment",
      date: buildMonthDate(referenceDate, h.monthsAgo, 22),
      note: "Nonton bioskop & nongkrong akhir pekan",
    });

    pushTx({
      type: "expense",
      amount: h.health,
      walletKey: "cash",
      categoryKey: "exp-health",
      date: buildMonthDate(referenceDate, h.monthsAgo, 25),
      note: "Vitamin & kebutuhan apotek",
    });
  }

  // Transaksi Bulan Berjalan (rinci per beberapa hari agar riwayat & budget sangat realistis)
  const todayISO = formatDateISO(referenceDate);
  const yesterdayISO = formatDateISO(subDays(referenceDate, 1));
  const twoDaysAgoISO = formatDateISO(subDays(referenceDate, 2));
  const fourDaysAgoISO = formatDateISO(subDays(referenceDate, 4));

  pushTx({
    type: "income",
    amount: 8_500_000,
    walletKey: "bank",
    categoryKey: "inc-salary",
    date: buildMonthDate(referenceDate, 0, 1),
    note: "Gaji bulanan",
  });

  pushTx({
    type: "income",
    amount: 1_400_000,
    walletKey: "bank",
    categoryKey: "inc-freelance",
    date: buildMonthDate(referenceDate, 0, 10),
    note: "Desain landing page klien",
  });

  pushTx({
    type: "income",
    amount: 350_000,
    walletKey: "bank",
    categoryKey: "inc-investment",
    date: buildMonthDate(referenceDate, 0, 14),
    note: "Dividen & bunga reksa dana",
  });

  pushTx({
    type: "transfer",
    amount: 2_500_000,
    walletKey: "bank",
    toWalletKey: "ewallet",
    date: buildMonthDate(referenceDate, 0, 2),
    note: "Top up E-Wallet bulan ini",
  });

  pushTx({
    type: "transfer",
    amount: 950_000,
    walletKey: "bank",
    toWalletKey: "cash",
    date: buildMonthDate(referenceDate, 0, 3),
    note: "Tarik tunai untuk kebutuhan harian",
  });

  pushTx({
    type: "expense",
    amount: 1_800_000,
    walletKey: "bank",
    categoryKey: "exp-housing",
    date: buildMonthDate(referenceDate, 0, 4),
    note: "Bayar kos bulan berjalan",
  });

  // Tagihan & Utilitas: total 420.000 vs budget 700.000 -> 60% (Hijau / Aman)
  pushTx({
    type: "expense",
    amount: 420_000,
    walletKey: "bank",
    categoryKey: "exp-bills",
    date: buildMonthDate(referenceDate, 0, 6),
    note: "Token listrik PLN & PDAM",
  });

  // Transportasi: total 385.000 vs budget 650.000 -> ~59% (Hijau / Aman)
  pushTx({
    type: "expense",
    amount: 250_000,
    walletKey: "ewallet",
    categoryKey: "exp-transport",
    date: buildMonthDate(referenceDate, 0, 7),
    note: "Isi bensin & saldo kartu komuter",
  });
  pushTx({
    type: "expense",
    amount: 135_000,
    walletKey: "ewallet",
    categoryKey: "exp-transport",
    date: fourDaysAgoISO,
    note: "Ojek online perjalanan rapat",
  });

  // Makanan & Minuman: total 1.720.000 vs budget 2.000.000 -> 86% (Kuning / Mendekati Batas)
  pushTx({
    type: "expense",
    amount: 850_000,
    walletKey: "ewallet",
    categoryKey: "exp-food",
    date: buildMonthDate(referenceDate, 0, 5),
    note: "Belanja mingguan supermarket & bahan masak",
  });
  pushTx({
    type: "expense",
    amount: 540_000,
    walletKey: "cash",
    categoryKey: "exp-food",
    date: buildMonthDate(referenceDate, 0, 12),
    note: "Makan siang kerja & warung sekitar",
  });
  pushTx({
    type: "expense",
    amount: 215_000,
    walletKey: "ewallet",
    categoryKey: "exp-food",
    date: yesterdayISO,
    note: "Makan malam bersama teman",
  });
  pushTx({
    type: "expense",
    amount: 115_000,
    walletKey: "cash",
    categoryKey: "exp-food",
    date: todayISO,
    note: "Kopi susu & makan siang hari ini",
  });

  // Belanja: total 1.150.000 vs budget 1.000.000 -> 115% (Merah / Melebihi Anggaran)
  pushTx({
    type: "expense",
    amount: 650_000,
    walletKey: "bank",
    categoryKey: "exp-shopping",
    date: buildMonthDate(referenceDate, 0, 9),
    note: "Sepatu kerja & perlengkapan rumah",
  });
  pushTx({
    type: "expense",
    amount: 500_000,
    walletKey: "ewallet",
    categoryKey: "exp-shopping",
    date: twoDaysAgoISO,
    note: "Belanja kebutuhan bulanan & skincare",
  });

  // Hiburan: total 440.000 vs budget 500.000 -> 88% (Kuning / Mendekati Batas)
  pushTx({
    type: "expense",
    amount: 260_000,
    walletKey: "ewallet",
    categoryKey: "exp-entertainment",
    date: buildMonthDate(referenceDate, 0, 15),
    note: "Tiket bioskop & makan ringan",
  });
  pushTx({
    type: "expense",
    amount: 180_000,
    walletKey: "ewallet",
    categoryKey: "exp-entertainment",
    date: yesterdayISO,
    note: "Langganan streaming & game",
  });

  // Kesehatan: 175.000
  pushTx({
    type: "expense",
    amount: 175_000,
    walletKey: "cash",
    categoryKey: "exp-health",
    date: todayISO,
    note: "Beli multivitamin di apotek",
  });

  // Urutkan transaksi terbaru dulu
  transactions.sort((a, b) => b.date.localeCompare(a.date));

  // 5. Anggaran Bulan Berjalan (5 kategori pengeluaran mencakup status Aman, Warning, dan Melebihi)
  const budgets: Budget[] = [
    {
      id: generateId(),
      user_id: userId,
      category_id: categoryIdByKey["exp-food"],
      month: currentMonthKey,
      amount: 2_000_000,
      created_at: nowISO,
      updated_at: nowISO,
    },
    {
      id: generateId(),
      user_id: userId,
      category_id: categoryIdByKey["exp-shopping"],
      month: currentMonthKey,
      amount: 1_000_000,
      created_at: nowISO,
      updated_at: nowISO,
    },
    {
      id: generateId(),
      user_id: userId,
      category_id: categoryIdByKey["exp-entertainment"],
      month: currentMonthKey,
      amount: 500_000,
      created_at: nowISO,
      updated_at: nowISO,
    },
    {
      id: generateId(),
      user_id: userId,
      category_id: categoryIdByKey["exp-transport"],
      month: currentMonthKey,
      amount: 650_000,
      created_at: nowISO,
      updated_at: nowISO,
    },
    {
      id: generateId(),
      user_id: userId,
      category_id: categoryIdByKey["exp-bills"],
      month: currentMonthKey,
      amount: 700_000,
      created_at: nowISO,
      updated_at: nowISO,
    },
  ];

  // Rekonsiliasi saldo akhir dompet agar 100% cocok dengan seluruh transaksi seed
  const wallets = reconcileWalletBalances(rawWallets, transactions, openingBalances);

  return {
    dataset: {
      profile,
      wallets,
      categories,
      transactions,
      budgets,
      recurringSchedules,
    },
    openingBalances,
  };
}

export function generateDemoDataset(
  userId: string = DEMO_USER_ID,
  referenceDate: Date = new Date()
): FinanceDataset {
  return generateDemoDatasetWithOpeningBalances(userId, referenceDate).dataset;
}
