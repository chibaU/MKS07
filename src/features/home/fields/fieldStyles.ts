import type { CSSProperties } from "react";

export const formStyles = {
  input: { padding: "13px 16px", borderRadius: "8px", border: "2px solid #64748B", backgroundColor: "#FFFFFF", color: "#0F172A", fontSize: "17px", outline: "none", fontFamily: "'Cairo', sans-serif", width: "100%", boxSizing: "border-box" as const },
  label: { color: "#1E293B", fontSize: "16px", fontWeight: 700, display: "block", marginBottom: "8px" },
  card: { backgroundColor: "#F5F7FF", borderRadius: "12px", border: "1px solid #C7D2FE", padding: "24px 28px", marginBottom: "18px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" },
  th: { backgroundColor: "#F1F5F9", color: "#1E293B", padding: "13px 16px", textAlign: "right" as const, fontSize: "15px", fontWeight: 700, borderBottom: "2px solid #CBD5E1" },
  td: { padding: "14px 16px", borderBottom: "1px solid #E2E8F0", color: "#0F172A", fontSize: "16px" },
} as const;

export const FIELD_TONE = { border: "#7283a5", bg: "#F3F7FF", ring: "rgba(37,99,235,0.25)", tile: "#DBEAFE", text: "#1E40AF" } as const;
export const FIELD_VARS = { "--fc": FIELD_TONE.border, "--fbg": FIELD_TONE.bg, "--ring": FIELD_TONE.ring } as CSSProperties;
export const FIELD_CSS = `
  .le-f input { border-color: var(--fc) !important; background-color: var(--fbg) !important; transition: box-shadow .12s, background-color .12s; }
  .le-f input:focus { background-color: #FFFFFF !important; box-shadow: 0 0 0 4px var(--ring); }
  .le-f input + span[aria-hidden="true"] { color: var(--fc) !important; }
  @media (prefers-reduced-motion: reduce) { .le-f input { transition: none !important; } }
`;
