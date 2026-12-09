"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

const dayFormat = new Intl.DateTimeFormat("en-AU", { day: "numeric", month: "short", timeZone: "UTC" });
const longDayFormat = new Intl.DateTimeFormat("en-AU", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const number = new Intl.NumberFormat("en-AU");

/** Width of an element, kept up to date as the layout changes. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, width] as const;
}

/** A rounded axis maximum and three evenly spaced ticks above zero. */
function niceTicks(max: number) {
  if (max <= 0) return [0, 1, 2, 3];
  const step0 = max / 3;
  const magnitude = 10 ** Math.floor(Math.log10(step0));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * magnitude).find((s) => s >= step0) ?? 10 * magnitude;
  const integerStep = Math.max(1, Math.ceil(step));
  return [0, integerStep, integerStep * 2, integerStep * 3];
}

export interface SeriesPoint {
  /** YYYY-MM-DD (UTC). */
  date: string;
  value: number;
}

/**
 * One series over time: a 2px line over a light area, recessive grid, and a crosshair that snaps
 * to the nearest day on hover, touch or arrow keys. The values are also in the table view.
 */
export function AreaChart({ points, label, unit }: { points: SeriesPoint[]; label: string; unit: string }) {
  const [wrapper, width] = useWidth<HTMLDivElement>();
  const [active, setActive] = useState<number | null>(null);
  const gradientId = useId();
  const height = 220;
  const pad = { top: 12, right: 12, bottom: 28, left: 36 };
  const innerWidth = Math.max(0, width - pad.left - pad.right);
  const innerHeight = height - pad.top - pad.bottom;

  const ticks = niceTicks(Math.max(...points.map((p) => p.value), 0));
  const yMax = ticks[ticks.length - 1];
  const x = (i: number) => pad.left + (points.length <= 1 ? innerWidth / 2 : (i / (points.length - 1)) * innerWidth);
  const y = (v: number) => pad.top + innerHeight - (v / yMax) * innerHeight;

  const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  const area = points.length ? `${line} L${x(points.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z` : "";

  // About five date labels, always including the last day.
  const labelEvery = Math.max(1, Math.ceil(points.length / 5));
  const xLabels = points
    .map((p, i) => ({ i, date: p.date }))
    .filter(({ i }) => (points.length - 1 - i) % labelEvery === 0);

  const pick = (event: PointerEvent<SVGSVGElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const px = event.clientX - box.left - pad.left;
    const i = Math.round((px / Math.max(1, innerWidth)) * (points.length - 1));
    setActive(Math.min(points.length - 1, Math.max(0, i)));
  };

  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!points.length) return;
    const current = active ?? points.length - 1;
    if (event.key === "ArrowLeft") setActive(Math.max(0, current - 1));
    else if (event.key === "ArrowRight") setActive(Math.min(points.length - 1, current + 1));
    else if (event.key === "Home") setActive(0);
    else if (event.key === "End") setActive(points.length - 1);
    else return;
    event.preventDefault();
  };

  const point = active === null ? null : points[active];
  const tooltipLeft = active === null ? 0 : Math.min(Math.max(x(active), 70), Math.max(70, width - 70));

  return (
    <div ref={wrapper} className="relative">
      {width > 0 && (
        <svg
          width={width}
          height={height}
          role="img"
          aria-label={`${label}. Use the arrow keys to read each day.`}
          tabIndex={0}
          className="block touch-pan-y rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ink/20"
          onPointerMove={pick}
          onPointerDown={pick}
          onPointerLeave={() => setActive(null)}
          onKeyDown={onKey}
          onFocus={() => setActive((current) => current ?? points.length - 1)}
          onBlur={() => setActive(null)}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="var(--color-chart)" stopOpacity="0.18" />
              <stop offset="100%" stopColor="var(--color-chart)" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y(tick)}
                y2={y(tick)}
                stroke="var(--color-line)"
                strokeDasharray={tick === 0 ? undefined : "2 4"}
              />
              <text x={pad.left - 8} y={y(tick)} dy="0.32em" textAnchor="end" className="fill-faint text-[11px] tabular-nums">
                {number.format(tick)}
              </text>
            </g>
          ))}

          {xLabels.map(({ i, date }) => (
            <text
              key={date}
              x={x(i)}
              y={height - 8}
              textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
              className="fill-faint text-[11px]"
            >
              {dayFormat.format(new Date(date))}
            </text>
          ))}

          <path d={area} fill={`url(#${gradientId})`} />
          <path d={line} fill="none" stroke="var(--color-chart)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />

          {point && active !== null && (
            <g pointerEvents="none">
              <line x1={x(active)} x2={x(active)} y1={pad.top} y2={y(0)} stroke="var(--color-ink)" strokeOpacity={0.25} />
              <circle cx={x(active)} cy={y(point.value)} r={5} fill="var(--color-chart)" stroke="var(--color-white)" strokeWidth={2} />
            </g>
          )}
        </svg>
      )}

      {point && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 rounded-lg border border-line bg-white px-3 py-2 text-left shadow-md"
          style={{ left: tooltipLeft }}
          role="status"
        >
          <p className="text-base font-semibold tabular-nums">
            {number.format(point.value)} <span className="text-sm font-normal text-muted">{unit}</span>
          </p>
          <p className="text-xs text-muted">{longDayFormat.format(new Date(point.date))}</p>
        </div>
      )}
    </div>
  );
}

export interface BarItem {
  label: string;
  value: number;
  href?: string;
}

/**
 * Horizontal bars for comparing a handful of categories: label, a single-colour bar with a
 * rounded end, and the value written beside it, so nothing depends on hovering.
 */
export function BarList({ items, emptyText = "Nothing to show yet." }: { items: BarItem[]; emptyText?: string }) {
  const max = Math.max(...items.map((item) => item.value), 0);
  if (items.length === 0) return <p className="text-sm text-muted">{emptyText}</p>;
  return (
    <ul className="space-y-1">
      {items.map((item) => {
        const share = max > 0 ? (item.value / max) * 100 : 0;
        const body = (
          <>
            <span className="w-2/5 max-w-44 shrink-0 truncate text-sm">{item.label}</span>
            <span className="relative h-6 flex-1">
              {item.value > 0 && (
                <span
                  className="absolute inset-y-0 left-0 rounded-r-[4px] bg-chart"
                  style={{ width: `max(4px, ${share}%)` }}
                  aria-hidden="true"
                />
              )}
            </span>
            <span className="w-10 shrink-0 text-right text-sm font-semibold tabular-nums">{number.format(item.value)}</span>
          </>
        );
        return (
          <li key={item.label}>
            {item.href ? (
              <Link href={item.href} className="flex min-h-10 items-center gap-3 rounded-lg px-2 hover:bg-wash">
                {body}
              </Link>
            ) : (
              <div className="flex min-h-10 items-center gap-3 px-2">{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
