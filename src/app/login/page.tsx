import * as React from "react";
import type { Metadata } from "next";
import { LoginView } from "@/components/auth/login-view";

export const metadata: Metadata = {
  title: "Masuk",
  description:
    "Masuk ke DompetKu dengan akun Google atau coba Mode Demo langsung tanpa mendaftar.",
};

interface LoginPageProps {
  searchParams: Promise<{
    next?: string;
    error?: string;
  }>;
}

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath =
    typeof params.next === "string" ? params.next : "/dashboard";
  const errorCode =
    typeof params.error === "string" ? params.error : undefined;

  return <LoginView nextPath={nextPath} errorCode={errorCode} />;
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <React.Suspense fallback={<LoginView />}>
      <LoginContent searchParams={searchParams} />
    </React.Suspense>
  );
}
