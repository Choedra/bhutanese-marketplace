import Link from "next/link";
import { Wordmark } from "@/src/ui/Wordmark";

/** Auth screens: no tab bar, one centred column, a way back to browsing. */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex h-14 w-full max-w-md items-center justify-between px-5 sm:h-16">
        <Link href="/" className="inline-flex min-h-11 items-center text-lg font-semibold tracking-tight">
          <Wordmark className="h-9 sm:h-10" />
        </Link>
        <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-muted hover:text-ink">
          Browse
        </Link>
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-5 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-4 sm:pt-10">
        {children}
      </main>
    </div>
  );
}
