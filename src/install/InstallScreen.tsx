"use client";

import { CheckCircle2, EllipsisVertical, MonitorSmartphone, Plus, Share, SquarePlus } from "lucide-react";
import { useSyncExternalStore, type ReactNode } from "react";
import { cn } from "@/src/ui";

type Platform = "ios" | "android" | "other";

function detect(): { platform: Platform; installed: boolean; iosNotSafari: boolean } {
  const ua = navigator.userAgent;
  // iPadOS reports itself as a Mac, so also check for touch.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return {
    platform: ios ? "ios" : android ? "android" : "other",
    installed: standalone,
    // Chrome, Firefox and Edge on iPhone add "CriOS", "FxiOS" or "EdgiOS".
    iosNotSafari: ios && /CriOS|FxiOS|EdgiOS|OPiOS/.test(ua),
  };
}

const noop = () => () => {};
let cached: ReturnType<typeof detect> | null = null;
const snapshot = () => (cached ??= detect());
const serverSnapshot = () => null;

export function InstallScreen() {
  const device = useSyncExternalStore(noop, snapshot, serverSnapshot);
  const platform = device?.platform ?? "other";

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Get the app</h1>
        <p className="mt-1 text-sm leading-6 text-muted">
          Add Bhutanese Marketplace to your phone&apos;s home screen. It then opens like an app: full screen, with its own icon and
          without the browser&apos;s address bar. It&apos;s free, there&apos;s nothing to download from an app store, and it updates
          by itself.
        </p>
      </div>

      {device?.installed && (
        <div className="flex items-center gap-3 rounded-[var(--radius-card)] border border-line bg-trust-tint p-4 text-sm">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-trust" aria-hidden="true" />
          <p>
            <span className="font-semibold">You&apos;re already using the app.</span> You opened Bhutanese Marketplace from your home
            screen.
          </p>
        </div>
      )}

      {device?.iosNotSafari && !device.installed && (
        <div className="rounded-[var(--radius-card)] border border-[#f5a524]/50 bg-[#f5a524]/10 p-4 text-sm leading-6">
          <p className="font-semibold">Open this page in Safari first.</p>
          <p className="text-muted">
            On iPhone and iPad, only Safari can add websites to the home screen. Copy www.bhutanesemarketplace.au/app, paste it into
            Safari, then follow the steps below.
          </p>
        </div>
      )}

      <div className="space-y-4">
        {(platform === "android" ? (["android", "ios"] as const) : (["ios", "android"] as const)).map((which) =>
          which === "ios" ? (
            <Guide key="ios" title="iPhone and iPad" note="Use Safari." highlight={platform === "ios"}>
              <Step n={1}>
                Open <b>www.bhutanesemarketplace.au</b> in <b>Safari</b>.
              </Step>
              <Step n={2}>
                Tap the <b>Share</b> button <Icon><Share className="h-3.5 w-3.5" /></Icon>. On iPhone it&apos;s at the bottom of the
                screen; on iPad it&apos;s at the top. If you can&apos;t see it, tap <b>⋯</b> first.
              </Step>
              <Step n={3}>
                Scroll down and tap <b>Add to Home Screen</b> <Icon><SquarePlus className="h-3.5 w-3.5" /></Icon>.
              </Step>
              <Step n={4}>
                Keep the name <b>Marketplace</b> and tap <b>Add</b>.
              </Step>
            </Guide>
          ) : (
            <Guide key="android" title="Android" note="Use Chrome." highlight={platform === "android"}>
              <Step n={1}>
                Open <b>www.bhutanesemarketplace.au</b> in <b>Chrome</b>.
              </Step>
              <Step n={2}>
                Tap the menu <Icon><EllipsisVertical className="h-3.5 w-3.5" /></Icon> at the top right.
              </Step>
              <Step n={3}>
                Tap <b>Add to Home screen</b> or <b>Install app</b> <Icon><Plus className="h-3.5 w-3.5" /></Icon>.
              </Step>
              <Step n={4}>
                Tap <b>Install</b> or <b>Add</b>. Chrome may also offer &ldquo;Install app&rdquo; by itself after a visit or two.
              </Step>
            </Guide>
          ),
        )}
      </div>

      <section className="space-y-3 rounded-[var(--radius-card)] border border-line bg-white p-5">
        <h2 className="flex items-center gap-2 font-semibold">
          <MonitorSmartphone className="h-4 w-4" aria-hidden="true" /> After you add it
        </h2>
        <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-muted">
          <li>
            Open it from the <b className="text-ink">Marketplace</b> icon on your home screen. It won&apos;t show Safari&apos;s or
            Chrome&apos;s address bar. That&apos;s normal: it works like an app.
          </li>
          <li>
            Use the menu at the bottom (Home, Search, Saved, Me) to move around. On iPhone you can also swipe from the left edge to go
            back.
          </li>
          <li>Sign in once inside the app. On iPhone it keeps its own sign-in, separate from Safari.</li>
          <li>It updates by itself. You never need to reinstall it.</li>
          <li>Vouch requests and review invitations still arrive by email.</li>
        </ul>
      </section>
    </div>
  );
}

function Guide({ title, note, highlight, children }: { title: string; note: string; highlight: boolean; children: ReactNode }) {
  return (
    <section className={cn("rounded-[var(--radius-card)] border bg-white p-5", highlight ? "border-ink" : "border-line")}>
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
        {highlight && <span className="rounded-md bg-ink px-2 py-0.5 text-xs font-semibold text-white">Your phone</span>}
      </div>
      <p className="mt-0.5 text-sm text-muted">{note}</p>
      <ol className="mt-4 space-y-3">{children}</ol>
    </section>
  );
}

function Step({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex gap-3 text-sm leading-6">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-wash text-xs font-semibold">{n}</span>
      <span>{children}</span>
    </li>
  );
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <span className="mx-0.5 inline-grid h-6 w-6 translate-y-1 place-items-center rounded-md border border-line bg-wash" aria-hidden="true">
      {children}
    </span>
  );
}
