import { BadgeCheck } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "./cn";

/** Green is reserved for trust: vouches and verified sellers only. */
export function TrustBadge({ count, className }: { count: number; className?: string }) {
  if (count <= 0) return null;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md bg-trust-tint px-2 py-0.5 text-xs font-semibold text-trust-ink",
        className,
      )}
    >
      <BadgeCheck className="h-3.5 w-3.5" aria-hidden="true" />
      {count} {count === 1 ? "vouch" : "vouches"}
    </span>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "accent" | "danger" }) {
  const tones = {
    neutral: "bg-wash text-ink",
    accent: "bg-trust-tint text-trust-ink",
    danger: "bg-danger-tint text-danger",
  };
  return <span className={cn("inline-flex items-center rounded-md px-2 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}
