"use client";

import { useEffect, useRef } from "react";
import { DRUK } from "./drukConfig";

/*
 * The Druk floating beside the home page headline, drawn on a canvas behind the hero's content.
 * Desktop only (HeroDruk does not load it on smaller screens).
 *
 * A gentle ripple runs through the body: the dragon is drawn in thin vertical slices, each nudged
 * up or down by a wave that travels from head to tail (strongest at the tail, still at the head,
 * so the face stays calm). This keeps the original artwork intact with no library to download.
 */

type Box = { x0: number; y0: number; x1: number; y1: number };
type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: number };

const BLEED = 40; // px below the hero the dragon's glow and sparks may reach
// Above the hero, the area may reach up to the top of the page content (just below the site
// header), so a large dragon is never cut off at the top.
const MAX_TOP_BLEED = 1600;
const TAU = Math.PI * 2;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function dot(color: string, size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size * 2;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(size, size, 0, size, size, size);
  grad.addColorStop(0, color);
  grad.addColorStop(0.35, color);
  grad.addColorStop(1, "transparent");
  g.fillStyle = grad;
  g.fillRect(0, 0, size * 2, size * 2);
  return c;
}

export default function DrukCanvas() {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    const section = host?.parentElement;
    const ctx = canvas?.getContext("2d");
    if (!host || !canvas || !section || !ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const img = new Image();
    img.decoding = "async";
    img.src = DRUK.image;

    let disposed = false;
    let ready = false;
    let started = false; // waits until the page has finished its own busy start
    let idleHandle = 0;
    let raf = 0;
    let last = 0;
    let elapsed = 0;
    let inView = true;
    let prevBox: Box | null = null; // what the last frame painted, so only that is cleared

    // Layout, recalculated on resize.
    let cssW = 0;
    let cssH = 0;
    let dpr = 1;
    let dragonW = 0;
    let dragonH = 0;
    let rest = { x: 0, y: 0 };
    let sprite: HTMLCanvasElement | null = null;
    let glow: HTMLCanvasElement | null = null;
    let gold: HTMLCanvasElement | null = null;
    let spriteKey = "";
    const sparkDots = [DRUK.colors.saffron, DRUK.colors.orange, DRUK.colors.white].map((c) => dot(c, 8));

    // Motion state.
    let rotation = 0;
    let spawnDebt = 0;
    const sparks: Spark[] = [];
    const mouse = { x: 0, y: 0, active: false };
    const follow = { x: 0, y: 0 };

    function layout() {
      const rect = section!.getBoundingClientRect();
      cssW = document.documentElement.clientWidth;
      const content = section!.closest("main") ?? document.body;
      const topBleed = clamp(rect.top - content.getBoundingClientRect().top, 0, MAX_TOP_BLEED);
      cssH = rect.height + topBleed + BLEED;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      host!.style.left = `${-rect.left}px`;
      host!.style.top = `${-topBleed}px`;
      host!.style.width = `${cssW}px`;
      host!.style.height = `${cssH}px`;
      // Only resize the canvas (which also wipes it) when its size really changed: the page
      // growing as images load would otherwise cause a hitch.
      const cw = Math.round(cssW * dpr);
      const ch = Math.round(cssH * dpr);
      if (canvas!.width !== cw || canvas!.height !== ch) {
        canvas!.width = cw;
        canvas!.height = ch;
        prevBox = null;
      }

      dragonW = Math.min(DRUK.size.maxPx, cssW * DRUK.size.width);
      dragonH = dragonW * (img.naturalHeight / img.naturalWidth);
      const key = `${dragonW}:${dpr}`;
      if (key !== spriteKey) {
        spriteKey = key;
        buildSprites();
      }

      // Keep the whole dragon inside the area, even with little room above the hero.
      rest = {
        x: DRUK.position.x * cssW,
        y: Math.max(dragonH * 0.6, topBleed + DRUK.position.y * rect.height),
      };
    }

    /** The dragon, its gold lines and its glow, pre-scaled to screen pixels. */
    function buildSprites() {
      sprite = document.createElement("canvas");
      sprite.width = Math.ceil(dragonW * dpr);
      sprite.height = Math.ceil(dragonH * dpr);
      const s = sprite.getContext("2d")!;
      s.imageSmoothingQuality = "high";
      s.drawImage(img, 0, 0, sprite.width, sprite.height);

      // The same dragon with only its ink lines, in gold, for the shimmer across the scales.
      gold = null;
      if (DRUK.shimmer.enabled) {
        gold = document.createElement("canvas");
        gold.width = sprite.width;
        gold.height = sprite.height;
        const data = s.getImageData(0, 0, sprite.width, sprite.height);
        const px = data.data;
        const hex = parseInt(DRUK.shimmer.color.slice(1), 16);
        for (let i = 0; i < px.length; i += 4) {
          const lum = (px[i] + px[i + 1] + px[i + 2]) / 765;
          px[i + 3] = px[i + 3] * clamp((0.8 - lum) / 0.6, 0, 1);
          px[i] = hex >> 16;
          px[i + 1] = (hex >> 8) & 255;
          px[i + 2] = hex & 255;
        }
        gold.getContext("2d")!.putImageData(data, 0, 0);
      }

      // A soft saffron glow behind the body.
      const gs = Math.ceil(dragonW * 1.15);
      glow = document.createElement("canvas");
      glow.width = glow.height = gs;
      const g = glow.getContext("2d")!;
      const grad = g.createRadialGradient(gs / 2, gs / 2, 0, gs / 2, gs / 2, gs / 2);
      grad.addColorStop(0, "rgba(248, 181, 43, 0.45)");
      grad.addColorStop(0.45, "rgba(238, 111, 45, 0.14)");
      grad.addColorStop(1, "rgba(238, 111, 45, 0)");
      g.fillStyle = grad;
      g.fillRect(0, 0, gs, gs);
    }

    /** A spark drifting off near the tip of the tail. */
    function spawn(x: number, y: number) {
      const lx = -dragonW * 0.46;
      const ly = dragonH * 0.3;
      const tx = x + lx * Math.cos(rotation) - ly * Math.sin(rotation);
      const ty = y + lx * Math.sin(rotation) + ly * Math.cos(rotation);
      const back = Math.PI + (Math.random() - 0.5) * 0.9;
      const v = 0.01 + Math.random() * 0.02;
      const max = DRUK.sparks.lifeMs * (0.6 + Math.random() * 0.4);
      sparks.push({
        x: tx + (Math.random() - 0.5) * 14,
        y: ty + (Math.random() - 0.5) * 14,
        vx: Math.cos(back) * v,
        vy: Math.sin(back) * v + 0.008,
        life: max,
        max,
        size: 2 + Math.random() * 4,
        color: Math.random() < 0.55 ? 0 : Math.random() < 0.7 ? 1 : 2,
      });
    }

    /**
     * Paint one frame. `shine` is where the shimmer is along the body (0 = tail, 1 = head, or
     * -1 for none).
     */
    function draw(x: number, y: number, amp: number, t: number, alpha: number, shine = -1) {
      ctx!.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (prevBox) ctx!.clearRect(prevBox.x0, prevBox.y0, prevBox.x1 - prevBox.x0, prevBox.y1 - prevBox.y0);
      else ctx!.clearRect(0, 0, cssW, cssH);
      const box: Box = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      const grow = (cx: number, cy: number, r: number) => {
        box.x0 = Math.min(box.x0, cx - r);
        box.y0 = Math.min(box.y0, cy - r);
        box.x1 = Math.max(box.x1, cx + r);
        box.y1 = Math.max(box.y1, cy + r);
      };

      // Sparks behind the dragon.
      for (const s of sparks) {
        const k = s.life / s.max;
        ctx!.globalAlpha = k * k * 0.9;
        const size = s.size * (0.6 + 0.4 * k);
        ctx!.drawImage(sparkDots[s.color], s.x - size, s.y - size, size * 2, size * 2);
        grow(s.x, s.y, size);
      }

      const reach = Math.max(Math.hypot(dragonW / 2, dragonH / 2 + amp * dragonH), glow ? glow.width / 2 : 0);
      grow(x, y, reach);

      ctx!.globalAlpha = alpha;
      ctx!.translate(x, y);
      ctx!.rotate(rotation);
      if (glow) {
        // A flat oval, so it fades out before the top and bottom of the animation area.
        ctx!.save();
        ctx!.scale(1, 0.55);
        ctx!.drawImage(glow, -glow.width / 2, -glow.height / 2);
        ctx!.restore();
      }
      if (sprite) {
        const slices = amp === 0 ? 1 : DRUK.ripple.slices;
        const sw = sprite.width / slices;
        const dw = dragonW / slices;
        for (let i = 0; i < slices; i++) {
          const u = (i + 0.5) / slices; // 0 = tail, 1 = head
          const envelope = Math.pow(1 - u, 0.7) * (1 - smoothstep(0.6, 0.95, u));
          const offset = amp * dragonH * envelope * Math.sin((TAU * u) / DRUK.ripple.wavelength + DRUK.ripple.speed * t);
          // Each slice overlaps the next by a pixel so no seams show.
          const srcW = Math.min(sw + dpr, sprite.width - i * sw);
          ctx!.drawImage(sprite, i * sw, 0, srcW, sprite.height, -dragonW / 2 + i * dw, -dragonH / 2 + offset, dw + 1, dragonH);
          // The shimmer: the gold lines show through where the light band is passing.
          if (shine >= 0 && gold) {
            const light = Math.exp(-Math.pow((u - shine) / 0.13, 2));
            if (light > 0.03) {
              ctx!.globalAlpha = alpha * light * 0.95;
              ctx!.drawImage(gold, i * sw, 0, srcW, sprite.height, -dragonW / 2 + i * dw, -dragonH / 2 + offset, dw + 1, dragonH);
              ctx!.globalAlpha = alpha;
            }
          }
        }
      }
      ctx!.globalAlpha = 1;
      prevBox = { x0: box.x0 - 3, y0: box.y0 - 3, x1: box.x1 + 3, y1: box.y1 + 3 };
    }

    function frame(now: number) {
      raf = 0;
      if (disposed || !running()) return;
      const dt = last ? Math.min(50, now - last) : 16;
      last = now;
      elapsed += dt;
      const t = elapsed / 1000;
      // Fades in, and the float grows in gently instead of starting with a kick.
      const alpha = smoothstep(0, DRUK.fadeInMs, elapsed);
      const settle = smoothstep(0, 1500, elapsed);

      // Desktop: the dragon leans a little towards the mouse.
      const k = 1 - Math.exp((-DRUK.follow.easing * dt) / 1000);
      if (mouse.active && finePointer) {
        const tx = clamp((mouse.x - rest.x) * DRUK.follow.strength, -DRUK.follow.maxPx, DRUK.follow.maxPx) * settle;
        const ty = clamp((mouse.y - rest.y) * DRUK.follow.strength, -DRUK.follow.maxPx, DRUK.follow.maxPx) * settle;
        follow.x += (tx - follow.x) * k;
        follow.y += (ty - follow.y) * k;
      } else {
        follow.x -= follow.x * k;
        follow.y -= follow.y * k;
      }

      const x = rest.x + Math.sin(t * 0.7) * DRUK.floatPx * 0.6 * settle + follow.x;
      const y = rest.y + Math.sin(t * 0.9) * DRUK.floatPx * settle + follow.y;
      const target = Math.sin(t * 0.45) * 0.025 * settle + follow.x * 0.002;
      rotation += (target - rotation) * (1 - Math.exp(-dt / 140));

      // Now and then, a spark drifts off the tail.
      if (DRUK.sparks.enabled) {
        spawnDebt += (DRUK.sparks.perSecond * dt) / 1000;
        while (spawnDebt >= 1) {
          spawnDebt -= 1;
          spawn(x, y);
        }
      }
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        if (s.life <= 0) {
          sparks.splice(i, 1);
          continue;
        }
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vx *= 0.985;
        s.vy *= 0.99;
      }

      // A golden light sweeping along the scales now and then.
      let shine = -1;
      if (gold) {
        const since = elapsed - DRUK.shimmer.firstAfterMs;
        const phase = since % DRUK.shimmer.everyMs;
        if (since >= 0 && phase < DRUK.shimmer.durationMs) {
          shine = -0.2 + 1.4 * smoothstep(0, 1, phase / DRUK.shimmer.durationMs);
        }
      }

      draw(x, y, DRUK.ripple.amount * settle, t, alpha, shine);
      schedule();
    }

    const running = () => ready && started && !reduced && inView && !document.hidden;
    function schedule() {
      if (!raf && running()) raf = requestAnimationFrame(frame);
    }
    function resume() {
      last = 0; // no jump after a pause: time only passes while visible
      schedule();
    }

    function drawStill() {
      rotation = 0;
      draw(rest.x, rest.y, 0, 0, 1);
    }

    const onResize = () => {
      if (!ready) return;
      layout();
      if (reduced) drawStill();
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(section);
    // Content above the hero (the advert banner loads after the page) moves the hero down
    // without resizing it, so also re-measure whenever the page itself changes height.
    resizeObserver.observe(document.body);
    window.addEventListener("resize", onResize);

    const visibility = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView) resume();
    });
    visibility.observe(section);
    const onVisibility = () => {
      if (!document.hidden) resume();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = host.getBoundingClientRect();
      mouse.x = event.clientX - box.left;
      mouse.y = event.clientY - box.top;
      mouse.active = true;
    };
    const onPointerLeave = () => {
      mouse.active = false;
    };
    if (finePointer && !reduced) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onPointerLeave);
    }

    img
      .decode()
      .catch(() => undefined)
      .then(() => {
        if (disposed || !img.naturalWidth) return;
        ready = true;
        layout();
        if (reduced) {
          drawStill();
          host.style.opacity = "1"; // a plain fade-in, done by CSS
        } else {
          host.style.transition = "none";
          host.style.opacity = "1";
          // Start at a quiet moment, so it doesn't stutter while the page is still loading
          // listings and images. Safari has no requestIdleCallback: a short delay does there.
          const start = () => {
            started = true;
            resume();
          };
          const hasIdle = typeof (window.requestIdleCallback as unknown) === "function";
          idleHandle = hasIdle
            ? window.requestIdleCallback(start, { timeout: 1500 })
            : window.setTimeout(start, 400);
        }
      });

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if ("cancelIdleCallback" in window) window.cancelIdleCallback(idleHandle);
      window.clearTimeout(idleHandle);
      resizeObserver.disconnect();
      visibility.disconnect();
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener("pointerleave", onPointerLeave);
    };
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      className="pointer-events-none absolute -z-10 opacity-0 transition-opacity duration-1000"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
    </div>
  );
}
