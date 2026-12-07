import { memo } from "react";
import { Copy, Trash2 } from "lucide-react";
import type { DraftRow } from "./lib/draft";
import { formatMoney } from "../../shared/money.ts";
import { formStyles as c } from "./fields/fieldStyles";

// ─── صف بند واحد في الجدول ───────────────────────────────────────────────────
// memo: عند الكتابة في أي حقل إدخال (كل ضغطة مفتاح) لا تتغير بيانات الصفوف
// (draft.rows يحتفظ بهويته) ولا الدوال الممرَّرة (هويات ثابتة عبر
// useStableCallback)، فلا يُعاد رسم أي صف. كان كل حرف يُعيد رسم كل الصفوف
// بأيقوناتها وأزرارها.
interface InvoiceRowViewProps {
  row: DraftRow;
  index: number;
  isSelected: boolean;
  disabled: boolean;
  onRowClick: (e: React.MouseEvent<HTMLTableRowElement>, rowId: number, index: number) => void;
  onDuplicate: (row: DraftRow) => void;
  onDelete: (rowId: number) => void;
}

export const InvoiceRowView = memo(function InvoiceRowView({
  row,
  index,
  isSelected,
  disabled,
  onRowClick,
  onDuplicate,
  onDelete,
}: InvoiceRowViewProps) {
  return (
    <tr
      onClick={(e) => onRowClick(e, row.id, index)}
      onMouseDown={(e) => {
        // يمنع تحديد نص المتصفح الافتراضي أثناء Shift+ضغط لتحديد نطاق
        if (e.shiftKey) e.preventDefault();
      }}
      title="اضغط للتحديد — Ctrl+ضغط لتحديد بنود متفرقة، Shift+ضغط لتحديد نطاق متتالٍ"
      style={{
        backgroundColor: isSelected ? "#DBEAFE" : index % 2 === 0 ? "white" : "#FAFBFC",
        cursor: "pointer",
        userSelect: "none",
      }}
    >
      <td style={{ ...c.td, color: "#475569", fontWeight: 600, width: "56px" }}>{index + 1}</td>
      <td style={{ ...c.td, fontWeight: 600 }}>{row.product}</td>
      <td style={c.td}>{row.weight.toFixed(2)}</td>
      <td style={{ ...c.td, color: "#0F766E", fontWeight: 700 }}>{formatMoney(row.price)} دج</td>
      <td style={{ ...c.td, fontSize: "14px", color: "#334155" }}>
        {row.boxesSnapshot && row.boxesSnapshot.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "5px" }}>
            {row.boxesSnapshot.map((bs, idx) => (
              <span
                key={idx}
                style={{
                  backgroundColor: "#F1F5F9",
                  border: "1px solid #E2E8F0",
                  padding: "4px 8px",
                  borderRadius: "4px",
                  fontSize: "13px",
                  fontWeight: 500,
                }}
              >
                {bs.name ?? `#${bs.id}`} ×{bs.boxCount}
              </span>
            ))}
          </div>
        ) : (
          <span style={{ color: "#94A3B8" }}>—</span>
        )}
      </td>
      <td style={{ ...c.td, color: "#2563EB", fontWeight: 700, fontSize: "17px" }}>
        {formatMoney(row.weight * row.price)} دج
      </td>
      <td style={c.td}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          {/* نسخ: يملأ نموذج الإدخال فقط (لا يضيف ولا يحذف) — متاح لكل البنود
              حتى البند الوحيد. يُعطَّل فقط أثناء حفظ بند جارٍ (isSavingLine)
              كي لا يُمحى المنسوخ بتصفير النموذج الذي يعقب نجاح ذلك الحفظ. */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate(row);
            }}
            disabled={disabled}
            title="نسخ البند إلى نموذج الإدخال"
            style={{
              border: "none",
              borderRadius: "6px",
              padding: "8px 14px",
              cursor: disabled ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              fontSize: "14px",
              fontFamily: "'Cairo', sans-serif",
              fontWeight: 600,
              backgroundColor: disabled ? "#F1F5F9" : "#EFF6FF",
              color: disabled ? "#94A3B8" : "#2563EB",
            }}
          >
            <Copy size={15} />
            نسخ
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(row.id);
            }}
            disabled={disabled}
            style={{
              border: "none",
              borderRadius: "6px",
              padding: "8px 14px",
              cursor: disabled ? "not-allowed" : "pointer",
              display: "inline-flex",
              alignItems: "center",
              gap: "5px",
              fontSize: "14px",
              fontFamily: "'Cairo', sans-serif",
              fontWeight: 600,
              backgroundColor: disabled ? "#F1F5F9" : "#FEF2F2",
              color: disabled ? "#94A3B8" : "#DC2626",
            }}
          >
            <Trash2 size={15} />
            حذف
          </button>
        </div>
      </td>
    </tr>
  );
});
