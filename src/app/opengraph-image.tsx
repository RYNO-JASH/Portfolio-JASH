import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Jash — AI + Full Stack Developer";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 84px",
          backgroundColor: "#F4EFE6",
          color: "#1A1714",
          fontFamily: "sans-serif",
          border: "1px solid #D8CFC2",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 22,
            letterSpacing: "0.18em",
            textTransform: "uppercase",
            color: "#6E655B",
          }}
        >
          <span>JASH PORTFOLIO</span>
          <span style={{ color: "#9A7228" }}>AI + FULL STACK DEVELOPER</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div
            style={{
              fontSize: 96,
              fontWeight: 700,
              letterSpacing: "-0.04em",
              lineHeight: 1,
            }}
          >
            Jash
          </div>
          <div
            style={{
              fontSize: 34,
              lineHeight: 1.35,
              maxWidth: "880px",
              color: "#3A342E",
            }}
          >
            Building intelligent products through software, AI and engineering.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid #D8CFC2",
            paddingTop: "24px",
            fontSize: 20,
            color: "#6E655B",
          }}
        >
          <span>AI &amp; ML · Full Stack · Automation &amp; Systems · Hardware</span>
          <span>Editorial Interactive Portfolio</span>
        </div>
      </div>
    ),
    size,
  );
}
