"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  Camera,
  ImageUp,
  Loader2,
  QrCode,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useFinance } from "@/components/providers/finance-provider";
import { useLanguage } from "@/components/providers/language-provider";
import { formatDateISO } from "@/lib/format";
import { interpolate } from "@/lib/i18n";
import {
  formatScanFileSize,
  processScanImageFile,
  ScanImageError,
  type ProcessedScanImage,
} from "@/lib/scan-image";
import {
  buildDemoPresetScanResult,
  DEMO_SCAN_DAILY_LIMIT,
  type DemoScanPresetId,
  type ScanApiErrorCode,
  type ScanApiErrorResponse,
  type ScanApiSuccessResponse,
  type ScannedTransactionResult,
  type ScanRateLimitInfo,
  type ScanStatusResponse,
} from "@/lib/scan-transaction";
import { cn } from "@/lib/utils";
import type { Category, Wallet } from "@/types/finance";

export interface TransactionScanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  wallets: Wallet[];
  categories: Category[];
  onApplyScanResult: (result: ScannedTransactionResult) => void;
}

export function TransactionScanDialog({
  open,
  onOpenChange,
  wallets,
  categories,
  onApplyScanResult,
}: TransactionScanDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={true}
        className="sm:max-w-md rounded-2xl border border-outline-variant bg-card dark:bg-surface-container-high p-6 max-h-[90dvh] overflow-y-auto"
      >
        {open && (
          <TransactionScanDialogBody
            wallets={wallets}
            categories={categories}
            onApplyScanResult={onApplyScanResult}
            onClose={() => onOpenChange(false)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TransactionScanDialogBody({
  wallets,
  categories,
  onApplyScanResult,
  onClose,
}: {
  wallets: Wallet[];
  categories: Category[];
  onApplyScanResult: (result: ScannedTransactionResult) => void;
  onClose: () => void;
}) {
  const { mode } = useFinance();
  const { locale, messages } = useLanguage();
  const t = messages.transactions;

  const isDemo = mode === "demo";

  const cameraInputRef = React.useRef<HTMLInputElement | null>(null);
  const galleryInputRef = React.useRef<HTMLInputElement | null>(null);
  const abortControllerRef = React.useRef<AbortController | null>(null);
  const previewUrlRef = React.useRef<string | null>(null);

  const [preparedImage, setPreparedImage] =
    React.useState<ProcessedScanImage | null>(null);
  const [isPreparing, setIsPreparing] = React.useState(false);
  const [isScanning, setIsScanning] = React.useState(false);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [rateLimit, setRateLimit] = React.useState<ScanRateLimitInfo | null>(
    null
  );

  const replacePreparedImage = React.useCallback(
    (next: ProcessedScanImage | null) => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
      previewUrlRef.current = next?.previewUrl ?? null;
      setPreparedImage(next);
    },
    []
  );

  const cancelInFlightScan = React.useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
  }, []);

  React.useEffect(() => {
    if (!isDemo) return;

    let cancelled = false;
    fetch("/api/scan-transaction", { method: "GET", cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<ScanStatusResponse>) : null))
      .then((data) => {
        if (!cancelled && data?.rateLimit) {
          setRateLimit(data.rateLimit);
        }
      })
      .catch(() => {
        // Biarkan fallback default tetap tampil jika status gagal dimuat
      });

    return () => {
      cancelled = true;
    };
  }, [isDemo]);

  React.useEffect(() => {
    return () => {
      cancelInFlightScan();
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    };
  }, [cancelInFlightScan]);

  const mapApiErrorMessage = React.useCallback(
    (code: ScanApiErrorCode | undefined, limit: number): string => {
      switch (code) {
        case "unauthorized":
          return t.scanErrorUnauthorized;
        case "rate_limited":
          return interpolate(t.scanErrorRateLimited, { limit });
        case "not_a_transaction":
          return t.scanErrorNotTransaction;
        case "unreadable_amount":
          return t.scanErrorUnreadableAmount;
        case "missing_api_key":
          return t.scanErrorMissingApiKey;
        case "invalid_input":
          return t.scanErrorInvalidType;
        default:
          return t.scanErrorGeneric;
      }
    },
    [t]
  );

  const handleFilePicked = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    // Reset nilai input agar user bisa memilih ulang file yang sama
    event.target.value = "";
    if (!file) return;

    setErrorMessage(null);
    setIsPreparing(true);

    try {
      const processed = await processScanImageFile(file);
      replacePreparedImage(processed);
    } catch (err) {
      if (err instanceof ScanImageError) {
        if (err.code === "invalid_type") {
          setErrorMessage(t.scanErrorInvalidType);
        } else if (err.code === "too_large") {
          setErrorMessage(t.scanErrorTooLarge);
        } else {
          setErrorMessage(t.scanErrorProcessing);
        }
      } else {
        setErrorMessage(t.scanErrorProcessing);
      }
    } finally {
      setIsPreparing(false);
    }
  };

  const handleDemoPreset = (presetId: DemoScanPresetId) => {
    if (isScanning) return;
    const result = buildDemoPresetScanResult(
      presetId,
      wallets,
      categories,
      locale
    );
    onApplyScanResult(result);
    onClose();
  };

  const handleStartScan = async () => {
    if (!preparedImage || isScanning) return;

    setErrorMessage(null);
    setIsScanning(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const activeWallets = wallets
        .filter((w) => !w.is_archived)
        .map((w) => ({ id: w.id, name: w.name, type: w.type }));
      const activeCategories = categories
        .filter((c) => !c.is_archived)
        .map((c) => ({ id: c.id, name: c.name, type: c.type }));

      const formData = new FormData();
      formData.append(
        "image",
        new File([preparedImage.blob], preparedImage.fileName, {
          type: preparedImage.mimeType,
        })
      );
      formData.append(
        "context",
        JSON.stringify({
          wallets: activeWallets,
          categories: activeCategories,
          todayISO: formatDateISO(new Date()),
          locale,
        })
      );

      const response = await fetch("/api/scan-transaction", {
        method: "POST",
        body: formData,
        signal: controller.signal,
      });

      const payload = (await response.json().catch(() => null)) as
        | ScanApiSuccessResponse
        | ScanApiErrorResponse
        | null;

      if (payload && "rateLimit" in payload && payload.rateLimit) {
        setRateLimit(payload.rateLimit);
      }

      if (!response.ok || !payload || !("data" in payload)) {
        const errorCode =
          payload && "errorCode" in payload ? payload.errorCode : undefined;
        const activeLimit =
          (payload && "rateLimit" in payload && payload.rateLimit?.limit) ||
          rateLimit?.limit ||
          DEMO_SCAN_DAILY_LIMIT;
        setErrorMessage(mapApiErrorMessage(errorCode, activeLimit));
        return;
      }

      onApplyScanResult(payload.data);
      onClose();
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setErrorMessage(t.scanErrorGeneric);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
      setIsScanning(false);
    }
  };

  const handleCancelScanning = () => {
    cancelInFlightScan();
    setIsScanning(false);
  };

  const handleChangePhoto = () => {
    if (isScanning) return;
    setErrorMessage(null);
    replacePreparedImage(null);
  };

  const isDemoQuotaExhausted = isDemo && rateLimit !== null && rateLimit.remaining <= 0;

  const demoPresets: {
    id: DemoScanPresetId;
    title: string;
    subtitle: string;
    icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  }[] = [
    {
      id: "coffee_receipt",
      title: t.scanDemoPresetCoffeeTitle,
      subtitle: t.scanDemoPresetCoffeeSub,
      icon: ReceiptText,
    },
    {
      id: "bank_transfer",
      title: t.scanDemoPresetTransferTitle,
      subtitle: t.scanDemoPresetTransferSub,
      icon: ArrowLeftRight,
    },
    {
      id: "qris_shopping",
      title: t.scanDemoPresetQrisTitle,
      subtitle: t.scanDemoPresetQrisSub,
      icon: QrCode,
    },
  ];

  return (
    <>
      <DialogHeader className="gap-1 pr-7">
          <DialogTitle className="font-display text-lg font-semibold text-foreground">
            {t.scanDialogTitle}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {t.scanDialogDesc}
          </DialogDescription>
        </DialogHeader>

        {/* Hidden file inputs untuk Kamera HP & Galeri */}
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={handleFilePicked}
        />
        <input
          ref={galleryInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          aria-hidden="true"
          onChange={handleFilePicked}
        />

        {/* Banner Error */}
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-container/75 px-3.5 py-2.5 text-xs text-on-danger-container flex items-start gap-2.5"
          >
            <AlertCircle
              className="size-4 shrink-0 mt-0.5"
              strokeWidth={1.75}
              aria-hidden="true"
            />
            <p className="leading-relaxed">{errorMessage}</p>
          </div>
        )}

        {/* State 1: Pilih Sumber Foto / State Loading Kompresi */}
        {!preparedImage ? (
          <div className="space-y-4">
            {isPreparing ? (
              <div
                role="status"
                className="flex flex-col items-center justify-center gap-2.5 rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container px-4 py-10 text-center"
              >
                <Loader2
                  className="size-6 animate-spin text-primary"
                  aria-hidden="true"
                />
                <p className="text-sm font-medium text-foreground">
                  {t.scanPreparingImage}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={isDemoQuotaExhausted}
                  className={cn(
                    "group flex sm:flex-col items-center sm:items-start gap-3 rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container p-4 text-left transition-colors min-h-14 cursor-pointer",
                    "hover:border-primary/45 hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    "disabled:cursor-not-allowed disabled:opacity-55"
                  )}
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-container/15 text-primary dark:bg-primary/15">
                    <Camera
                      className="size-5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="min-w-0 space-y-0.5">
                    <span className="block text-sm font-semibold text-foreground">
                      {t.scanTakePhotoTitle}
                    </span>
                    <span className="block text-xs text-muted-foreground leading-snug">
                      {t.scanTakePhotoDesc}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => galleryInputRef.current?.click()}
                  disabled={isDemoQuotaExhausted}
                  className={cn(
                    "group flex sm:flex-col items-center sm:items-start gap-3 rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container p-4 text-left transition-colors min-h-14 cursor-pointer",
                    "hover:border-primary/45 hover:bg-surface-container-high focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                    "disabled:cursor-not-allowed disabled:opacity-55"
                  )}
                >
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary-container/50 text-on-secondary-container">
                    <ImageUp
                      className="size-5"
                      strokeWidth={1.75}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="min-w-0 space-y-0.5">
                    <span className="block text-sm font-semibold text-foreground">
                      {t.scanPickGalleryTitle}
                    </span>
                    <span className="block text-xs text-muted-foreground leading-snug">
                      {t.scanPickGalleryDesc}
                    </span>
                  </span>
                </button>
              </div>
            )}

            {/* Info privasi & format */}
            <p className="flex items-start gap-2 text-xs text-muted-foreground leading-relaxed">
              <ShieldCheck
                className="size-4 shrink-0 mt-0.5 text-secondary"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <span>{t.scanPrivacyNote}</span>
            </p>

            {/* Khusus Mode Demo: Sisa Kuota & Preset Contoh Struk */}
            {isDemo && (
              <div className="space-y-3 border-t border-outline-variant pt-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-semibold text-foreground">
                      {t.scanDemoSectionTitle}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {t.scanDemoSectionDesc}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium tabular-nums",
                      isDemoQuotaExhausted
                        ? "border-warning/40 bg-warning-container/70 text-on-warning-container"
                        : "border-outline-variant bg-surface-container-low text-muted-foreground"
                    )}
                  >
                    {isDemoQuotaExhausted
                      ? interpolate(t.scanDemoQuotaExhausted, {
                          limit: rateLimit?.limit ?? DEMO_SCAN_DAILY_LIMIT,
                        })
                      : interpolate(t.scanDemoQuotaBadge, {
                          remaining:
                            rateLimit?.remaining ?? DEMO_SCAN_DAILY_LIMIT,
                          limit: rateLimit?.limit ?? DEMO_SCAN_DAILY_LIMIT,
                        })}
                  </span>
                </div>

                <div className="space-y-2">
                  {demoPresets.map((preset) => {
                    const Icon = preset.icon;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleDemoPreset(preset.id)}
                        className="flex w-full items-center justify-between gap-3 rounded-xl border border-outline-variant bg-background dark:bg-surface-container px-3.5 py-2.5 text-left transition-colors min-h-11 cursor-pointer hover:border-primary/40 hover:bg-surface-container-low focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <Icon
                            className="size-4 shrink-0 text-primary"
                            strokeWidth={1.75}
                            aria-hidden="true"
                          />
                          <span className="truncate text-sm font-medium text-foreground">
                            {preset.title}
                          </span>
                        </span>
                        <span className="shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                          {preset.subtitle}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ) : (
          /* State 2: Pratinjau Gambar + Tombol Scan */
          <>
            <div className="space-y-3">
              <div className="relative flex items-center justify-center overflow-hidden rounded-xl border border-outline-variant bg-surface-container-low dark:bg-surface-container min-h-48 max-h-72">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preparedImage.previewUrl}
                  alt={t.scanPreviewAlt}
                  width={preparedImage.width}
                  height={preparedImage.height}
                  className="max-h-72 w-auto max-w-full object-contain"
                />

                {isScanning && (
                  <div
                    role="status"
                    aria-live="polite"
                    className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-background/80 backdrop-blur-[1px] px-4 text-center"
                  >
                    <Loader2
                      className="size-6 animate-spin text-primary"
                      aria-hidden="true"
                    />
                    <p className="text-sm font-semibold text-foreground">
                      {t.scanScanningOverlay}
                    </p>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                <span className="truncate font-medium text-foreground">
                  {preparedImage.fileName}
                </span>
                <span className="shrink-0 tabular-nums">
                  {interpolate(t.scanReadyMeta, {
                    size: formatScanFileSize(preparedImage.byteSize),
                  })}
                </span>
              </div>
            </div>

            <DialogFooter className="-mx-6 -mb-6 rounded-b-2xl border-t border-outline-variant bg-surface-container-low dark:bg-surface-container px-6 py-4">
              {isScanning ? (
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 sm:h-9 rounded-full"
                  onClick={handleCancelScanning}
                >
                  {messages.common.cancel}
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="h-11 sm:h-9 rounded-full"
                  onClick={handleChangePhoto}
                >
                  <RotateCcw
                    className="size-3.5"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                  {t.scanChangePhoto}
                </Button>
              )}

              <Button
                type="button"
                className="h-11 sm:h-9 rounded-full bg-primary text-primary-foreground hover:bg-primary/90"
                onClick={handleStartScan}
                disabled={isScanning || isDemoQuotaExhausted}
              >
                {isScanning ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Camera
                    className="size-4"
                    strokeWidth={1.75}
                    aria-hidden="true"
                  />
                )}
                {isScanning ? t.scanScanningButton : t.scanSubmitButton}
              </Button>
            </DialogFooter>
          </>
        )}
    </>
  );
}
