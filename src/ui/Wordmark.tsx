import { cn } from "./cn";

/** Text logo with a small teal dot, the trust colour. */
export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex shrink-0 items-center gap-2 whitespace-nowrap font-semibold tracking-tight", className)}>
      <span aria-hidden="true" className="h-2 w-2 rounded-full bg-trust" />
      Bhutanese Marketplace
    </span>
  );
}
