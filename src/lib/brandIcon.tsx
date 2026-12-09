import { ImageResponse } from "next/og";

/**
 * The brand mark: a bold "B" followed by the teal trust dot ("B."), white on ink.
 * Drawn as paths so it is the same everywhere, whatever fonts are installed.
 * `src/app/icon.svg` and `src/app/favicon.ico` are this mark too; keep them in step.
 */
export function brandMarkSvg({ rounded = true, scale = 1 }: { rounded?: boolean; scale?: number } = {}) {
  const ink = "#0a0a0a";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
<rect width="64" height="64" rx="${rounded ? 14 : 0}" fill="${ink}"/>
<g transform="translate(32 32) scale(${scale}) translate(-34.5 -32)">
<path fill="#ffffff" d="M13 12H30.5A9.5 9.5 0 0 1 30.5 31H13Z M13 30H32A11 11 0 0 1 32 52H13Z"/>
<path fill="${ink}" d="M22 18.5H30.5A3 3 0 0 1 30.5 24.5H22Z M22 36.5H32A4.5 4.5 0 0 1 32 45.5H22Z"/>
<circle cx="50.5" cy="47" r="5" fill="#14b8a6"/>
</g></svg>`;
}

/**
 * The mark as a square PNG for home screens. Full-bleed (the phone rounds the corners), with the
 * letter shrunk so it stays inside the safe area of round and squircle icon masks.
 */
export function brandIcon(size: number, scale = 0.78) {
  const src = `data:image/svg+xml,${encodeURIComponent(brandMarkSvg({ rounded: false, scale }))}`;
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img>
    <img src={src} width={size} height={size} alt="" />,
    { width: size, height: size },
  );
}
