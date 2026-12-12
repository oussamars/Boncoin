import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** Home-screen icon: brand navy with the yellow losange (same as icon.svg, larger and unrounded; iOS rounds it). */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#173F91" }}>
        <div style={{ width: 66, height: 66, background: "#FCD30A", transform: "rotate(45deg)" }} />
      </div>
    ),
    size,
  );
}
