import type { ReactNode } from "react";
import { cn } from "@/src/ui";

/**
 * Title area for an admin screen. Sign-in, the admin check and navigation live in `AdminShell`.
 * Moderation queues read best in a narrower column; the overview uses the full width.
 */
export function AdminPage({
  title,
  description,
  actions,
  wide,
  children,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={cn("space-y-6", !wide && "max-w-4xl")}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}
