import { ImageResponse } from "next/og";

export const alt = "Bhutanese Marketplace: trusted help in the community";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Default share card for pages without their own photo (home, search). */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#fafafa",
          color: "#0a0a0a",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 90,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", fontSize: 40, fontWeight: 600 }}>
          <div style={{ width: 22, height: 22, borderRadius: 11, background: "#0d9488", marginRight: 18 }} />
          Bhutanese Marketplace
        </div>
        <div style={{ fontSize: 84, fontWeight: 700, lineHeight: 1.05, marginTop: 40, letterSpacing: -2 }}>
          Trusted help from the Bhutanese community.
        </div>
        <div style={{ fontSize: 34, color: "#52525b", marginTop: 36 }}>Food, rides, tutoring and more, across Australia.</div>
      </div>
    ),
    size,
  );
}
