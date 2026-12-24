import { z } from "zod";

const hexColorRegex = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/;
const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;
const monthKeyRegex = /^\d{4}-(0[1-9]|1[0-2])$/;

export const walletSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama dompet wajib diisi.")
    .max(50, "Nama dompet maksimal 50 karakter."),
  type: z.enum(["cash", "bank", "ewallet"], {
    message: "Pilih tipe dompet yang valid.",
  }),
  balance: z
    .number({ message: "Saldo harus berupa angka." })
    .int("Saldo harus bilangan bulat Rupiah.")
    .min(-1_000_000_000_000, "Nominal saldo terlalu kecil.")
    .max(1_000_000_000_000, "Nominal saldo terlalu besar."),
  color: z.string().regex(hexColorRegex, "Format warna tidak valid."),
  icon: z.string().trim().min(1, "Pilih ikon untuk dompet."),
});

export type WalletFormValues = z.infer<typeof walletSchema>;

export const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Nama kategori wajib diisi.")
    .max(40, "Nama kategori maksimal 40 karakter."),
  type: z.enum(["income", "expense"], {
    message: "Pilih tipe kategori (Pemasukan atau Pengeluaran).",
  }),
  color: z.string().regex(hexColorRegex, "Format warna tidak valid."),
  icon: z.string().trim().min(1, "Pilih ikon untuk kategori."),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export const transactionSchema = z
  .object({
    type: z.enum(["income", "expense", "transfer"], {
      message: "Pilih tipe transaksi yang valid.",
    }),
    amount: z
      .number({ message: "Nominal harus berupa angka." })
      .int("Nominal harus bilangan bulat Rupiah.")
      .positive("Nominal transaksi harus lebih dari Rp 0.")
      .max(1_000_000_000_000, "Nominal transaksi terlalu besar."),
    wallet_id: z.string().trim().min(1, "Pilih dompet terlebih dahulu."),
    to_wallet_id: z.string().trim().nullable().optional(),
    category_id: z.string().trim().nullable().optional(),
    date: z
      .string()
      .regex(isoDateRegex, "Format tanggal harus YYYY-MM-DD."),
    note: z
      .string()
      .trim()
      .max(250, "Catatan maksimal 250 karakter.")
      .nullable()
      .optional(),
  })
  .superRefine((data, ctx) => {
    if (data.type === "transfer") {
      if (!data.to_wallet_id) {
        ctx.addIssue({
          code: "custom",
          path: ["to_wallet_id"],
          message: "Pilih dompet tujuan untuk transfer.",
        });
      } else if (data.to_wallet_id === data.wallet_id) {
        ctx.addIssue({
          code: "custom",
          path: ["to_wallet_id"],
          message: "Dompet asal dan tujuan tidak boleh sama.",
        });
      }
    } else if (!data.category_id) {
      ctx.addIssue({
        code: "custom",
        path: ["category_id"],
        message: "Pilih kategori untuk transaksi ini.",
      });
    }
  });

export type TransactionFormValues = z.infer<typeof transactionSchema>;

export const budgetSchema = z.object({
  category_id: z.string().trim().min(1, "Pilih kategori pengeluaran."),
  month: z
    .string()
    .regex(monthKeyRegex, "Format bulan harus YYYY-MM."),
  amount: z
    .number({ message: "Nominal anggaran harus berupa angka." })
    .int("Nominal anggaran harus bilangan bulat Rupiah.")
    .positive("Nominal anggaran harus lebih dari Rp 0.")
    .max(1_000_000_000_000, "Nominal anggaran terlalu besar."),
});

export type BudgetFormValues = z.infer<typeof budgetSchema>;

export const recurringScheduleSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Judul jadwal wajib diisi.")
    .max(80, "Judul jadwal maksimal 80 karakter."),
  type: z.enum(["income", "expense"], {
    message: "Pilih tipe transaksi rutin.",
  }),
  amount: z
    .number({ message: "Nominal harus berupa angka." })
    .int("Nominal harus bilangan bulat Rupiah.")
    .positive("Nominal harus lebih dari Rp 0.")
    .max(1_000_000_000_000, "Nominal terlalu besar."),
  wallet_id: z.string().trim().min(1, "Pilih dompet."),
  category_id: z.string().trim().min(1, "Pilih kategori."),
  frequency: z.enum(["daily", "weekly", "monthly", "yearly"], {
    message: "Pilih frekuensi pengulangan.",
  }),
  next_due_date: z
    .string()
    .regex(isoDateRegex, "Format tanggal jatuh tempo harus YYYY-MM-DD."),
  note: z
    .string()
    .trim()
    .max(250, "Catatan maksimal 250 karakter.")
    .nullable()
    .optional(),
  is_active: z.boolean().default(true),
});

export type RecurringScheduleFormValues = z.infer<
  typeof recurringScheduleSchema
>;
