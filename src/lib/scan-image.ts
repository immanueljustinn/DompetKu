export const SCAN_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const SCAN_MAX_INPUT_BYTES = 12 * 1024 * 1024; // 12 MB foto mentah kamera HP
export const SCAN_MAX_OUTPUT_BYTES = 3.5 * 1024 * 1024; // 3.5 MB pascakompresi
export const SCAN_MAX_LONG_EDGE = 1200; // Tajam untuk teks struk, ukuran upload ~50% lebih ringan
const SCAN_JPEG_QUALITY_PRIMARY = 0.78;
const SCAN_JPEG_QUALITY_FALLBACK = 0.65;

const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"] as const;

export type ScanImageErrorCode =
  | "invalid_type"
  | "too_large"
  | "processing_failed";

export class ScanImageError extends Error {
  readonly code: ScanImageErrorCode;

  constructor(code: ScanImageErrorCode, message?: string) {
    super(message ?? code);
    this.name = "ScanImageError";
    this.code = code;
  }
}

export interface ProcessedScanImage {
  blob: Blob;
  mimeType: "image/jpeg";
  previewUrl: string;
  width: number;
  height: number;
  byteSize: number;
  fileName: string;
}

function isSupportedImageFile(file: File): boolean {
  if (
    file.type &&
    SCAN_ALLOWED_MIME_TYPES.includes(
      file.type.toLowerCase() as (typeof SCAN_ALLOWED_MIME_TYPES)[number]
    )
  ) {
    return true;
  }

  // Sebagian kamera mobile mengirim file.type kosong; cek ekstensi sebagai fallback
  const lowerName = file.name.toLowerCase();
  return ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
}

function loadImageSource(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  if (typeof createImageBitmap === "function") {
    return createImageBitmap(file)
      .then((bitmap) => ({
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      }))
      .catch(() => loadViaHtmlImage(file));
  }

  return loadViaHtmlImage(file);
}

function loadViaHtmlImage(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve({
        source: img,
        width: img.naturalWidth || img.width,
        height: img.naturalHeight || img.height,
        cleanup: () => URL.revokeObjectURL(objectUrl),
      });
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new ScanImageError("processing_failed"));
    };
    img.src = objectUrl;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

/**
 * Memvalidasi, mengecilkan ukuran sisi terpanjang ke <= 1600px tanpa memotong
 * rasio aspek (penting untuk struk panjang & screenshot HP), dan mengompresi
 * ke JPEG ringan di browser. Pemanggil wajib memanggil URL.revokeObjectURL(previewUrl).
 */
export async function processScanImageFile(
  file: File
): Promise<ProcessedScanImage> {
  if (!isSupportedImageFile(file)) {
    throw new ScanImageError("invalid_type");
  }

  if (file.size > SCAN_MAX_INPUT_BYTES) {
    throw new ScanImageError("too_large");
  }

  const loaded = await loadImageSource(file);

  try {
    const { source, width, height } = loaded;
    if (width <= 0 || height <= 0) {
      throw new ScanImageError("processing_failed");
    }

    const longEdge = Math.max(width, height);
    const scale = longEdge > SCAN_MAX_LONG_EDGE ? SCAN_MAX_LONG_EDGE / longEdge : 1;
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetWidth;
    canvas.height = targetHeight;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new ScanImageError("processing_failed");
    }

    // Isi latar putih agar PNG transparan tetap terbaca jelas saat dikonversi ke JPEG
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(source, 0, 0, targetWidth, targetHeight);

    let blob = await canvasToBlob(
      canvas,
      "image/jpeg",
      SCAN_JPEG_QUALITY_PRIMARY
    );

    if (blob && blob.size > SCAN_MAX_OUTPUT_BYTES) {
      blob = await canvasToBlob(
        canvas,
        "image/jpeg",
        SCAN_JPEG_QUALITY_FALLBACK
      );
    }

    if (!blob) {
      throw new ScanImageError("processing_failed");
    }

    if (blob.size > SCAN_MAX_OUTPUT_BYTES) {
      throw new ScanImageError("too_large");
    }

    const previewUrl = URL.createObjectURL(blob);
    const baseName = file.name.replace(/\.[^.]+$/, "") || "receipt";

    return {
      blob,
      mimeType: "image/jpeg",
      previewUrl,
      width: targetWidth,
      height: targetHeight,
      byteSize: blob.size,
      fileName: `${baseName}.jpg`,
    };
  } finally {
    loaded.cleanup();
  }
}

export function formatScanFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}
