import Image from "next/image";
import { cn } from "./cn";

/** The brand logo files from the designer, in `public/brand`. Each has a white version for dark backgrounds. */
const LOGOS = {
  /** Knot on the left, name on two lines. */
  main: {
    src: "/brand/bhutanese-marketplace-logo.svg",
    white: "/brand/bhutanese-marketplace-logo-white.svg",
    width: 317,
    height: 74,
  },
  /** Knot and name on one line, for wide, short spaces such as the footer. */
  "one-line": {
    src: "/brand/bhutanese-marketplace-logo-one-line.svg",
    white: "/brand/bhutanese-marketplace-logo-one-line-white.svg",
    width: 642,
    height: 70,
  },
} as const;

/**
 * The Bhutanese Marketplace logo. Always give a height with `className` (e.g. `h-10`); the width follows.
 * Shows the white version under the admin area's dark theme.
 */
export function Wordmark({ variant = "main", className }: { variant?: keyof typeof LOGOS; className?: string }) {
  const logo = LOGOS[variant];
  return (
    <span className={cn("inline-flex shrink-0", className)}>
      <Image
        src={logo.src}
        alt="Bhutanese Marketplace"
        width={logo.width}
        height={logo.height}
        loading="eager"
        className="h-full w-auto admin-dark:hidden"
      />
      <Image
        src={logo.white}
        alt="Bhutanese Marketplace"
        width={logo.width}
        height={logo.height}
        className="hidden h-full w-auto admin-dark:block"
      />
    </span>
  );
}
