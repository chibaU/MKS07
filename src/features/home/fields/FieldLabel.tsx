import type { ReactNode } from "react";
import { FIELD_TONE, formStyles } from "./fieldStyles";

export function FieldLabel({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return <label style={{ ...formStyles.label, display: "flex", alignItems: "center", gap: "8px", color: FIELD_TONE.text }}><span aria-hidden="true" style={{ width: "28px", height: "28px", borderRadius: "8px", backgroundColor: FIELD_TONE.tile, color: FIELD_TONE.text, display: "inline-flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>{icon}</span>{children}</label>;
}
