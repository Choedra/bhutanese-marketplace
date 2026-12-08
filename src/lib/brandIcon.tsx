import { ImageResponse } from "next/og";

/** The app icon: a white "B" with the teal trust dot on ink. Full-bleed so it also works as a maskable icon. */
export function brandIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0a0a0a",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        <div style={{ color: "#ffffff", fontSize: size * 0.56, fontWeight: 700, lineHeight: 1, display: "flex" }}>B</div>
        <div
          style={{
            position: "absolute",
            width: size * 0.12,
            height: size * 0.12,
            borderRadius: "50%",
            background: "#0d9488",
            right: size * 0.27,
            top: size * 0.26,
          }}
        />
      </div>
    ),
    { width: size, height: size },
  );
}
