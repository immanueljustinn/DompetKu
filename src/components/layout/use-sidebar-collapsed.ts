"use client";

import * as React from "react";

export const SIDEBAR_EXPANDED_WIDTH = 260;
export const SIDEBAR_COLLAPSED_WIDTH = 72;
export const SIDEBAR_COLLAPSED_STORAGE_KEY = "dompetku_sidebar_collapsed_v1";

let cachedCollapsed: boolean | null = null;
const listeners = new Set<() => void>();

function emitChange() {
  listeners.forEach((listener) => listener());
}

function readCollapsedFromStorage(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getClientSnapshot(): boolean {
  if (cachedCollapsed === null) {
    cachedCollapsed = readCollapsedFromStorage();
  }
  return cachedCollapsed;
}

function getServerSnapshot(): boolean {
  return false;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  const handleStorage = (event: StorageEvent) => {
    if (event.key === SIDEBAR_COLLAPSED_STORAGE_KEY) {
      cachedCollapsed = readCollapsedFromStorage();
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

function commitCollapsed(nextCollapsed: boolean) {
  cachedCollapsed = nextCollapsed;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        SIDEBAR_COLLAPSED_STORAGE_KEY,
        nextCollapsed ? "1" : "0"
      );
    } catch {
      // Abaikan jika storage penuh / mode privat membatasi localStorage
    }
  }
  emitChange();
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tagName = target.tagName;
  return (
    tagName === "INPUT" ||
    tagName === "TEXTAREA" ||
    tagName === "SELECT" ||
    target.isContentEditable
  );
}

export interface UseSidebarCollapsedResult {
  isCollapsed: boolean;
  width: number;
  toggleCollapsed: () => void;
  setCollapsed: (next: boolean) => void;
}

export function useSidebarCollapsed(): UseSidebarCollapsedResult {
  const isCollapsed = React.useSyncExternalStore(
    subscribe,
    getClientSnapshot,
    getServerSnapshot
  );

  const setCollapsed = React.useCallback((next: boolean) => {
    commitCollapsed(next);
  }, []);

  const toggleCollapsed = React.useCallback(() => {
    commitCollapsed(!getClientSnapshot());
  }, []);

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) {
        return;
      }
      if (event.key.toLowerCase() !== "b") return;
      if (isEditableElement(event.target)) return;

      event.preventDefault();
      commitCollapsed(!getClientSnapshot());
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  const width = isCollapsed ? SIDEBAR_COLLAPSED_WIDTH : SIDEBAR_EXPANDED_WIDTH;

  return {
    isCollapsed,
    width,
    toggleCollapsed,
    setCollapsed,
  };
}
