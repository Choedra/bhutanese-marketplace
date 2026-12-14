"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

const ROTATION_MS = 20_000;

/**
 * Native touch swiping and scroll snapping, also operable with a mouse or keyboard.
 * `card`: header and dots in rows of their own. `banner`: arrows and dots float in the
 * bottom-right corner, with the current dot filling up until the next slide. `overlay`: small
 * dots over a photo.
 */
export function SwipeCarousel({
  slides,
  label,
  header,
  autoRotate = false,
  variant = "card",
  className = "",
}: {
  slides: ReactNode[];
  label: string;
  header?: ReactNode;
  autoRotate?: boolean;
  variant?: "card" | "banner" | "overlay";
  className?: string;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const moved = useRef(false);
  const [index, setIndex] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [visible, setVisible] = useState(true);
  const count = slides.length;

  function goTo(next: number) {
    const node = viewport.current;
    if (!node) return;
    node.scrollTo({
      left: ((next + count) % count) * node.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }

  useEffect(() => {
    const visibility = () => setVisible(!document.hidden);
    visibility();
    document.addEventListener("visibilitychange", visibility);
    return () => document.removeEventListener("visibilitychange", visibility);
  }, []);

  const rotating =
    autoRotate && count > 1 && !hovered && !focused && !dragging && visible;

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => {
      const node = viewport.current;
      if (!node) return;
      node.scrollTo({
        left: ((index + 1) % count) * node.clientWidth,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }, ROTATION_MS);
    return () => window.clearTimeout(timer);
  }, [rotating, count, index]);

  // Match the current card's height, including an expanded description, without empty space
  // from taller off-screen cards. Re-align the slide when the viewport changes width.
  useLayoutEffect(() => {
    const node = viewport.current;
    const slide = node?.children[index] as HTMLElement | undefined;
    if (!node || !slide) return;
    let previousWidth = node.clientWidth;
    const resize = () => {
      node.style.height = `${slide.offsetHeight}px`;
      if (node.clientWidth !== previousWidth) {
        previousWidth = node.clientWidth;
        node.scrollTo({ left: index * previousWidth, behavior: "instant" });
      }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(slide);
    observer.observe(node);
    resize();
    return () => observer.disconnect();
  }, [index]);

  return (
    <div
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={count > 1 ? 0 : undefined}
      className={`relative min-w-0 outline-offset-4 focus-visible:outline-2 focus-visible:outline-primary ${className}`}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          setFocused(false);
      }}
      onKeyDown={(event) => {
        if (count < 2 || event.target !== event.currentTarget) return;
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          goTo(index + (event.key === "ArrowRight" ? 1 : -1));
        }
      }}
    >
      {variant === "card" && header && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          {header}
          {count > 1 && (
            <span className="text-xs tabular-nums text-muted">
              {index + 1} / {count}
            </span>
          )}
        </div>
      )}
      {count > 1 && (
        <p className="sr-only">
          Swipe left or right to browse. With the carousel focused, use the left
          and right arrow keys. Automatic rotation pauses while reading or
          interacting.
        </p>
      )}
      <div
        ref={viewport}
        className={`flex items-start overflow-x-auto overflow-y-hidden overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${count > 1 ? "cursor-grab active:cursor-grabbing" : ""}`}
        style={{ scrollSnapType: dragging ? "none" : "x mandatory" }}
        onScroll={(event) => {
          const node = event.currentTarget;
          if (node.clientWidth)
            setIndex(
              Math.min(
                count - 1,
                Math.max(0, Math.round(node.scrollLeft / node.clientWidth)),
              ),
            );
        }}
        onPointerDown={(event) => {
          if (
            count < 2 ||
            event.pointerType !== "mouse" ||
            event.button !== 0 ||
            (event.target as HTMLElement).closest("button,a,input,textarea")
          )
            return;
          event.stopPropagation();
          drag.current = {
            x: event.clientX,
            left: event.currentTarget.scrollLeft,
          };
          moved.current = false;
          setDragging(true);
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!drag.current) return;
          const delta = drag.current.x - event.clientX;
          if (Math.abs(delta) > 8) moved.current = true;
          event.currentTarget.scrollLeft = drag.current.left + delta;
        }}
        onPointerUp={(event) => {
          if (!drag.current) return;
          drag.current = null;
          setDragging(false);
          goTo(
            Math.round(
              event.currentTarget.scrollLeft / event.currentTarget.clientWidth,
            ),
          );
          event.currentTarget.releasePointerCapture(event.pointerId);
        }}
        onPointerCancel={() => {
          drag.current = null;
          setDragging(false);
        }}
        onClickCapture={(event) => {
          if (moved.current) {
            event.preventDefault();
            event.stopPropagation();
            moved.current = false;
          }
        }}
      >
        {slides.map((slide, i) => (
          <div
            key={i}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={i !== index}
            inert={i !== index}
            data-active={i === index}
            className="group/slide min-w-0 shrink-0 basis-full snap-start snap-always"
          >
            {slide}
          </div>
        ))}
      </div>
      {count > 1 && variant === "card" && (
        <div
          className={`flex items-center justify-center gap-2 py-3 ${header ? "border-t border-line" : ""}`}
          aria-hidden="true"
        >
          {slides.map((_, i) => (
            <span
              key={i}
              className={`h-2.5 w-2.5 rounded-full transition-colors ${i === index ? "bg-ink" : "bg-line-strong"}`}
            />
          ))}
          {!header && (
            <span className="ml-2 text-xs text-muted">
              Photo {index + 1} / {count}
            </span>
          )}
        </div>
      )}
      {count > 1 && variant === "overlay" && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5"
          aria-hidden="true"
        >
          {slides.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full shadow-sm transition-all ${i === index ? "w-4 bg-white" : "w-1.5 bg-white/60"}`}
            />
          ))}
        </div>
      )}
      {count > 1 && variant === "banner" && (
        <div className="absolute bottom-5 right-5 flex items-center gap-3 sm:bottom-6 sm:right-6">
          <div className="flex items-center">
            {slides.map((_, i) => (
              <button
                key={i}
                type="button"
                aria-label={`Show ${i + 1} of ${count}`}
                aria-current={i === index || undefined}
                onClick={() => goTo(i)}
                className="group/dot grid h-8 place-items-center px-1"
              >
                {i === index ? (
                  <span
                    key={`${i}-${rotating}`}
                    className="relative h-1.5 w-7 overflow-hidden rounded-full bg-ink/15 transition-all duration-500"
                  >
                    <span
                      className="absolute inset-0 origin-left rounded-full bg-ink"
                      style={
                        rotating
                          ? { animation: `carousel-progress ${ROTATION_MS}ms linear forwards` }
                          : undefined
                      }
                    />
                  </span>
                ) : (
                  <span className="h-1.5 w-1.5 rounded-full bg-ink/20 transition-all duration-300 group-hover/dot:w-3 group-hover/dot:bg-ink/40" />
                )}
              </button>
            ))}
          </div>
          <div className="hidden gap-1.5 sm:flex">
            <button
              type="button"
              aria-label="Previous"
              onClick={() => goTo(index - 1)}
              className="group/arrow grid h-11 w-11 place-items-center rounded-full border border-line-strong bg-white text-ink shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-ink hover:text-white hover:shadow-md active:translate-y-0 active:scale-95"
            >
              <ChevronLeft className="h-4 w-4 transition-transform group-hover/arrow:-translate-x-0.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next"
              onClick={() => goTo(index + 1)}
              className="group/arrow grid h-11 w-11 place-items-center rounded-full border border-line-strong bg-white text-ink shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-ink hover:text-white hover:shadow-md active:translate-y-0 active:scale-95"
            >
              <ChevronRight className="h-4 w-4 transition-transform group-hover/arrow:translate-x-0.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
