import { ImageResponse } from "next/og";

// Image d'aperçu des liens partagés (LinkedIn, Slack, messageries) : 1200 × 630
export const alt = "Vercéa : votre expertise, vos mots, vos posts LinkedIn";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: "0 90px", background: "linear-gradient(135deg, #fff1f2 0%, #ffffff 55%, #ffe4e6 100%)", color: "#1b2a4a" }}>
        <div style={{ display: "flex", alignItems: "center" }}>
          <svg width="96" height="96" viewBox="0 0 40 40"><circle cx="20" cy="20" r="20" fill="#F6E3E0" /><path d="M11 14 L20 28 L29 14" stroke="#C2456F" strokeWidth="3.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /><circle cx="29" cy="12" r="2.6" fill="#2E1F33" /></svg>
          <div style={{ marginLeft: 26, fontSize: 56, fontWeight: 800 }}>Vercéa</div>
        </div>
        <div style={{ marginTop: 48, fontSize: 70, fontWeight: 800, lineHeight: 1.1, display: "flex" }}>Votre expertise, vos mots, vos posts</div>
        <div style={{ marginTop: 28, fontSize: 32, color: "#475569", display: "flex" }}>Des posts LinkedIn écrits à partir de ce que vous savez</div>
        <div style={{ position: "absolute", bottom: 48, right: 90, fontSize: 28, color: "#ff5a5f", fontWeight: 700, display: "flex" }}>vercea.app</div>
      </div>
    ),
    { ...size }
  );
}
