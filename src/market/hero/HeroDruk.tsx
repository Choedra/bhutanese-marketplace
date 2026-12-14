"use client";

import dynamic from "next/dynamic";
import { useSyncExternalStore } from "react";
import { DRUK } from "./drukConfig";

const DrukCanvas = dynamic(() => import("./DrukCanvas"), { ssr: false, loading: () => null });

const query = `(min-width: ${DRUK.minWidthPx}px)`;
const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

/**
 * The Druk floating behind the home page hero, on desktop only. On smaller screens nothing is
 * shown and neither its code nor its image is downloaded. Its code loads separately, after the
 * page, so it never delays the headline or the search box.
 * Place it inside a `relative isolate` section (last, so it does not affect spacing).
 */
export function HeroDruk() {
  const wide = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
  return wide ? <DrukCanvas /> : null;
}
