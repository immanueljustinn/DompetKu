"use client";

import * as React from "react";
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes";
import { Toaster, type ToasterProps } from "sonner";
import { ColorThemeProvider } from "@/components/providers/color-theme-provider";

function AppToaster() {
  const { resolvedTheme } = useTheme();
  const toasterTheme: ToasterProps["theme"] =
    resolvedTheme === "dark"
      ? "dark"
      : resolvedTheme === "light"
        ? "light"
        : "system";

  return (
    <Toaster
      theme={toasterTheme}
      richColors
      position="top-right"
      closeButton
      style={{
        fontFamily: "var(--font-hanken-grotesk), system-ui, sans-serif",
      }}
    />
  );
}

export function ThemeProvider({
  children,
  ...props
}: React.ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider {...props}>
      <ColorThemeProvider>
        {children}
        <AppToaster />
      </ColorThemeProvider>
    </NextThemesProvider>
  );
}
