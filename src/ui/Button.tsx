import { Loader2 } from "lucide-react";
import Link from "next/link";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "./cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "whatsapp";
type Size = "md" | "lg";

const base =
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50";

const variants: Record<Variant, string> = {
  primary: "bg-primary text-white hover:bg-primary/85",
  secondary: "border border-line-strong bg-white text-ink hover:bg-wash",
  ghost: "text-ink hover:bg-wash",
  danger: "bg-danger text-white hover:opacity-90",
  whatsapp: "bg-[#16a34a] text-white hover:bg-[#15803d]",
};

// 44px minimum touch target on both sizes.
const sizes: Record<Size, string> = {
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-12 px-6 text-base",
};

type Common = { variant?: Variant; size?: Size; className?: string; children: ReactNode; block?: boolean };

/**
 * `loading` shows a spinner, keeps the button at full colour (so it reads as busy, not
 * unavailable) and blocks further clicks while a request is on its way.
 */
export function Button({
  variant = "primary",
  size = "md",
  block,
  className,
  type = "button",
  loading = false,
  disabled,
  children,
  ...props
}: Common & { loading?: boolean } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Common>) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(
        base,
        variants[variant],
        sizes[size],
        block && "w-full min-w-0 shrink!",
        loading && "cursor-progress disabled:opacity-100",
        className,
      )}
      {...props}
    >
      {loading && <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  variant = "primary",
  size = "md",
  block,
  className,
  href,
  children,
  ...props
}: Common & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, keyof Common | "href">) {
  const external = /^(https?:|tel:|mailto:)/.test(href);
  const classes = cn(base, variants[variant], sizes[size], block && "w-full min-w-0 shrink!", className);
  return external ? (
    <a href={href} className={classes} {...props}>
      {children}
    </a>
  ) : (
    <Link href={href} className={classes} {...props}>
      {children}
    </Link>
  );
}
