import { formatDateISO, formatDateLong, formatMonthLabel } from "@/lib/format";
import type {
  Budget,
  Category,
  DataMode,
  RecurringSchedule,
  Transaction,
  Wallet,
} from "@/types/finance";
import type { Cell, Row, Sheet } from "write-excel-file/browser";

export interface ExportJsonPayload {
  mode: DataMode;
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringSchedules: RecurringSchedule[];
}

export interface ExportXlsxPayload {
  wallets: Wallet[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  recurringSchedules: RecurringSchedule[];
  /** Opsional: "all" (default) atau kunci bulan "YYYY-MM" */
  monthFilter?: string;
}

const TRANSACTION_TYPE_LABEL: Record<Transaction["type"], string> = {
  income: "Pemasukan",
  expense: "Pengeluaran",
  transfer: "Transfer",
};

const WALLET_TYPE_LABEL: Record<Wallet["type"], string> = {
  cash: "Tunai",
  bank: "Rekening Bank",
  ewallet: "E-Wallet",
};

const IDR_FORMAT = '"Rp "#,##0;-"Rp "#,##0;"Rp "0';

const COLORS = {
  headerBg: "#B4432C",
  headerText: "#FFFFFF",
  titleText: "#1E1B18",
  mutedText: "#58423D",
  zebraBg: "#FAF2ED",
  whiteBg: "#FFFFFF",
  summaryBg: "#F4ECE7",
  border: "#DFC0B9",
  incomeText: "#006D30",
  expenseText: "#BF0715",
  transferText: "#005869",
};

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Mengunduh seluruh data keuangan user dalam format JSON (backup lengkap).
 */
export function exportFinanceToJson(payload: ExportJsonPayload): string {
  const today = formatDateISO();
  const filename = `dompetku-backup-${today}.json`;

  const documentData = {
    app: "DompetKu",
    version: 1,
    exportedAt: new Date().toISOString(),
    mode: payload.mode,
    summary: {
      wallets: payload.wallets.length,
      categories: payload.categories.length,
      transactions: payload.transactions.length,
      budgets: payload.budgets.length,
      recurringSchedules: payload.recurringSchedules.length,
    },
    data: {
      wallets: payload.wallets,
      categories: payload.categories,
      transactions: payload.transactions,
      budgets: payload.budgets,
      recurringSchedules: payload.recurringSchedules,
    },
  };

  const jsonString = JSON.stringify(documentData, null, 2);
  const blob = new Blob([jsonString], {
    type: "application/json;charset=utf-8",
  });
  triggerBlobDownload(blob, filename);
  return filename;
}

function makeHeaderCell(
  value: string,
  align: "left" | "center" | "right" = "left"
): Cell {
  return {
    type: String,
    value,
    fontWeight: "bold",
    textColor: COLORS.headerText,
    backgroundColor: COLORS.headerBg,
    align,
    alignVertical: "center",
    height: 28,
    borderColor: COLORS.headerBg,
    borderStyle: "thin",
  };
}

/**
 * Mengunduh laporan keuangan dalam format Excel asli (`.xlsx`) dengan 3 sheet:
 * - `Transaksi` (dilengkapi kolom `Bulan`, AutoFilter native Excel, Freeze Header, dan formula `SUBTOTAL` dinamis)
 * - `Dompet` (saldo semua dompet + total saldo aktif)
 * - `Anggaran` (batas anggaran bulanan, dilengkapi AutoFilter)
 */
export async function exportFinanceToXlsx(
  payload: ExportXlsxPayload
): Promise<string> {
  const { default: writeXlsxFile } = await import("write-excel-file/browser");

  const today = formatDateISO();
  const todayLabel = formatDateLong(today);
  const monthFilter = payload.monthFilter && payload.monthFilter !== "all"
    ? payload.monthFilter
    : null;
  const periodLabel = monthFilter
    ? formatMonthLabel(monthFilter)
    : "Semua Bulan";
  const filename = monthFilter
    ? `dompetku-laporan-${monthFilter}.xlsx`
    : `dompetku-laporan-${today}.xlsx`;

  const walletMap = new Map(payload.wallets.map((w) => [w.id, w.name]));
  const categoryMap = new Map(payload.categories.map((c) => [c.id, c.name]));
  const recurringMap = new Map(
    payload.recurringSchedules.map((r) => [r.id, r.title])
  );

  // =========================================================================
  // Sheet 1: Transaksi (12 kolom: A..L, Header di baris 4, Data mulai baris 5)
  // =========================================================================
  const filteredTransactions = monthFilter
    ? payload.transactions.filter((tx) => tx.date.startsWith(monthFilter))
    : payload.transactions;

  const sortedTransactions = [...filteredTransactions].sort((a, b) => {
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    return b.created_at.localeCompare(a.created_at);
  });

  let totalIncome = 0;
  let totalExpense = 0;
  let totalTransfer = 0;

  const txHeaderRowIndex = 4; // 1-indexed
  const txFirstDataRow = 5;
  const txLastDataRow = txFirstDataRow + sortedTransactions.length - 1;

  const txRows: Row[] = [
    [
      {
        type: String,
        value: `DompetKu — Laporan Riwayat Transaksi (${periodLabel})`,
        fontWeight: "bold",
        fontSize: 14,
        textColor: COLORS.titleText,
        height: 26,
        alignVertical: "center",
        columnSpan: 12,
      },
    ],
    [
      {
        type: String,
        value: `Diekspor pada ${todayLabel} • ${sortedTransactions.length} transaksi • Gunakan dropdown filter pada kolom Bulan, Tipe, dan Dompet Asal untuk menyaring data`,
        fontStyle: "italic",
        fontSize: 10,
        textColor: COLORS.mutedText,
        height: 20,
        alignVertical: "center",
        columnSpan: 12,
      },
    ],
    [],
    [
      makeHeaderCell("No", "center"), // A (1)
      makeHeaderCell("Bulan", "left"), // B (2) - AutoFilter
      makeHeaderCell("Tipe", "center"), // C (3) - AutoFilter
      makeHeaderCell("Dompet Asal", "left"), // D (4) - AutoFilter
      makeHeaderCell("Tanggal", "center"), // E (5)
      makeHeaderCell("Kategori", "left"), // F (6)
      makeHeaderCell("Dompet Tujuan", "left"), // G (7)
      makeHeaderCell("Pemasukan", "right"), // H (8)
      makeHeaderCell("Pengeluaran", "right"), // I (9)
      makeHeaderCell("Transfer", "right"), // J (10)
      makeHeaderCell("Catatan", "left"), // K (11)
      makeHeaderCell("Sumber", "left"), // L (12)
    ],
  ];

  sortedTransactions.forEach((tx, index) => {
    const isTransfer = tx.type === "transfer";
    const isIncome = tx.type === "income";
    const isExpense = tx.type === "expense";

    if (isIncome) totalIncome += tx.amount;
    else if (isExpense) totalExpense += tx.amount;
    else if (isTransfer) totalTransfer += tx.amount;

    const noteText = tx.note?.trim() || "-";
    const rowHeight = noteText.length > 36 ? 34 : 22;
    const bg = index % 2 === 1 ? COLORS.zebraBg : COLORS.whiteBg;
    const baseStyle = {
      backgroundColor: bg,
      borderColor: COLORS.border,
      borderStyle: "thin" as const,
      alignVertical: "center" as const,
      height: rowHeight,
    };

    const monthText = formatMonthLabel(tx.date.slice(0, 7));
    const sourceWallet = walletMap.get(tx.wallet_id) ?? "-";
    const targetWallet = tx.to_wallet_id
      ? walletMap.get(tx.to_wallet_id) ?? "-"
      : "-";
    const categoryName = isTransfer
      ? "Transfer Antar Dompet"
      : tx.category_id
        ? categoryMap.get(tx.category_id) ?? "Tanpa Kategori"
        : "Tanpa Kategori";
    const sourceLabel = tx.recurring_id
      ? `Jadwal Rutin: ${recurringMap.get(tx.recurring_id) ?? "Rutin"}`
      : "Manual";

    const typeColor = isTransfer
      ? COLORS.transferText
      : isIncome
        ? COLORS.incomeText
        : COLORS.expenseText;

    txRows.push([
      {
        ...baseStyle,
        type: Number,
        value: index + 1,
        align: "center",
        textColor: COLORS.mutedText,
      },
      {
        ...baseStyle,
        type: String,
        value: monthText,
        textColor: COLORS.titleText,
      },
      {
        ...baseStyle,
        type: String,
        value: TRANSACTION_TYPE_LABEL[tx.type],
        align: "center",
        fontWeight: "bold",
        textColor: typeColor,
      },
      {
        ...baseStyle,
        type: String,
        value: sourceWallet,
        textColor: COLORS.titleText,
      },
      {
        ...baseStyle,
        type: String,
        value: tx.date,
        align: "center",
        textColor: COLORS.titleText,
      },
      {
        ...baseStyle,
        type: String,
        value: categoryName,
        textColor: COLORS.titleText,
      },
      {
        ...baseStyle,
        type: String,
        value: targetWallet,
        textColor: targetWallet === "-" ? COLORS.mutedText : COLORS.titleText,
      },
      isIncome
        ? {
            ...baseStyle,
            type: Number,
            value: tx.amount,
            format: IDR_FORMAT,
            align: "right",
            fontWeight: "bold",
            textColor: COLORS.incomeText,
          }
        : { ...baseStyle, type: String, value: "", align: "right" },
      isExpense
        ? {
            ...baseStyle,
            type: Number,
            value: tx.amount,
            format: IDR_FORMAT,
            align: "right",
            fontWeight: "bold",
            textColor: COLORS.expenseText,
          }
        : { ...baseStyle, type: String, value: "", align: "right" },
      isTransfer
        ? {
            ...baseStyle,
            type: Number,
            value: tx.amount,
            format: IDR_FORMAT,
            align: "right",
            fontWeight: "bold",
            textColor: COLORS.transferText,
          }
        : { ...baseStyle, type: String, value: "", align: "right" },
      {
        ...baseStyle,
        type: String,
        value: noteText,
        textColor: noteText !== "-" ? COLORS.titleText : COLORS.mutedText,
        wrap: true,
      },
      {
        ...baseStyle,
        type: String,
        value: sourceLabel,
        textColor: COLORS.mutedText,
      },
    ]);
  });

  // Baris Ringkasan Transaksi (menggunakan SUBTOTAL(9, ...) agar otomatis mengikuti hasil filter Excel!)
  const summaryStyle = {
    backgroundColor: COLORS.summaryBg,
    borderColor: COLORS.border,
    borderStyle: "thin" as const,
    fontWeight: "bold" as const,
    alignVertical: "center" as const,
    height: 24,
  };

  const netCashflow = totalIncome - totalExpense;
  const hasTxRows = sortedTransactions.length > 0;
  // Baris kosong pemisah = txLastDataRow + 1, baris Total = txLastDataRow + 2
  const totalSummaryRow = hasTxRows ? txLastDataRow + 2 : txFirstDataRow + 1;

  txRows.push(
    [],
    [
      { ...summaryStyle, type: String, value: "" },
      { ...summaryStyle, type: String, value: "" },
      { ...summaryStyle, type: String, value: "" },
      { ...summaryStyle, type: String, value: "" },
      {
        ...summaryStyle,
        type: String,
        value: "RINGKASAN",
        align: "center",
        textColor: COLORS.headerBg,
      },
      {
        ...summaryStyle,
        type: String,
        value: "Total (Sesuai Filter)",
        textColor: COLORS.titleText,
      },
      { ...summaryStyle, type: String, value: "" },
      {
        ...summaryStyle,
        type: Number,
        value: totalIncome,
        formula: hasTxRows
          ? `SUBTOTAL(9,H${txFirstDataRow}:H${txLastDataRow})`
          : undefined,
        format: IDR_FORMAT,
        align: "right",
        textColor: COLORS.incomeText,
      },
      {
        ...summaryStyle,
        type: Number,
        value: totalExpense,
        formula: hasTxRows
          ? `SUBTOTAL(9,I${txFirstDataRow}:I${txLastDataRow})`
          : undefined,
        format: IDR_FORMAT,
        align: "right",
        textColor: COLORS.expenseText,
      },
      {
        ...summaryStyle,
        type: Number,
        value: totalTransfer,
        formula: hasTxRows
          ? `SUBTOTAL(9,J${txFirstDataRow}:J${txLastDataRow})`
          : undefined,
        format: IDR_FORMAT,
        align: "right",
        textColor: COLORS.transferText,
      },
      { ...summaryStyle, type: String, value: "" },
      { ...summaryStyle, type: String, value: "" },
    ],
    [
      { ...summaryStyle, type: String, value: "" },
      { ...summaryStyle, type: String, value: "" },
      { ...summaryStyle, type: String, value: "" },
      { ...summaryStyle, type: String, value: "" },
      {
        ...summaryStyle,
        type: String,
        value: "ARUS KAS",
        align: "center",
        textColor: COLORS.headerBg,
      },
      {
        ...summaryStyle,
        type: String,
        value: "Arus Kas Bersih (Masuk - Keluar)",
        textColor: COLORS.titleText,
      },
      { ...summaryStyle, type: String, value: "" },
      {
        ...summaryStyle,
        type: Number,
        value: netCashflow,
        formula: hasTxRows ? `H${totalSummaryRow}-I${totalSummaryRow}` : undefined,
        format: IDR_FORMAT,
        align: "right",
        textColor: netCashflow >= 0 ? COLORS.incomeText : COLORS.expenseText,
      },
      { ...summaryStyle, type: String, value: "" },
      { ...summaryStyle, type: String, value: "" },
      {
        ...summaryStyle,
        type: String,
        value: "Otomatis mengikuti filter (tanpa transfer)",
        fontWeight: undefined,
        fontStyle: "italic",
        textColor: COLORS.mutedText,
      },
      { ...summaryStyle, type: String, value: "" },
    ]
  );

  // =========================================================================
  // Sheet 2: Dompet
  // =========================================================================
  const sortedWallets = [...payload.wallets].sort((a, b) => {
    if (a.is_archived !== b.is_archived) return a.is_archived ? 1 : -1;
    return b.balance - a.balance;
  });

  const activeTotalBalance = sortedWallets
    .filter((w) => !w.is_archived)
    .reduce((sum, w) => sum + w.balance, 0);

  const walletRows: Row[] = [
    [
      {
        type: String,
        value: "DompetKu — Ringkasan Dompet",
        fontWeight: "bold",
        fontSize: 14,
        textColor: COLORS.titleText,
        height: 26,
        alignVertical: "center",
        columnSpan: 5,
      },
    ],
    [
      {
        type: String,
        value: `Per ${todayLabel}`,
        fontStyle: "italic",
        fontSize: 10,
        textColor: COLORS.mutedText,
        height: 20,
        alignVertical: "center",
        columnSpan: 5,
      },
    ],
    [],
    [
      makeHeaderCell("No", "center"),
      makeHeaderCell("Nama Dompet", "left"),
      makeHeaderCell("Jenis", "center"),
      makeHeaderCell("Status", "center"),
      makeHeaderCell("Saldo Saat Ini", "right"),
    ],
  ];

  sortedWallets.forEach((wallet, index) => {
    const bg = index % 2 === 1 ? COLORS.zebraBg : COLORS.whiteBg;
    const baseStyle = {
      backgroundColor: bg,
      borderColor: COLORS.border,
      borderStyle: "thin" as const,
      alignVertical: "center" as const,
      height: 22,
    };

    walletRows.push([
      {
        ...baseStyle,
        type: Number,
        value: index + 1,
        align: "center",
        textColor: COLORS.mutedText,
      },
      {
        ...baseStyle,
        type: String,
        value: wallet.name,
        fontWeight: "bold",
        textColor: COLORS.titleText,
      },
      {
        ...baseStyle,
        type: String,
        value: WALLET_TYPE_LABEL[wallet.type],
        align: "center",
        textColor: COLORS.titleText,
      },
      {
        ...baseStyle,
        type: String,
        value: wallet.is_archived ? "Diarsipkan" : "Aktif",
        align: "center",
        textColor: wallet.is_archived ? COLORS.mutedText : COLORS.incomeText,
      },
      {
        ...baseStyle,
        type: Number,
        value: wallet.balance,
        format: IDR_FORMAT,
        align: "right",
        fontWeight: "bold",
        textColor: wallet.balance < 0 ? COLORS.expenseText : COLORS.titleText,
      },
    ]);
  });

  walletRows.push([], [
    { ...summaryStyle, type: String, value: "" },
    {
      ...summaryStyle,
      type: String,
      value: "Total Saldo Dompet Aktif",
      textColor: COLORS.titleText,
    },
    { ...summaryStyle, type: String, value: "" },
    { ...summaryStyle, type: String, value: "" },
    {
      ...summaryStyle,
      type: Number,
      value: activeTotalBalance,
      format: IDR_FORMAT,
      align: "right",
      textColor: COLORS.headerBg,
    },
  ]);

  // =========================================================================
  // Sheet 3: Anggaran
  // =========================================================================
  const filteredBudgets = monthFilter
    ? payload.budgets.filter((b) => b.month === monthFilter)
    : payload.budgets;

  const sortedBudgets = [...filteredBudgets].sort((a, b) =>
    b.month.localeCompare(a.month)
  );

  const budgetRows: Row[] = [
    [
      {
        type: String,
        value: `DompetKu — Daftar Anggaran Bulanan (${periodLabel})`,
        fontWeight: "bold",
        fontSize: 14,
        textColor: COLORS.titleText,
        height: 26,
        alignVertical: "center",
        columnSpan: 4,
      },
    ],
    [
      {
        type: String,
        value: `Diekspor pada ${todayLabel}`,
        fontStyle: "italic",
        fontSize: 10,
        textColor: COLORS.mutedText,
        height: 20,
        alignVertical: "center",
        columnSpan: 4,
      },
    ],
    [],
    [
      makeHeaderCell("No", "center"),
      makeHeaderCell("Bulan", "left"),
      makeHeaderCell("Kategori", "left"),
      makeHeaderCell("Batas Anggaran", "right"),
    ],
  ];

  sortedBudgets.forEach((budget, index) => {
    const bg = index % 2 === 1 ? COLORS.zebraBg : COLORS.whiteBg;
    const baseStyle = {
      backgroundColor: bg,
      borderColor: COLORS.border,
      borderStyle: "thin" as const,
      alignVertical: "center" as const,
      height: 22,
    };

    budgetRows.push([
      {
        ...baseStyle,
        type: Number,
        value: index + 1,
        align: "center",
        textColor: COLORS.mutedText,
      },
      {
        ...baseStyle,
        type: String,
        value: formatMonthLabel(budget.month),
        textColor: COLORS.titleText,
      },
      {
        ...baseStyle,
        type: String,
        value: categoryMap.get(budget.category_id) ?? "Kategori",
        textColor: COLORS.titleText,
      },
      {
        ...baseStyle,
        type: Number,
        value: budget.amount,
        format: IDR_FORMAT,
        align: "right",
        fontWeight: "bold",
        textColor: COLORS.titleText,
      },
    ]);
  });

  const sheets: Sheet<File | Blob | ArrayBuffer>[] = [
    {
      sheet: "Transaksi",
      data: txRows,
      stickyRowsCount: txHeaderRowIndex,
      autoFilter: hasTxRows
        ? {
            // Hanya kolom B (Bulan), C (Tipe), dan D (Dompet Asal) yang diberi filter
            from: { row: txHeaderRowIndex, column: 2 },
            to: { row: txLastDataRow, column: 4 },
          }
        : undefined,
      columns: [
        { width: 6 }, // A: No
        { width: 18 }, // B: Bulan (Filter)
        { width: 15 }, // C: Tipe (Filter)
        { width: 19 }, // D: Dompet Asal (Filter)
        { width: 14 }, // E: Tanggal
        { width: 24 }, // F: Kategori
        { width: 18 }, // G: Dompet Tujuan
        { width: 20 }, // H: Pemasukan
        { width: 20 }, // I: Pengeluaran
        { width: 20 }, // J: Transfer
        { width: 42 }, // K: Catatan
        { width: 24 }, // L: Sumber
      ],
    },
    {
      sheet: "Dompet",
      data: walletRows,
      stickyRowsCount: 4,
      columns: [
        { width: 6 },
        { width: 24 },
        { width: 18 },
        { width: 14 },
        { width: 22 },
      ],
    },
    {
      sheet: "Anggaran",
      data: budgetRows,
      stickyRowsCount: 4,
      autoFilter:
        sortedBudgets.length > 0
          ? {
              // Hanya kolom B (Bulan) yang diberi filter
              from: { row: 4, column: 2 },
              to: { row: 4 + sortedBudgets.length, column: 2 },
            }
          : undefined,
      columns: [
        { width: 6 },
        { width: 20 },
        { width: 26 },
        { width: 22 },
      ],
    },
  ];

  await writeXlsxFile(sheets, {
    fontFamily: "Calibri",
    fontSize: 11,
  }).toFile(filename);

  return filename;
}
