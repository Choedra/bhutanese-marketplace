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

export function Button({
  variant = "primary",
  size = "md",
  block,
  className,
  type = "button",
  ...props
}: Common & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof Common>) {
  return (
    <button type={type} className={cn(base, variants[variant], sizes[size], block && "w-full min-w-0 shrink!", className)} {...props} />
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
