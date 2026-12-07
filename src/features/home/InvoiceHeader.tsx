import { memo, type CSSProperties } from "react";
import { Store } from "lucide-react";
import { Autocomplete, type Suggestion } from "./fields/Autocomplete";
import { FieldLabel } from "./fields/FieldLabel";
import { FIELD_CSS, FIELD_VARS } from "./fields/fieldStyles";

const HEADER_GRID: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "minmax(0, 1fr) clamp(220px, 24vw, 300px)",
  columnGap: "20px",
  marginBottom: "20px",
};
const LABEL_ROW: CSSProperties = {
  gridColumn: 1,
  gridRow: 1,
  display: "flex",
  alignItems: "flex-start",
  justifyContent: "space-between",
  gap: "12px",
  minWidth: 0,
};
const MERCHANT_CELL: CSSProperties = { ...FIELD_VARS, gridColumn: 1, gridRow: 2 };
const STATUS_BASE: CSSProperties = {
  display: "block",
  minWidth: 0,
  lineHeight: "28px", // نفس ارتفاع أيقونة العنوان
  overflow: "hidden",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  fontSize: "14px",
  fontWeight: 600,
};
const STATUS_OK: CSSProperties = { ...STATUS_BASE, color: "#047857" };
const STATUS_WARN: CSSProperties = { ...STATUS_BASE, color: "#DC2626" };

const BADGE_BASE: CSSProperties = {
  gridColumn: 2,
  gridRow: 2,
  alignSelf: "stretch",
  boxSizing: "border-box",
  minWidth: 0,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  padding: "0 14px",
  borderRadius: "8px", // نفس انحناء خانات الإدخال
  overflow: "hidden",
};
const BADGE_SAVED: CSSProperties = { ...BADGE_BASE, border: "2px solid #93C5FD", backgroundColor: "#EFF6FF" };
const BADGE_NEW: CSSProperties = { ...BADGE_BASE, border: "2px dashed #94A3B8", backgroundColor: "#F8FAFC" };
const BADGE_NUMBER: CSSProperties = {
  fontSize: "22px",
  fontWeight: 800,
  color: "#1E40AF",
  lineHeight: 1.2,
  direction: "ltr",
  unicodeBidi: "isolate",
  userSelect: "all", // نقرة واحدة تحدد الرقم كاملاً للنسخ
  whiteSpace: "nowrap",
};
const BADGE_HINT: CSSProperties = {
  minWidth: 0,
  fontSize: "15px",
  fontWeight: 600,
  color: "#64748B",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
};

// props بسيطة (نص) فلا يُعاد رسمها أثناء الكتابة في بقية الحقول.
const InvoiceNumberBadge = memo(function InvoiceNumberBadge({ number }: { number: string }) {
  return number ? (
    <div style={BADGE_SAVED} title="رقم الفاتورة">
      <span style={BADGE_NUMBER}>{number}</span>
    </div>
  ) : (
    <div style={BADGE_NEW}>
      <span style={BADGE_HINT}>رقم الفاتورة — يُولَّد الرقم تلقائياً</span>
    </div>
  );
});

interface InvoiceHeaderProps {
  merchantName: string;
  merchantId: number | undefined;
  invoiceNumber: string;
  suggestions: Suggestion[];
  onMerchantChange: (val: string) => void;
  onMerchantSelect: (label: string, id?: number) => void;
}

// كل الـ props قيم بسيطة أو دوال بهوية ثابتة، فلا يُعاد رسم الرأس مع ضغطات المنتج/الوزن/السعر.
export const InvoiceHeader = memo(function InvoiceHeader({
  merchantName,
  merchantId,
  invoiceNumber,
  suggestions,
  onMerchantChange,
  onMerchantSelect,
}: InvoiceHeaderProps) {
  const unregistered = !merchantId && merchantName.trim() !== "";
  return (
    <>
      <style>{FIELD_CSS}</style>
      <div style={HEADER_GRID}>
        <div style={LABEL_ROW}>
          <FieldLabel icon={<Store size={17} />}>اسم التاجر</FieldLabel>
          {merchantId ? (
            <span style={STATUS_OK}>✓ تاجر محفوظ</span>
          ) : unregistered ? (
            <span
              title='هذا الاسم غير مسجَّل — اختر تاجراً من القائمة أو سجّله أولاً من صفحة "التجار"'
              style={STATUS_WARN}
            >
              ⚠ غير مسجَّل — اختر من القائمة
            </span>
          ) : null}
        </div>

        <div className="le-f" style={MERCHANT_CELL}>
          <Autocomplete
            value={merchantName}
            onChange={onMerchantChange}
            onSelect={onMerchantSelect}
            suggestions={suggestions}
            placeholder="أدخل اسم التاجر أو ابحث عن موجود..."
          />
        </div>

        <InvoiceNumberBadge number={invoiceNumber} />
      </div>
    </>
  );
});
