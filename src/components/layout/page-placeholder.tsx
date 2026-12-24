"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Sparkles } from "lucide-react";
import { useTransactionModal } from "@/components/layout/transaction-modal-context";

interface PagePlaceholderProps {
  title: string;
  description: string;
  phaseLabel: string;
  highlights: string[];
}

export function PagePlaceholder({
  title,
  description,
  phaseLabel,
  highlights,
}: PagePlaceholderProps) {
  const { openTransactionModal } = useTransactionModal();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-secondary-container text-on-secondary-container px-3 py-1 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            {phaseLabel}
          </span>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight text-foreground pt-1">
            {title}
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            {description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => openTransactionModal()}
          className="inline-flex items-center gap-2 rounded-full bg-primary text-primary-foreground px-4 py-2 text-xs sm:text-sm font-semibold hover:opacity-90 transition-opacity cursor-pointer"
        >
          <Plus className="w-4 h-4" strokeWidth={2.25} aria-hidden="true" />
          <span>Catat Transaksi</span>
        </button>
      </div>

      <section className="rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-low p-6 flex flex-col gap-4">
        <h2 className="font-display text-base font-semibold text-foreground">
          Rencana fitur di halaman ini
        </h2>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-sm text-muted-foreground">
          {highlights.map((item) => (
            <li
              key={item}
              className="flex items-start gap-2.5 rounded-xl border border-outline-variant/70 bg-surface-container-low px-3.5 py-2.5"
            >
              <span
                className="w-1.5 h-1.5 rounded-full bg-primary mt-2 shrink-0"
                aria-hidden="true"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>

        <div className="pt-2 border-t border-outline-variant flex items-center gap-3">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface-container-low hover:bg-surface-container-high px-4 py-2 text-xs font-semibold text-foreground transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.75} aria-hidden="true" />
            <span>Kembali ke Dashboard</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
