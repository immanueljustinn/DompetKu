"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowDownLeft,
  ArrowUpRight,
  BellRing,
  CalendarClock,
  Check,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AnimatePresence, motion } from "motion/react";

import {
  SlidingPill,
  WARM_EASE,
} from "@/components/motion/motion-primitives";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { FinanceIcon } from "@/components/categories/category-icon";
import { useFinance } from "@/components/providers/finance-provider";
import { RecurringFormDialog } from "@/components/recurring/recurring-form-dialog";
import { ConfirmActionDialog } from "@/components/shared/confirm-action-dialog";
import { useFormatRupiah } from "@/components/shared/use-balance-visibility";
import { useTodayISO } from "@/components/shared/use-current-month";
import { RECURRING_FREQUENCY_LABELS } from "@/lib/constants";
import {
  advanceRecurringDate,
  formatDateShort,
  formatRupiah as formatRupiahRaw,
  getDueDateMeta,
} from "@/lib/format";
import { cn } from "@/lib/utils";
import type {
  Category,
  CategoryType,
  RecurringSchedule,
  Wallet,
} from "@/types/finance";

type StatusFilter = "all" | "active" | "inactive";
type TypeFilter = "all" | CategoryType;

const STATUS_FILTER_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "active", label: "Aktif" },
  { value: "inactive", label: "Nonaktif" },
];

const TYPE_FILTER_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "Semua Tipe" },
  { value: "expense", label: "Pengeluaran" },
  { value: "income", label: "Pemasukan" },
];

export function RecurringSkeleton() {
  return (
    <div
      className="flex flex-col gap-6"
      aria-busy="true"
      aria-label="Memuat jadwal transaksi berulang"
    >
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
      <Skeleton className="h-44 w-full rounded-2xl" />
      <Skeleton className="h-52 w-full rounded-2xl" />
    </div>
  );
}

export function RecurringView() {
  const {
    recurringSchedules,
    wallets,
    categories,
    isLoading,
    error,
    confirmRecurringSchedule,
    skipRecurringSchedule,
    updateRecurringSchedule,
    deleteRecurringSchedule,
  } = useFinance();

  const todayISO = useTodayISO();
  const { formatAmount: formatRupiah } = useFormatRupiah();

  const [statusFilter, setStatusFilter] = React.useState<StatusFilter>("all");
  const [typeFilter, setTypeFilter] = React.useState<TypeFilter>("all");
  const [filterSheetOpen, setFilterSheetOpen] = React.useState(false);

  const activeFilterCount =
    (statusFilter !== "all" ? 1 : 0) + (typeFilter !== "all" ? 1 : 0);
  const activeStatusLabel =
    STATUS_FILTER_OPTIONS.find((opt) => opt.value === statusFilter)?.label ?? "";
  const activeTypeLabel =
    TYPE_FILTER_OPTIONS.find((opt) => opt.value === typeFilter)?.label ?? "";

  const handleResetFilters = () => {
    setStatusFilter("all");
    setTypeFilter("all");
  };

  const [formOpen, setFormOpen] = React.useState(false);
  const [editingSchedule, setEditingSchedule] =
    React.useState<RecurringSchedule | null>(null);

  const [confirmDeleteItem, setConfirmDeleteItem] =
    React.useState<RecurringSchedule | null>(null);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const [confirmSkipItem, setConfirmSkipItem] =
    React.useState<RecurringSchedule | null>(null);

  const [actionBusy, setActionBusy] = React.useState<{
    id: string;
    kind: "confirm" | "skip" | "toggle";
  } | null>(null);

  const walletMap = React.useMemo(() => {
    const map = new Map<string, Wallet>();
    for (const w of wallets) map.set(w.id, w);
    return map;
  }, [wallets]);

  const categoryMap = React.useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  // Jadwal aktif yang sudah jatuh tempo (next_due_date <= hari ini)
  const dueSchedules = React.useMemo(() => {
    if (!todayISO) return [];
    return recurringSchedules
      .filter((s) => s.is_active && s.next_due_date <= todayISO)
      .sort((a, b) => a.next_due_date.localeCompare(b.next_due_date));
  }, [recurringSchedules, todayISO]);

  // Ringkasan KPI
  const stats = React.useMemo(() => {
    let activeCount = 0;
    let activeIncome = 0;
    let activeExpense = 0;

    for (const s of recurringSchedules) {
      if (!s.is_active) continue;
      activeCount += 1;
      if (s.type === "income") activeIncome += 1;
      else activeExpense += 1;
    }

    return {
      totalCount: recurringSchedules.length,
      activeCount,
      dueCount: dueSchedules.length,
      activeIncome,
      activeExpense,
    };
  }, [recurringSchedules, dueSchedules.length]);

  // Filter daftar semua jadwal
  const filteredSchedules = React.useMemo(() => {
    return recurringSchedules
      .filter((s) => {
        if (statusFilter === "active" && !s.is_active) return false;
        if (statusFilter === "inactive" && s.is_active) return false;
        if (typeFilter !== "all" && s.type !== typeFilter) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
        return a.next_due_date.localeCompare(b.next_due_date);
      });
  }, [recurringSchedules, statusFilter, typeFilter]);

  const handleOpenCreate = () => {
    setEditingSchedule(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (schedule: RecurringSchedule) => {
    setEditingSchedule(schedule);
    setFormOpen(true);
  };

  const handleConfirmDue = async (schedule: RecurringSchedule) => {
    if (actionBusy) return;
    const wallet = walletMap.get(schedule.wallet_id);
    const willGoNegative =
      schedule.type === "expense" &&
      wallet !== undefined &&
      wallet.balance < schedule.amount;

    setActionBusy({ id: schedule.id, kind: "confirm" });
    try {
      const { schedule: updated } = await confirmRecurringSchedule(schedule.id);
      if (willGoNegative && wallet) {
        toast.warning(`"${schedule.title}" dicatat dengan saldo minus.`, {
          description: `Saldo ${wallet.name} menjadi ${formatRupiah(
            wallet.balance - schedule.amount
          )}. Jadwal berikutnya: ${formatDateShort(updated.next_due_date)}.`,
        });
      } else {
        toast.success(`"${schedule.title}" berhasil dicatat.`, {
          description: `Jadwal berikutnya: ${formatDateShort(updated.next_due_date)}.`,
        });
      }
    } catch (err) {
      toast.error(
        err instanceof Error
          ? err.message
          : "Gagal mengonfirmasi jadwal rutin."
      );
    } finally {
      setActionBusy(null);
    }
  };

  const handleConfirmSkip = async () => {
    if (!confirmSkipItem || actionBusy) return;
    const schedule = confirmSkipItem;
    setActionBusy({ id: schedule.id, kind: "skip" });
    try {
      const updated = await skipRecurringSchedule(schedule.id);
      toast.success(`Siklus "${schedule.title}" dilewati.`, {
        description: `Jadwal berikutnya: ${formatDateShort(updated.next_due_date)}.`,
      });
      setConfirmSkipItem(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal melewati siklus jadwal."
      );
    } finally {
      setActionBusy(null);
    }
  };

  const handleToggleActive = async (
    schedule: RecurringSchedule,
    nextActive: boolean
  ) => {
    if (actionBusy) return;
    setActionBusy({ id: schedule.id, kind: "toggle" });
    try {
      await updateRecurringSchedule(schedule.id, { is_active: nextActive });
      toast.success(
        nextActive
          ? `Jadwal "${schedule.title}" diaktifkan.`
          : `Jadwal "${schedule.title}" dinonaktifkan.`
      );
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal mengubah status jadwal."
      );
    } finally {
      setActionBusy(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteItem) return;
    setIsDeleting(true);
    try {
      await deleteRecurringSchedule(confirmDeleteItem.id);
      toast.success(`Jadwal "${confirmDeleteItem.title}" berhasil dihapus.`);
      setConfirmDeleteItem(null);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menghapus jadwal rutin."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground">
            Jadwal Rutin
          </h1>
          <p className="text-sm text-muted-foreground">
            Pengingat tagihan dan pemasukan berkala — transaksi baru dicatat
            setelah Anda mengonfirmasinya.
          </p>
        </div>

        <Button
          type="button"
          onClick={handleOpenCreate}
          disabled={isLoading}
          className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-5 shrink-0 self-start sm:self-auto cursor-pointer"
        >
          <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
          <span>Tambah Jadwal</span>
        </Button>
      </header>

      {error && (
        <div
          role="alert"
          className="rounded-2xl border border-danger/30 bg-danger-container/60 px-4 py-3 text-sm text-on-danger-container"
        >
          {error}
        </div>
      )}

      {isLoading || !todayISO ? (
        <RecurringSkeleton />
      ) : (
        <>
          {/* Ringkasan KPI Strip Kompak Mobile (< sm) */}
          <section
            aria-label="Ringkasan jadwal rutin mobile"
            className="sm:hidden rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low px-3 py-3 grid grid-cols-3 divide-x divide-outline-variant/70"
          >
            <div className="pr-2 flex flex-col items-center text-center gap-0.5 min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground truncate">
                Jatuh Tempo
              </span>
              <span
                className={cn(
                  "font-display text-xl font-bold tabular-nums",
                  stats.dueCount > 0 ? "text-warning" : "text-foreground"
                )}
              >
                {stats.dueCount}
              </span>
            </div>
            <div className="px-2 flex flex-col items-center text-center gap-0.5 min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground truncate">
                Aktif
              </span>
              <span className="font-display text-xl font-bold text-foreground tabular-nums">
                {stats.activeCount}
                <span className="text-xs font-medium text-muted-foreground">
                  /{stats.totalCount}
                </span>
              </span>
            </div>
            <div className="pl-2 flex flex-col items-center text-center gap-0.5 min-w-0">
              <span className="text-[11px] font-medium text-muted-foreground truncate">
                Rincian
              </span>
              <span className="font-mono text-xs font-semibold tabular-nums mt-1">
                <span className="text-income">+{stats.activeIncome}</span>
                <span className="text-muted-foreground"> / </span>
                <span className="text-danger">-{stats.activeExpense}</span>
              </span>
            </div>
          </section>

          {/* Ringkasan 3 KPI Tablet & Desktop (>= sm) */}
          <section
            aria-label="Ringkasan jadwal rutin"
            className="hidden sm:grid sm:grid-cols-3 gap-3.5"
          >
            <div
              className={cn(
                "rounded-2xl border p-4 sm:p-5 flex items-center gap-3.5",
                stats.dueCount > 0
                  ? "border-warning/40 bg-warning-container/45 dark:bg-warning-container/30"
                  : "border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low"
              )}
            >
              <span
                className={cn(
                  "flex size-10 shrink-0 items-center justify-center rounded-xl",
                  stats.dueCount > 0
                    ? "bg-warning-container text-on-warning-container"
                    : "bg-income-container text-on-income-container"
                )}
              >
                {stats.dueCount > 0 ? (
                  <BellRing className="size-5" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="size-5" strokeWidth={1.75} aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Perlu Konfirmasi
                </p>
                <p className="font-display text-2xl font-bold text-foreground tabular-nums">
                  {stats.dueCount}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 sm:p-5 flex items-center gap-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-container/15 text-primary">
                <Repeat className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Jadwal Aktif
                </p>
                <p className="font-display text-2xl font-bold text-foreground tabular-nums">
                  {stats.activeCount}
                  <span className="text-sm font-medium text-muted-foreground">
                    {" "}
                    / {stats.totalCount}
                  </span>
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 sm:p-5 flex items-center gap-3.5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-tertiary-container/20 text-tertiary">
                <CalendarClock className="size-5" strokeWidth={1.75} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">
                  Rincian Aktif
                </p>
                <p className="text-sm font-semibold text-foreground tabular-nums">
                  <span className="text-income">{stats.activeIncome}</span>{" "}
                  pemasukan •{" "}
                  <span className="text-danger">{stats.activeExpense}</span>{" "}
                  pengeluaran
                </p>
              </div>
            </div>
          </section>

          {/* Bagian "Perlu Konfirmasi" */}
          <AnimatePresence initial={false}>
          {dueSchedules.length > 0 && (
            <motion.section
              key="recurring-due-section"
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.24, ease: WARM_EASE }}
              aria-label="Jadwal perlu konfirmasi"
              className="rounded-2xl border border-warning/40 bg-warning-container/25 dark:bg-warning-container/15 p-4 sm:p-5 flex flex-col gap-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="flex size-8 items-center justify-center rounded-lg bg-warning-container text-on-warning-container">
                    <BellRing
                      className="size-4"
                      strokeWidth={1.85}
                      aria-hidden="true"
                    />
                  </span>
                  <div>
                    <h2 className="font-display text-base sm:text-lg font-semibold text-foreground">
                      Perlu Konfirmasi ({dueSchedules.length})
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Konfirmasi untuk mencatat sebagai transaksi hari ini, atau
                      lewati untuk maju ke siklus berikutnya.
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <AnimatePresence mode="popLayout" initial={false}>
                {dueSchedules.map((schedule) => {
                  const category = categoryMap.get(schedule.category_id);
                  const wallet = walletMap.get(schedule.wallet_id);
                  const dueMeta = getDueDateMeta(schedule.next_due_date, todayISO);
                  const isIncome = schedule.type === "income";
                  const isBusy = actionBusy?.id === schedule.id;
                  const isConfirming = isBusy && actionBusy?.kind === "confirm";
                  const isSkipping = isBusy && actionBusy?.kind === "skip";

                  const willGoNegative =
                    !isIncome &&
                    wallet !== undefined &&
                    wallet.balance < schedule.amount;

                  return (
                    <motion.article
                      key={schedule.id}
                      layout
                      initial={{ opacity: 0, scale: 0.98 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95, y: -6 }}
                      transition={{ duration: 0.22, ease: WARM_EASE }}
                      className="rounded-xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                    >
                      <div className="flex items-start gap-3 min-w-0 flex-1">
                        <span
                          className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white mt-0.5"
                          style={{
                            backgroundColor: category?.color ?? "#6E655F",
                          }}
                        >
                          <FinanceIcon
                            name={category?.icon ?? "repeat"}
                            className="size-5"
                            aria-hidden="true"
                          />
                        </span>
                        <div className="min-w-0 flex-1 flex flex-col gap-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-display text-base font-semibold text-foreground">
                              {schedule.title}
                            </h3>
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                dueMeta.isOverdue
                                  ? "bg-danger-container text-on-danger-container"
                                  : "bg-warning-container text-on-warning-container"
                              )}
                            >
                              {dueMeta.label}
                            </span>
                            <span
                              className={cn(
                                "inline-flex items-center gap-0.5 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                isIncome
                                  ? "bg-income-container/70 text-on-income-container"
                                  : "bg-surface-container text-muted-foreground"
                              )}
                            >
                              {isIncome ? (
                                <ArrowDownLeft className="size-3" strokeWidth={2} />
                              ) : (
                                <ArrowUpRight className="size-3" strokeWidth={2} />
                              )}
                              {isIncome ? "Pemasukan" : "Pengeluaran"}
                            </span>
                          </div>

                          <p className="text-xs text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span>{wallet?.name ?? "Dompet"}</span>
                            <span>•</span>
                            <span>{category?.name ?? "Kategori"}</span>
                            <span>•</span>
                            <span>
                              {RECURRING_FREQUENCY_LABELS[schedule.frequency]}
                            </span>
                            <span>•</span>
                            <span className="font-mono">
                              Jatuh tempo {formatDateShort(schedule.next_due_date)}
                            </span>
                          </p>

                          {schedule.note && (
                            <p className="text-xs text-muted-foreground/90 italic">
                              {schedule.note}
                            </p>
                          )}

                          {willGoNegative && wallet && (
                            <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium text-warning">
                              <AlertTriangle
                                className="size-3.5 shrink-0"
                                strokeWidth={1.85}
                                aria-hidden="true"
                              />
                              <span>
                                Saldo {wallet.name} kurang (tersedia{" "}
                                <span className="font-mono tabular-nums">
                                  {formatRupiah(wallet.balance)}
                                </span>
                                ). Saldo akan menjadi minus jika dikonfirmasi.
                              </span>
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0 pt-3 border-t border-outline-variant/60 lg:pt-0 lg:border-t-0">
                        <p
                          className={cn(
                            "font-mono text-lg font-semibold tabular-nums lg:text-right",
                            isIncome ? "text-income" : "text-danger"
                          )}
                        >
                          {isIncome ? "+" : "-"}
                          {formatRupiah(schedule.amount)}
                        </p>

                        <div className="flex items-center gap-2 w-full sm:w-auto">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={Boolean(actionBusy)}
                            onClick={() => setConfirmSkipItem(schedule)}
                            className="flex-1 sm:flex-initial rounded-full border-outline-variant h-10 sm:h-9 px-3.5 text-xs font-semibold cursor-pointer"
                          >
                            {isSkipping ? (
                              <Loader2
                                className="size-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <SkipForward
                                className="size-3.5"
                                strokeWidth={1.75}
                                aria-hidden="true"
                              />
                            )}
                            <span>Lewati</span>
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            disabled={Boolean(actionBusy)}
                            onClick={() => void handleConfirmDue(schedule)}
                            className="flex-1 sm:flex-initial rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 sm:h-9 px-4 text-xs font-semibold cursor-pointer"
                          >
                            {isConfirming ? (
                              <Loader2
                                className="size-3.5 animate-spin"
                                aria-hidden="true"
                              />
                            ) : (
                              <Check
                                className="size-3.5"
                                strokeWidth={2.25}
                                aria-hidden="true"
                              />
                            )}
                            <span>Konfirmasi &amp; Catat</span>
                          </Button>
                        </div>
                      </div>
                    </motion.article>
                  );
                })}
                </AnimatePresence>
              </div>
            </motion.section>
          )}
          </AnimatePresence>

          {/* Daftar Semua Jadwal */}
          <section
            aria-label="Semua jadwal rutin"
            className="flex flex-col gap-3.5 sm:gap-4"
          >
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center justify-between sm:gap-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-foreground">
                  Semua Jadwal ({filteredSchedules.length})
                </h2>

                {/* Tombol Filter Bottom Sheet (Mobile < sm) */}
                <button
                  type="button"
                  onClick={() => setFilterSheetOpen(true)}
                  aria-expanded={filterSheetOpen}
                  aria-controls="mobile-recurring-filter-sheet"
                  className={cn(
                    "sm:hidden inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full border px-3.5 text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    activeFilterCount > 0
                      ? "border-primary/40 bg-primary/10 text-primary dark:bg-primary/20"
                      : "border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low text-foreground hover:bg-surface-container-high"
                  )}
                >
                  <SlidersHorizontal
                    className="size-3.5 shrink-0"
                    strokeWidth={1.85}
                    aria-hidden="true"
                  />
                  <span>Filter</span>
                  {activeFilterCount > 0 && (
                    <span className="inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-primary text-primary-foreground px-1 font-mono text-[11px] font-semibold tabular-nums leading-none">
                      {activeFilterCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Chip Filter Aktif Mobile (< sm) */}
              {activeFilterCount > 0 && (
                <div className="flex sm:hidden flex-wrap items-center gap-1.5">
                  {statusFilter !== "all" && (
                    <button
                      type="button"
                      onClick={() => setStatusFilter("all")}
                      aria-label={`Hapus filter status ${activeStatusLabel}`}
                      className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary cursor-pointer"
                    >
                      <span>Status: {activeStatusLabel}</span>
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  )}

                  {typeFilter !== "all" && (
                    <button
                      type="button"
                      onClick={() => setTypeFilter("all")}
                      aria-label={`Hapus filter tipe ${activeTypeLabel}`}
                      className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary cursor-pointer"
                    >
                      <span>{activeTypeLabel}</span>
                      <X className="size-3" aria-hidden="true" />
                    </button>
                  )}

                  {activeFilterCount > 1 && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11px] font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                    >
                      <RotateCcw className="size-3" aria-hidden="true" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
              )}

              {/* Filter Pill Inline (Tablet & Desktop >= sm) */}
              <div className="hidden sm:flex flex-wrap items-center gap-2">
                <div
                  role="group"
                  aria-label="Filter status jadwal"
                  className="inline-flex items-center rounded-full border border-outline-variant bg-surface-container-low p-0.5"
                >
                  {STATUS_FILTER_OPTIONS.map((opt) => {
                    const active = statusFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setStatusFilter(opt.value)}
                        className={cn(
                          "relative rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                          active
                            ? "text-primary-foreground"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {active && (
                          <SlidingPill
                            layoutId="recurring-status-filter"
                            className="bg-primary"
                          />
                        )}
                        <span className="relative z-10">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div
                  role="group"
                  aria-label="Filter tipe jadwal"
                  className="inline-flex items-center rounded-full border border-outline-variant bg-surface-container-low p-0.5"
                >
                  {TYPE_FILTER_OPTIONS.map((opt) => {
                    const active = typeFilter === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setTypeFilter(opt.value)}
                        className={cn(
                          "relative rounded-full px-3 py-1 text-xs font-semibold transition-colors cursor-pointer",
                          active
                            ? "text-on-primary-container"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {active && (
                          <SlidingPill
                            layoutId="recurring-type-filter"
                            className="bg-primary-container"
                          />
                        )}
                        <span className="relative z-10">{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {recurringSchedules.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-low/60 px-6 py-12 flex flex-col items-center text-center gap-4">
                <span className="flex size-14 items-center justify-center rounded-2xl bg-primary-container/15 text-primary">
                  <Repeat className="size-7" strokeWidth={1.6} aria-hidden="true" />
                </span>
                <div className="space-y-1 max-w-md">
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    Belum ada jadwal transaksi rutin
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Tambahkan pengingat untuk tagihan rutin seperti sewa kos,
                    internet, langganan, atau gaji bulanan agar tidak terlewat.
                  </p>
                </div>
                <Button
                  type="button"
                  onClick={handleOpenCreate}
                  className="rounded-full bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-5 cursor-pointer"
                >
                  <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                  <span>Tambah Jadwal</span>
                </Button>
              </div>
            ) : filteredSchedules.length === 0 ? (
              <div className="rounded-2xl border border-outline-variant bg-surface-container-low/60 px-6 py-10 text-center flex flex-col items-center gap-2">
                <p className="text-sm font-medium text-foreground">
                  Tidak ada jadwal yang cocok dengan filter ini.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setStatusFilter("all");
                    setTypeFilter("all");
                  }}
                  className="rounded-full border-outline-variant mt-1 cursor-pointer"
                >
                  Reset Filter
                </Button>
              </div>
            ) : (
              <div className="motion-stagger grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredSchedules.map((schedule) => {
                  const category = categoryMap.get(schedule.category_id);
                  const wallet = walletMap.get(schedule.wallet_id);
                  const dueMeta = getDueDateMeta(schedule.next_due_date, todayISO);
                  const isIncome = schedule.type === "income";
                  const isToggling =
                    actionBusy?.id === schedule.id &&
                    actionBusy?.kind === "toggle";

                  return (
                    <article
                      key={schedule.id}
                      className={cn(
                        "card-lift rounded-2xl border border-outline-variant bg-surface-container-lowest dark:bg-surface-container-low p-5 flex flex-col gap-4 transition-opacity",
                        !schedule.is_active && "opacity-75"
                      )}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="flex size-10 shrink-0 items-center justify-center rounded-xl text-white"
                            style={{
                              backgroundColor: category?.color ?? "#6E655F",
                            }}
                          >
                            <FinanceIcon
                              name={category?.icon ?? "repeat"}
                              className="size-5"
                              aria-hidden="true"
                            />
                          </span>
                          <div className="min-w-0">
                            <h3 className="truncate font-display text-base font-semibold text-foreground">
                              {schedule.title}
                            </h3>
                            <p className="text-xs text-muted-foreground truncate">
                              {category?.name ?? "Kategori"} •{" "}
                              {wallet?.name ?? "Dompet"}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <Switch
                            aria-label={`Aktifkan jadwal ${schedule.title}`}
                            checked={schedule.is_active}
                            disabled={isToggling}
                            onCheckedChange={(checked) =>
                              void handleToggleActive(schedule, Boolean(checked))
                            }
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p
                          className={cn(
                            "font-mono text-lg font-semibold tabular-nums",
                            isIncome ? "text-income" : "text-danger"
                          )}
                        >
                          {isIncome ? "+" : "-"}
                          {formatRupiah(schedule.amount)}
                        </p>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <Badge
                            variant="outline"
                            className="border-outline-variant text-[11px] font-medium"
                          >
                            {RECURRING_FREQUENCY_LABELS[schedule.frequency]}
                          </Badge>

                          {!schedule.is_active ? (
                            <Badge
                              variant="outline"
                              className="border-outline-variant text-[11px] text-muted-foreground"
                            >
                              Nonaktif
                            </Badge>
                          ) : dueMeta.isDue ? (
                            <span
                              className={cn(
                                "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold",
                                dueMeta.isOverdue
                                  ? "bg-danger-container text-on-danger-container"
                                  : "bg-warning-container text-on-warning-container"
                              )}
                            >
                              {dueMeta.label}
                            </span>
                          ) : (
                            <span className="inline-flex items-center rounded-full bg-surface-container px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                              {dueMeta.label}
                            </span>
                          )}
                        </div>
                      </div>

                      {schedule.note && (
                        <p className="text-xs text-muted-foreground line-clamp-2">
                          {schedule.note}
                        </p>
                      )}

                      <div className="mt-auto pt-3 border-t border-outline-variant/70 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                          <CalendarClock
                            className="size-3.5 shrink-0"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span className="font-mono">
                            {formatDateShort(schedule.next_due_date)}
                          </span>
                        </span>

                        <div className="flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => handleOpenEdit(schedule)}
                            className="rounded-full border-outline-variant h-9 sm:h-8 px-3 text-xs cursor-pointer"
                          >
                            <Pencil
                              className="size-3.5"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <span>Edit</span>
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setConfirmDeleteItem(schedule)}
                            aria-label={`Hapus jadwal ${schedule.title}`}
                            className="rounded-full h-9 sm:h-8 px-3 text-xs text-danger hover:bg-danger-container/60 hover:text-on-danger-container cursor-pointer"
                          >
                            <Trash2
                              className="size-3.5"
                              strokeWidth={1.75}
                              aria-hidden="true"
                            />
                            <span>Hapus</span>
                          </Button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* Bottom Sheet Filter Jadwal Mobile (< sm) */}
      <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
        <SheetContent
          id="mobile-recurring-filter-sheet"
          side="bottom"
          showCloseButton={true}
          className="rounded-t-2xl border-t border-outline-variant bg-card dark:bg-surface-container-high px-4 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom))] max-h-[85dvh] overflow-y-auto gap-4"
        >
          <div className="mx-auto h-1 w-10 rounded-full bg-outline-variant/80" />
          <SheetHeader className="p-0 text-left pr-8">
            <SheetTitle className="font-display text-base font-semibold text-foreground">
              Filter Jadwal Rutin
            </SheetTitle>
            <SheetDescription className="text-xs text-muted-foreground">
              Saring daftar jadwal berdasarkan status aktif atau tipe transaksi.
            </SheetDescription>
          </SheetHeader>

          <div className="flex flex-col gap-4">
            {/* Status Jadwal */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-foreground">
                Status Jadwal
              </span>
              <div
                role="group"
                aria-label="Filter status jadwal mobile"
                className="flex flex-wrap items-center gap-2"
              >
                {STATUS_FILTER_OPTIONS.map((opt) => {
                  const isActive = statusFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setStatusFilter(opt.value)}
                      className={cn(
                        "rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                        isActive
                          ? "border-primary/40 bg-primary text-primary-foreground"
                          : "border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-muted-foreground hover:bg-surface-container-high hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tipe Jadwal */}
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-foreground">
                Tipe Transaksi
              </span>
              <div
                role="group"
                aria-label="Filter tipe jadwal mobile"
                className="flex flex-wrap items-center gap-2"
              >
                {TYPE_FILTER_OPTIONS.map((opt) => {
                  const isActive = typeFilter === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setTypeFilter(opt.value)}
                      className={cn(
                        "rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer",
                        isActive
                          ? "border-primary/40 bg-primary text-primary-foreground"
                          : "border-outline-variant bg-surface-container-lowest dark:bg-surface-container text-muted-foreground hover:bg-surface-container-high hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Footer Aksi Filter */}
            <div className="flex items-center gap-2.5 pt-2 border-t border-outline-variant/80">
              {activeFilterCount > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleResetFilters}
                  className="h-10 rounded-full border-outline-variant px-4 text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw
                    className="size-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  <span>Reset</span>
                </Button>
              )}
              <Button
                type="button"
                onClick={() => setFilterSheetOpen(false)}
                className="flex-1 h-10 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 text-sm font-semibold cursor-pointer"
              >
                Tampilkan {filteredSchedules.length} Jadwal
              </Button>
            </div>
          </div>
        </SheetContent>
      </Sheet>

      {/* Dialog Tambah / Edit Jadwal Rutin */}
      <RecurringFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        schedule={editingSchedule}
      />

      {/* Dialog Konfirmasi Lewati Siklus (tanpa tombol X sesuai AGENTS.md) */}
      <ConfirmActionDialog
        open={Boolean(confirmSkipItem)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setConfirmSkipItem(null);
        }}
        variant="warning"
        icon={<SkipForward className="size-5" strokeWidth={1.75} />}
        title="Lewati Siklus Ini?"
        description={
          confirmSkipItem ? (
            <>
              Jadwal{" "}
              <span className="font-semibold text-foreground">
                {confirmSkipItem.title}
              </span>{" "}
              ({formatRupiahRaw(confirmSkipItem.amount)}) akan dimajukan dari{" "}
              <span className="font-mono font-semibold text-foreground">
                {formatDateShort(confirmSkipItem.next_due_date)}
              </span>{" "}
              ke{" "}
              <span className="font-mono font-semibold text-foreground">
                {formatDateShort(
                  advanceRecurringDate(
                    confirmSkipItem.next_due_date,
                    confirmSkipItem.frequency
                  )
                )}
              </span>{" "}
              tanpa mencatat transaksi. Tindakan ini tidak dapat dibatalkan
              otomatis.
            </>
          ) : (
            ""
          )
        }
        confirmLabel="Ya, Lewati"
        isLoading={
          actionBusy?.id === confirmSkipItem?.id &&
          actionBusy?.kind === "skip"
        }
        onConfirm={handleConfirmSkip}
      />

      {/* Dialog Konfirmasi Hapus Jadwal (tanpa tombol X sesuai AGENTS.md) */}
      <ConfirmActionDialog
        open={Boolean(confirmDeleteItem)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setConfirmDeleteItem(null);
        }}
        title="Hapus Jadwal Rutin?"
        description={
          confirmDeleteItem ? (
            <>
              Jadwal{" "}
              <span className="font-semibold text-foreground">
                {confirmDeleteItem.title}
              </span>{" "}
              ({formatRupiahRaw(confirmDeleteItem.amount)} •{" "}
              {RECURRING_FREQUENCY_LABELS[confirmDeleteItem.frequency]}) akan
              dihapus. Transaksi yang sebelumnya sudah tercatat tetap aman.
            </>
          ) : (
            ""
          )
        }
        confirmLabel="Hapus"
        isLoading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
