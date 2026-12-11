import { ImageResponse } from "next/og";

/**
 * The brand mark: a joined lowercase "bm" (the bowl of the b is the first stroke of the m),
 * white on ink, with the teal trust dot top right. Drawn as strokes so it looks the same
 * everywhere, whatever fonts are installed.
 * `src/app/icon.svg` and `src/app/favicon.ico` are this mark too; keep them in step.
 *
 * shape "circle": the round tab icon. shape "square": full-bleed, for home screens, which
 * cut their own shape. `scale` shrinks the mark to keep it inside those masks.
 */
export function brandMarkSvg({ shape = "circle", scale = 1 }: { shape?: "circle" | "square"; scale?: number } = {}) {
  const ink = "#0a0a0a";
  const background =
    shape === "circle" ? `<circle cx="32" cy="32" r="32" fill="${ink}"/>` : `<rect width="64" height="64" fill="${ink}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
${background}
<g transform="translate(32 32) scale(${scale}) translate(-33.5 -30.5)">
<g fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" stroke-linejoin="round">
<path d="M15 15V46"/>
<path d="M15 38a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0 -17 0"/>
<path d="M32 46V38a5 5 0 0 1 10 0V46M42 38a5 5 0 0 1 10 0V46"/>
</g>
<circle cx="50" cy="17" r="5" fill="#0d9488"/>
</g></svg>`;
}

/**
 * The mark as a square PNG for home screens. Full-bleed (the phone rounds the corners), with the
 * letter shrunk so it stays inside the safe area of round and squircle icon masks.
 */
export function brandIcon(size: number, scale = 0.78) {
  const src = `data:image/svg+xml,${encodeURIComponent(brandMarkSvg({ shape: "square", scale }))}`;
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img>
    <img src={src} width={size} height={size} alt="" />,
    { width: size, height: size },
  );
}
