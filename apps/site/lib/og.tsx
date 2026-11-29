import { ImageResponse } from "next/og"

export const ogSize = { width: 1200, height: 630 }
export const ogAlt = "Mindmap: a mindmap you build with your keyboard"

// The mark from components/mindmap-mark.tsx, with its colors passed in.
function Mark({ size, fg }: { size: number; fg: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M8 12c3 0 3-6 7-6M8 12c3 0 3 6 7 6" fill="none" stroke={fg} strokeWidth="1.8" strokeLinecap="round" />
      <rect x="2" y="9" width="7" height="6" rx="3" fill={fg} />
      <circle cx="18" cy="6" r="3" fill={fg} />
      <circle cx="18" cy="18" r="3" fill={fg} />
    </svg>
  )
}

export function markImage(size: number) {
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: "#08090a" }}>
        <Mark size={size * 0.62} fg="#f7f8f8" />
      </div>
    ),
    { width: size, height: size },
  )
}

const KEYS = ["Tab", "Enter", "←", "→", "Space"]

// One card for the home page and every docs page. `kicker` replaces
// "by Zakiego" on a docs page, the way ui.md's Social card asks.
export function ogImage({
  kicker,
  title = "A mindmap you build with your keyboard",
  description = "Free and open source, on the web and your desktop",
}: { kicker?: string; title?: string; description?: string } = {}) {
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          width: "100%",
          height: "100%",
          padding: 72,
          background: "#08090a",
          backgroundImage: "radial-gradient(circle at 1px 1px, rgba(255,255,255,0.07) 1px, transparent 0)",
          backgroundSize: "24px 24px",
          color: "#f7f8f8",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Mark size={52} fg="#f7f8f8" />
          <div style={{ fontSize: 36, fontWeight: 600, letterSpacing: "-0.02em" }}>Mindmap</div>
          <div style={{ fontSize: 36, letterSpacing: "-0.02em", color: "#8a8f98" }}>{kicker ?? "by Zakiego"}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 72, lineHeight: 1.06, fontWeight: 500, letterSpacing: "-0.022em", maxWidth: 980 }}>{title}</div>
          <div style={{ display: "flex", fontSize: 32, color: "#8a8f98", maxWidth: 980 }}>{description}</div>
          {!kicker && (
            <div style={{ display: "flex", gap: 12 }}>
              {KEYS.map((key) => (
                <div
                  key={key}
                  style={{ display: "flex", fontSize: 28, color: "#d0d6e0", border: "1px solid #34343a", borderRadius: 10, padding: "6px 18px" }}
                >
                  {key}
                </div>
              ))}
            </div>
          )}
        </div>
        <div style={{ display: "flex", fontSize: 32, color: "#8a8f98" }}>mindmap.zakiego.com</div>
      </div>
    ),
    ogSize,
  )
}
