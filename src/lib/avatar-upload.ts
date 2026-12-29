export const AVATAR_ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const AVATAR_MAX_INPUT_BYTES = 5 * 1024 * 1024; // 5 MB
export const AVATAR_OUTPUT_SIZE = 256; // 256x256 px
const AVATAR_COMPRESSION_QUALITY = 0.85;

export type AvatarProcessErrorCode =
  | "invalid_type"
  | "too_large"
  | "processing_failed";

export class AvatarProcessError extends Error {
  readonly code: AvatarProcessErrorCode;

  constructor(code: AvatarProcessErrorCode, message?: string) {
    super(message ?? code);
    this.name = "AvatarProcessError";
    this.code = code;
  }
}

export interface ProcessedAvatar {
  blob: Blob;
  contentType: "image/webp" | "image/jpeg";
  extension: "webp" | "jpg";
  previewUrl: string;
}

function loadImageElement(file: File): Promise<{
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
      reject(new AvatarProcessError("processing_failed"));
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
 * Memvalidasi, melakukan auto center-crop 1:1, meresize ke 256x256 px,
 * dan mengompresi file gambar ke WebP (fallback JPEG) di browser.
 * Pemanggil bertanggung jawab memanggil `URL.revokeObjectURL(result.previewUrl)`.
 */
export async function processAvatarFile(file: File): Promise<ProcessedAvatar> {
  if (
    !AVATAR_ALLOWED_MIME_TYPES.includes(
      file.type as (typeof AVATAR_ALLOWED_MIME_TYPES)[number]
    )
  ) {
    throw new AvatarProcessError("invalid_type");
  }

  if (file.size > AVATAR_MAX_INPUT_BYTES) {
    throw new AvatarProcessError("too_large");
  }

  const loaded = await loadImageElement(file);

  try {
    const { source, width, height } = loaded;
    if (width <= 0 || height <= 0) {
      throw new AvatarProcessError("processing_failed");
    }

    const cropSize = Math.min(width, height);
    const sx = Math.floor((width - cropSize) / 2);
    const sy = Math.floor((height - cropSize) / 2);

    const canvas = document.createElement("canvas");
    canvas.width = AVATAR_OUTPUT_SIZE;
    canvas.height = AVATAR_OUTPUT_SIZE;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      throw new AvatarProcessError("processing_failed");
    }

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      source,
      sx,
      sy,
      cropSize,
      cropSize,
      0,
      0,
      AVATAR_OUTPUT_SIZE,
      AVATAR_OUTPUT_SIZE
    );

    let blob = await canvasToBlob(
      canvas,
      "image/webp",
      AVATAR_COMPRESSION_QUALITY
    );
    let contentType: "image/webp" | "image/jpeg" = "image/webp";
    let extension: "webp" | "jpg" = "webp";

    // Safari lama / browser tertentu bisa fallback ke image/png saat toBlob("image/webp") tidak didukung
    if (!blob || blob.type !== "image/webp") {
      blob = await canvasToBlob(
        canvas,
        "image/jpeg",
        AVATAR_COMPRESSION_QUALITY
      );
      contentType = "image/jpeg";
      extension = "jpg";
    }

    if (!blob) {
      throw new AvatarProcessError("processing_failed");
    }

    const previewUrl = URL.createObjectURL(blob);
    return {
      blob,
      contentType,
      extension,
      previewUrl,
    };
  } finally {
    loaded.cleanup();
  }
}
