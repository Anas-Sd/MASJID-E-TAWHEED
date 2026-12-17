import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ size: string }> }
) {
  const { size: rawSize } = await context.params;
  const parsed = Number(rawSize);
  const size = parsed === 192 || parsed === 512 ? parsed : 192;
  const radius = Math.round(size * 0.18);
  const pad = Math.round(size * 0.08);
  const innerSize = size - pad * 2;

  return new ImageResponse(
    (
      <div
        style={{
          width: size,
          height: size,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #0d6342 0%, #052f1e 100%)",
          borderRadius: radius,
          border: `${Math.max(4, Math.round(size * 0.025))}px solid #d4af37`,
        }}
      >
        <div
          style={{
            width: innerSize,
            height: innerSize,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "#fdf7e2",
            borderRadius: Math.round(radius * 0.8),
            border: `${Math.max(3, Math.round(size * 0.02))}px solid #c59b27`,
          }}
        >
          <div
            style={{
              fontSize: Math.round(size * 0.24),
              color: "#094a31",
              fontWeight: 800,
              lineHeight: 1,
              marginBottom: Math.round(size * 0.04),
            }}
          >
            ☪
          </div>
          <div
            style={{
              background: "#7c131a",
              color: "#fdf7e2",
              fontSize: Math.round(size * 0.115),
              fontWeight: 800,
              padding: `${Math.round(size * 0.03)}px ${Math.round(size * 0.08)}px`,
              borderRadius: Math.round(size * 0.05),
              border: `2px solid #d4af37`,
              letterSpacing: 1,
            }}
          >
            TAWHEED
          </div>
        </div>
      </div>
    ),
    {
      width: size,
      height: size,
    }
  );
}
