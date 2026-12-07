import { memo, useState, type CSSProperties } from "react";
import type { DraftBox } from "./lib/draft";
import { round2 } from "../../shared/money.ts";
import { clampBoxCount, evaluateBoxCountInput } from "./lib/boxCountInput.ts";

// ─── حقل عدد الصناديق: أرقام و + و − فقط ─────────────────────────────────
// القيمة المعتمدة في الـ draft تبقى عدداً صحيحاً ≥ 0. أما نص الحقل أثناء الكتابة فقد ينتهي
// بعلامة معلَّقة ("5+") ولا يُحفَظ إلا محلياً داخل البطاقة.
// السقف 6 خانات: يمنع أن يتحول عدد ضخم إلى صيغة علمية ("1e+21") تدخل فيها علامة +.
// تُنفَّذ العملية فور اكتمال طرفيها ("1+1" ← "2")، ويبقى آخر علامة معلَّقة ("2+").
// علامة قبل أي رقم تُهمَل، وعلامتان متتاليتان: الأخيرة تغلب. الناتج السالب يصير 0.
// ─── بطاقة صندوق واحد ────────────────────────────────────────────────────────
// memo: عند الكتابة في أي حقل آخر (منتج، وزن، سعر) أو تغيير عدد صندوق آخر لا
// تتغير بيانات هذه البطاقة (الكائن box يحتفظ بهويته في updateBox)، فلا يُعاد
// رسمها.
const BoxCard = memo(function BoxCard({
  box,
  onCountChange,
}: {
  box: DraftBox;
  onCountChange: (boxId: number, val: string) => void;
}) {
  const active = box.countInput > 0;
  // الوزن الكلي لهذا النوع = وزن الصندوق الفارغ × العدد المُدخل (بنفس round2 المستخدمة في بقية الشاشة)
  const totalWeight = round2(box.emptyWeight * box.countInput);
  // يُخفى عند عدد فارغ/0، وكذلك لو كان وزن الصندوق الفارغ 0 (لا فائدة من عرض "0 كغ")
  const showTotal = active && totalWeight > 0;

  // النص المؤقت أثناء الكتابة (مثل "5+"). null = غير قيد التحرير، فيُعرَض العدد المعتمد.
  // محلي للبطاقة وحدها، فلا يُعاد رسم غيرها عند كتابة علامة معلَّقة.
  const [draftText, setDraftText] = useState<string | null>(null);
  const shown = draftText ?? (box.countInput > 0 ? String(box.countInput) : "");

  return (
    <div
      className="le-box-card"
      title={box.name}
      style={{
        minWidth: 0,
        padding: "10px 8px",
        borderRadius: "10px",
        border: active ? "1.5px solid #0F766E" : "1.5px solid #E2E8F0",
        backgroundColor: active ? "#F0FDFA" : "#FFFFFF",
        display: "flex",
        flexDirection: "column",
        gap: "10px",
      }}
    >
      <div
        style={{
          minWidth: 0,
          minHeight: "48px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: active ? "#134E4A" : "#1E293B",
          fontSize: "20px",
          fontWeight: 800,
          lineHeight: "26px",
          textAlign: "center",
          overflowWrap: "anywhere",
        }}
      >
        {box.name}
      </div>

      {/* فتحة ثابتة الارتفاع بين الاسم وخانة العدد: تبقى محجوزة حتى حين يكون النص مخفياً،
          فلا تقفز البطاقات ولا يتغيّر ارتفاع الصفوف أثناء الكتابة.
          الهامش السالب يعوّض جزءاً من مسافتَي gap حول الفتحة كي لا يتضخّم ارتفاع البطاقة. */}
      <div
        aria-hidden={!showTotal}
        title={showTotal ? `الإجمالي: ${totalWeight} كغ` : undefined}
        style={{
          height: "18px",
          margin: "-3px 0",
          fontSize: "12px", // يعادل text-xs
          lineHeight: "18px",
          fontWeight: 600,
          color: "#0F766E",
          textAlign: "center",
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
        }}
      >
        {showTotal && (
          <>
            الإجمالي: <bdi>{totalWeight}</bdi> كغ
          </>
        )}
      </div>

      {/* العدد: أرقام و + و − فقط، وتُنفَّذ العملية فور اكتمال طرفيها.
          ↑/↓ للزيادة والإنقاص بالكيبورد */}
      <input
        className="le-box-input"
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={`عدد ${box.name}`}
        value={shown}
        placeholder="0"
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          let raw = e.target.value.replace(/[^0-9+-]/g, "");
          // الحقل يُحدَّد بالكامل عند التركيز، فضغط "+" أو "-" وحدها كان سيمسح العدد.
          // نكمل من الرقم الحالي بدل ذلك ("5" ثم "+" ← "5+").
          if (raw === "+" || raw === "-") {
            const base = /^\d+/.exec(shown)?.[0];
            if (base) raw = base + raw;
          }
          const { text, count } = evaluateBoxCountInput(raw);
          setDraftText(text);
          if (count !== box.countInput) onCountChange(box.id, String(count));
        }}
        onBlur={(e) => {
          // الحساب النهائي من نص الحقل نفسه، ثم إسقاط أي علامة معلَّقة ("2+" ← "2")
          const { count } = evaluateBoxCountInput(e.currentTarget.value);
          if (count !== box.countInput) onCountChange(box.id, String(count));
          setDraftText(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const next = clampBoxCount(box.countInput + (e.key === "ArrowUp" ? 1 : -1));
            setDraftText(null); // يعرض العدد المعتمد ويُسقط أي علامة معلَّقة
            if (next !== box.countInput) onCountChange(box.id, String(next));
          }
        }}
        style={{
          width: "100%",
          height: "38px",
          boxSizing: "border-box",
          borderRadius: "8px",
          border: active ? "1.5px solid #0F766E" : "1.5px solid #CBD5E1",
          backgroundColor: "#FFFFFF",
          color: "#0F172A",
          fontSize: "17px",
          fontWeight: 700,
          textAlign: "center",
          direction: "ltr",
          fontFamily: "'Cairo', sans-serif",
        }}
      />
    </div>
  );
});
const panelStyles = {
  panelHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", minHeight: "24px" },
  panelTitle: { color: "#0F172A", fontSize: "15px", fontWeight: 700 },
  resetBtn: { border: "none", background: "none", color: "#B91C1C", fontSize: "13px", fontWeight: 600, cursor: "pointer", fontFamily: "'Cairo', sans-serif", padding: "2px 6px" },
  emptyNote: { padding: "16px", textAlign: "center", color: "#475569", fontSize: "14px" },
  totalBar: { display: "flex", justifyContent: "space-between", alignItems: "center", boxSizing: "border-box", height: "var(--le-action-h)", marginTop: "auto", padding: "0 14px", backgroundColor: "#0F766E", borderRadius: "10px", color: "#FFFFFF" },
  totalTitle: { fontSize: "14px", fontWeight: 700 },
  totalSub: { fontSize: "12px", color: "#CCFBF1" },
  totalValue: { fontSize: "20px", fontWeight: 700, direction: "ltr" },
} satisfies Record<string, CSSProperties>;

// memo: props كلها قيم بسيطة أو دوال ثابتة الهوية، و`boxes` يحتفظ بهويته ما لم يتغيّر
// عدد صندوق. فلا تُعاد رسم اللوحة (ولا حلقة map على الصناديق) أثناء الكتابة في
// المنتج/الوزن/السعر، بل فقط عند تغيير عدد صندوق أو تصفيرها.
export const BoxesPanel = memo(function BoxesPanel({
  boxes,
  totalBoxCount,
  totalEmptyWeight,
  onCountChange,
  onReset,
}: {
  boxes: DraftBox[];
  totalBoxCount: number;
  totalEmptyWeight: number;
  onCountChange: (boxId: number, val: string) => void;
  onReset: () => void;
}) {
  return (
    <div className="le-boxes">
      <div style={panelStyles.panelHeader}>
        <span style={panelStyles.panelTitle}>الصناديق</span>
        {totalBoxCount > 0 && (
          <button type="button" onClick={onReset} style={panelStyles.resetBtn}>
            تصفير الكل
          </button>
        )}
      </div>

      <div className="le-box-scroll">
        {boxes.length > 0 ? (
          <div className="le-box-grid">
            {boxes.map((box) => (
              <BoxCard key={box.id} box={box} onCountChange={onCountChange} />
            ))}
          </div>
        ) : (
          <div style={panelStyles.emptyNote}>لا توجد صناديق — أضف صناديق من صفحة الصناديق</div>
        )}
      </div>

      <div style={panelStyles.totalBar}>
        <div>
          <div style={panelStyles.totalTitle}>وزن الصناديق الفارغة</div>
          <div style={panelStyles.totalSub}>{totalBoxCount} صندوق</div>
        </div>
        <span style={panelStyles.totalValue}>{round2(totalEmptyWeight).toFixed(2)} كغ</span>
      </div>
    </div>
  );
});
