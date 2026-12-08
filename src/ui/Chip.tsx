import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "./cn";

/** Pill used for category and filter rows. Pass `selected` for the active one, or `href` to make it a link. */
export function Chip({
  selected,
  children,
  onClick,
  href,
  icon,
}: {
  selected?: boolean;
  children: ReactNode;
  onClick?: () => void;
  href?: string;
  icon?: ReactNode;
}) {
  const classes = cn(
    "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors",
    selected ? "border-ink bg-ink text-white" : "border-line bg-white text-ink hover:bg-wash",
  );

  if (href) {
    return (
      <Link href={href} className={classes} aria-current={selected ? "true" : undefined}>
        {icon}
        {children}
      </Link>
    );
  }

  return (
    <button type="button" onClick={onClick} aria-pressed={selected} className={classes}>
      {icon}
      {children}
    </button>
  );
}

/** Horizontal scrolling row that bleeds to the screen edge on phones. */
export function ChipRow({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div role="group" aria-label={label} className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      {children}
    </div>
  );
}
