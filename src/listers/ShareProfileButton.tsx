"use client";
import { useState } from "react";
import { Share2 } from "lucide-react";
import { Button, Sheet, toast } from "@/src/ui";
export function ShareProfileButton({ id, name }: { id: string; name: string }) {
  const [manual, setManual] = useState("");
  async function share() {
    const url = new URL(`/listers/${id}`, window.location.origin).href;
    const title = `${name} | Bhutanese Marketplace`;
    if (navigator.share) {
      try {
        await navigator.share({
          title,
          text: `Explore ${name}'s services on Bhutanese Marketplace.`,
          url,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      toast("Profile link copied.");
    } catch {
      setManual(url);
    }
  }
  return (
    <>
      <Button variant="secondary" onClick={() => void share()}>
        <Share2 className="h-4 w-4" />
        Share profile
      </Button>
      <Sheet
        open={!!manual}
        onClose={() => setManual("")}
        title="Share this profile"
      >
        <p className="text-sm text-muted">
          Copy this link to share the lister and their services.
        </p>
        <input
          readOnly
          value={manual}
          onFocus={(event) => event.currentTarget.select()}
          aria-label="Profile link"
          className="mt-4 w-full rounded-lg border border-line p-3 text-sm"
        />
      </Sheet>
    </>
  );
}
