import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Kiraya Guard — Protect Your Rental Deposit in Pakistan";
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
          padding: "64px",
          background: "#FAF8F5",
          color: "#1B2A22",
          fontFamily: "sans-serif",
          border: "12px solid #0E6B47",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              width: "48px",
              height: "48px",
              borderRadius: "10px",
              background: "#0E6B47",
              color: "#FAF8F5",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "26px",
              fontWeight: 700,
            }}
          >
            K
          </div>
          <div style={{ fontSize: "28px", fontWeight: 700, color: "#0E6B47" }}>
            Kiraya Guard
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: "56px", fontWeight: 700, lineHeight: 1.15 }}>
            Protect Your Rental Deposit in Pakistan
          </div>
          <div style={{ fontSize: "26px", color: "#4A5A52", lineHeight: 1.4 }}>
            Lease clause review · Timestamped room inspection · Move-out comparison · Bilingual (EN / اردو)
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            fontSize: "20px",
            color: "#6B7B73",
            borderTop: "2px solid #E5DFD5",
            paddingTop: "20px",
          }}
        >
          <span>kirayaguard.ashanpicture.workers.dev</span>
          <span>Punjab · Sindh · Islamabad</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
