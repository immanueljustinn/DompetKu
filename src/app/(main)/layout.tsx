import { AppShell } from "@/components/layout/app-shell";

export default function ProtectedAppLayout({ children }: LayoutProps<"/">) {
  return <AppShell>{children}</AppShell>;
}
