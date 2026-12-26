"use client";

import * as React from "react";
import { AlertTriangle, Archive, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLanguage } from "@/components/providers/language-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

export interface ConfirmActionDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "destructive" | "warning";
  icon?: React.ReactNode;
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmActionDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  variant = "destructive",
  icon,
  isLoading = false,
  onConfirm,
}: ConfirmActionDialogProps) {
  const { messages } = useLanguage();
  const resolvedConfirmLabel = confirmLabel ?? messages.common.delete;
  const resolvedCancelLabel = cancelLabel ?? messages.common.cancel;
  const isWarning = variant === "warning";

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (isLoading) return;
        onOpenChange(nextOpen);
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-md rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-high p-6 gap-5"
      >
        <div className="flex items-start gap-3.5">
          <span
            className={cn(
              "inline-flex size-10 shrink-0 items-center justify-center rounded-full",
              isWarning
                ? "bg-warning-container text-on-warning-container"
                : "bg-danger-container text-on-danger-container"
            )}
            aria-hidden="true"
          >
            {icon ??
              (isWarning ? (
                <Archive className="size-5" strokeWidth={1.75} />
              ) : (
                <AlertTriangle className="size-5" strokeWidth={1.75} />
              ))}
          </span>
          <DialogHeader className="gap-1.5 text-left">
            <DialogTitle className="font-display text-lg font-semibold leading-snug text-foreground">
              {title}
            </DialogTitle>
            <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
              {description}
            </DialogDescription>
          </DialogHeader>
        </div>

        <DialogFooter className="-mx-6 -mb-6 rounded-b-2xl border-t border-outline-variant bg-surface-container-low dark:bg-surface-container px-6 py-4">
          <Button
            type="button"
            variant="outline"
            className="h-10 sm:h-9 rounded-full"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            {resolvedCancelLabel}
          </Button>
          <Button
            type="button"
            disabled={isLoading}
            onClick={() => void onConfirm()}
            className={cn(
              "h-10 sm:h-9 rounded-full",
              isWarning
                ? "bg-warning text-white hover:bg-warning/90 dark:text-[#2F1500]"
                : "bg-danger text-white hover:bg-danger/90 dark:text-[#410002]"
            )}
          >
            {isLoading && (
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            )}
            {resolvedConfirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
