"use client";

import * as React from "react";

export const SIDEBAR_MIN_WIDTH = 200;
export const SIDEBAR_DEFAULT_WIDTH = 260;
export const SIDEBAR_MAX_WIDTH = 360;
export const SIDEBAR_STEP_PX = 16;
export const SIDEBAR_STORAGE_KEY = "dompetku_sidebar_width_v1";

export function clampSidebarWidth(width: number): number {
  if (!Number.isFinite(width)) return SIDEBAR_DEFAULT_WIDTH;
  return Math.min(
    SIDEBAR_MAX_WIDTH,
    Math.max(SIDEBAR_MIN_WIDTH, Math.round(width))
  );
}

let cachedStoredWidth: number | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function readWidthFromStorage(): number {
  if (typeof window === "undefined") return SIDEBAR_DEFAULT_WIDTH;
  try {
    const raw = window.localStorage.getItem(SIDEBAR_STORAGE_KEY);
    if (!raw) return SIDEBAR_DEFAULT_WIDTH;
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return SIDEBAR_DEFAULT_WIDTH;
    return clampSidebarWidth(parsed);
  } catch {
    return SIDEBAR_DEFAULT_WIDTH;
  }
}

function getClientSnapshot(): number {
  if (cachedStoredWidth === null) {
    cachedStoredWidth = readWidthFromStorage();
  }
  return cachedStoredWidth;
}

function getServerSnapshot(): number {
  return SIDEBAR_DEFAULT_WIDTH;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === SIDEBAR_STORAGE_KEY) {
      cachedStoredWidth = readWidthFromStorage();
      emitChange();
    }
  };

  if (typeof window !== "undefined") {
    window.addEventListener("storage", handleStorage);
  }

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", handleStorage);
    }
  };
}

function commitStoredWidth(nextWidth: number) {
  const clamped = clampSidebarWidth(nextWidth);
  cachedStoredWidth = clamped;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(clamped));
    } catch {
      // Abaikan jika storage penuh / mode privat membatasi localStorage
    }
  }
  emitChange();
}

export interface UseSidebarWidthResult {
  width: number;
  isResizing: boolean;
  startResizing: (event: React.PointerEvent<HTMLDivElement>) => void;
  setWidth: (nextWidth: number) => void;
  resetWidth: () => void;
}

export function useSidebarWidth(): UseSidebarWidthResult {
  const storedWidth = React.useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const [liveWidth, setLiveWidth] = React.useState<number | null>(null);
  const [isResizing, setIsResizing] = React.useState(false);

  const cleanupRef = React.useRef<(() => void) | null>(null);

  React.useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const width = liveWidth ?? storedWidth;

  const setWidth = React.useCallback((nextWidth: number) => {
    commitStoredWidth(nextWidth);
  }, []);

  const resetWidth = React.useCallback(() => {
    commitStoredWidth(SIDEBAR_DEFAULT_WIDTH);
  }, []);

  const startResizing = React.useCallback(
    (event: React.PointerEvent<HTMLDivElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();

      cleanupRef.current?.();

      let latestWidth = width;
      setIsResizing(true);
      setLiveWidth(latestWidth);

      const previousCursor = document.body.style.cursor;
      const previousUserSelect = document.body.style.userSelect;
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";

      const handlePointerMove = (moveEvent: PointerEvent) => {
        latestWidth = clampSidebarWidth(moveEvent.clientX);
        setLiveWidth(latestWidth);
      };

      const finishResize = () => {
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", finishResize);
        window.removeEventListener("pointercancel", finishResize);
        document.body.style.cursor = previousCursor;
        document.body.style.userSelect = previousUserSelect;
        cleanupRef.current = null;

        setIsResizing(false);
        setLiveWidth(null);
        commitStoredWidth(latestWidth);
      };

      cleanupRef.current = () => {
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", finishResize);
        window.removeEventListener("pointercancel", finishResize);
        document.body.style.cursor = previousCursor;
        document.body.style.userSelect = previousUserSelect;
      };

      window.addEventListener("pointermove", handlePointerMove);
      window.addEventListener("pointerup", finishResize);
      window.addEventListener("pointercancel", finishResize);
    },
    [width]
  );

  return {
    width,
    isResizing,
    startResizing,
    setWidth,
    resetWidth,
  };
}
