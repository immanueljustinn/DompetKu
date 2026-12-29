import Link from "next/link";
import { Wallet } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md";
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({
  href = "/",
  size = "md",
  collapsed = false,
  className,
}: BrandLogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className={cn(
          "inline-flex items-center justify-center bg-primary text-primary-foreground shrink-0",
          size === "sm" ? "w-8 h-8 rounded-md" : "w-9 h-9 rounded-md"
        )}
      >
        <Wallet
          className={size === "sm" ? "w-4 h-4" : "w-5 h-5"}
          strokeWidth={1.75}
          aria-hidden="true"
        />
      </span>
      {!collapsed && (
        <span
          className={cn(
            "font-display font-semibold tracking-tight text-foreground",
            size === "sm" ? "text-base" : "text-lg"
          )}
        >
          DompetKu
        </span>
      )}
    </span>
  );

  if (!href) return content;

  return (
    <Link
      href={href}
      aria-label={collapsed ? "DompetKu" : undefined}
      className="inline-flex items-center rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      {content}
    </Link>
  );
}
