import { ImageResponse } from "next/og";

/**
 * The app icon from the designer's brand files (`web-icons/icon.svg`): the linked knot, white and
 * pale teal, on brand teal. Two changes from that file: the knot is centred (it sat 36 units low),
 * and home-screen icons are full-bleed squares, because iPhones turn transparent corners black.
 * `src/app/icon.svg` and `src/app/favicon.ico` are this icon too; keep them in step.
 *
 * shape "rounded": the tab icon. shape "square": for home screens, which cut their own shape.
 * `scale` shrinks the knot about the centre.
 */
export function brandMarkSvg({ shape = "rounded", scale = 1 }: { shape?: "rounded" | "square"; scale?: number } = {}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
<rect width="512" height="512" rx="${shape === "rounded" ? 112 : 0}" fill="#0F8A7E"/>
<g transform="translate(256 256) scale(${scale}) translate(-256 -256) translate(76 130) scale(3.6)">
<rect x="12" y="15" width="40" height="40" rx="8" transform="rotate(45 32 35)" fill="none" stroke="#FFFFFF" stroke-width="9"/>
<rect x="48" y="15" width="40" height="40" rx="8" transform="rotate(45 68 35)" fill="none" stroke="#BFEAE3" stroke-width="9"/>
</g></svg>`;
}

/**
 * The icon as a square PNG for home screens. Full-bleed (the phone rounds the corners). At full size
 * the knot already sits inside the safe area of round and squircle icon masks.
 */
export function brandIcon(size: number, scale = 1) {
  const src = `data:image/svg+xml,${encodeURIComponent(brandMarkSvg({ shape: "square", scale }))}`;
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img>
    <img src={src} width={size} height={size} alt="" />,
    { width: size, height: size },
  );
}
