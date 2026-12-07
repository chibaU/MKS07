import { memo, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { formStyles } from "./fieldStyles";

export interface Suggestion { id: number; label: string; labelLower: string; }
interface AutocompleteProps { value: string; onChange: (val: string) => void; onSelect: (val: string, id?: number) => void; suggestions: Suggestion[]; placeholder?: string; style?: CSSProperties; }
const VISIBLE_LIMIT = 10;

function AutocompleteInner({ value, onChange, onSelect, suggestions, placeholder, style }: AutocompleteProps) {
  const [open, setOpen] = useState(false); const [highlighted, setHighlighted] = useState(-1); const wrapRef = useRef<HTMLDivElement>(null); const listRef = useRef<HTMLDivElement>(null);
  const suggestionsLen = suggestions.length;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHighlighted(-1);
  }, [suggestionsLen]);
  const filtered = useMemo(() => { if (!value.trim()) return suggestions.slice(0, VISIBLE_LIMIT); const q = value.toLowerCase(); const results: Suggestion[] = []; for (const suggestion of suggestions) { if (suggestion.labelLower.includes(q)) { results.push(suggestion); if (results.length >= VISIBLE_LIMIT) break; } } return results; }, [value, suggestions]);
  const moveHighlight = (next: number) => { setHighlighted(next); const list = listRef.current; const element = list?.children[next] as HTMLElement | undefined; if (!list || !element) return; if (element.offsetTop < list.scrollTop) list.scrollTop = element.offsetTop; else if (element.offsetTop + element.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = element.offsetTop + element.offsetHeight - list.clientHeight; };
  return <div ref={wrapRef} onBlur={(e) => { const rel = e.relatedTarget as Node | null; if (rel && !wrapRef.current?.contains(rel)) setOpen(false); else if (!rel) setTimeout(() => setOpen(false), 150); }} style={{ position: "relative", width: "100%" }}><input style={{ ...formStyles.input, ...style }} value={value} placeholder={placeholder} onChange={(e) => { onChange(e.target.value); setOpen(true); setHighlighted(-1); }} onFocus={() => setOpen(true)} onKeyDown={(e) => { if (!open || filtered.length === 0) return; if (e.key === "ArrowDown") { e.preventDefault(); moveHighlight(Math.min(highlighted + 1, filtered.length - 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); moveHighlight(Math.max(highlighted - 1, 0)); } else if (e.key === "Enter" && highlighted >= 0) { e.preventDefault(); const item = filtered[highlighted]; if (!item) return; onSelect(item.label, item.id); setOpen(false); setHighlighted(-1); } else if (e.key === "Escape") setOpen(false); }} autoComplete="off" />{open && filtered.length > 0 && <div ref={listRef} style={{ position: "absolute", top: "calc(100% + 4px)", right: 0, left: 0, zIndex: 500, backgroundColor: "white", border: "2px solid #CBD5E1", borderRadius: "8px", boxShadow: "0 8px 24px rgba(0,0,0,0.10)", maxHeight: "260px", overflowY: "auto" }}>{filtered.map((item, idx) => <div key={item.id} onMouseDown={(e) => { e.preventDefault(); onSelect(item.label, item.id); setOpen(false); setHighlighted(-1); }} onMouseEnter={() => setHighlighted(idx)} style={{ padding: "12px 16px", cursor: "pointer", fontSize: "16px", color: "#0F172A", fontFamily: "'Cairo', sans-serif", backgroundColor: idx === highlighted ? "#DBEAFE" : "white", borderBottom: idx < filtered.length - 1 ? "1px solid #E2E8F0" : "none" }}>{item.label}</div>)}</div>}</div>;
}
export const Autocomplete = memo(AutocompleteInner);
