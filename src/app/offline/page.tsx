import type { Metadata } from "next";
import { Wordmark } from "@/src/ui/Wordmark";

export const metadata: Metadata = { title: "Offline" };

export default function OfflinePage() {
  return (
    <main className="grid min-h-dvh place-items-center px-6 text-center">
      <div className="space-y-3">
        <Wordmark className="text-lg" />
        <h1 className="text-2xl font-semibold tracking-tight">You are offline</h1>
        <p className="text-sm text-muted">Check your connection and try again. Pages you opened recently may still load.</p>
      </div>
    </main>
  );
}
