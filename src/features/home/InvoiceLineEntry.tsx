/* eslint-disable react-refresh/only-export-components */
import { useMemo, useCallback, useState, type CSSProperties } from "react";
import { Plus, Tag, Scale, Banknote } from "lucide-react";
import type { DraftBox, DraftRow } from "./lib/draft";
import { StaleReferenceError } from "../../data/invoices/references";
import type { Product } from "../../data/products";
import { Autocomplete, type Suggestion } from "./fields/Autocomplete";
import { FieldLabel } from "./fields/FieldLabel";
import { MoneyInput } from "./fields/MoneyInput";
import { FIELD_VARS, formStyles as c } from "./fields/fieldStyles";
import { round2 } from "../../shared/money.ts";
import { safeEvaluateExpression } from "../../shared/safeExpression.ts";
import { useStableCallback } from "../../shared/useStableCallback.ts";
import { emptyBoxesWeight, netWeightOf } from "./lib/weights.ts";
import { LINE_ENTRY_CSS } from "./lineEntryCss";
import { BoxesPanel } from "./BoxesPanel";

// ─── InvoiceLineEntry ────────────────────────────────────────────────────────
// مكوّن "إضافة بند جديد" — يطبّق بالضبط نفس منطق الوزن/الصناديق الموصوف في
// AI_CONTEXT.md القسم 6.1:
//   1. الوزّان يكتب الوزن المُدرَج على الميزان.
//   2. يحدد عدد كل نوع صندوق مستخدَم (عدد صحيح).
//   3. وزن الصناديق الفارغة = مجموع (عدد كل نوع × وزنه الفارغ).
//   4. الوزن الصافي = الوزن المُدرَج − وزن الصناديق الفارغة.
//   5. إذا فاق وزن الصناديق الوزن المُدرَج: رسالة تحذير حمراء + تعطيل الإدراج.
//   6. يلزم اسم منتج مكتوب وتاجر محدَّد فعلياً (merchantSelected) لتفعيل الإدراج.
//   7. الإدراج الآن عملية غير متزامنة تصل فعلياً لقاعدة البيانات (onInsert)؛
//      تصفير الحقول يحدث فقط عند نجاحها — لا فوراً عند الضغط.
//
// يُستخدَم من InvoiceForm.tsx (الصفحة الرئيسية) لكل من إنشاء فاتورة جديدة
// وتعديل فاتورة محفوظة — مسار واحد موحَّد بلا تكرار (الجزء الثاني من المهمة).

export interface EntryState {
  productInput: string;
  productId?: number;
  scaleWeightInput: string;
  // سعر الكيلوغرام: أرقام فقط = دنانير كاملة، بلا فواصل ولا كسر ("1000" تعني
  // 1.000,00 دج — السنتيم ",00" تُضاف دائماً، راجع MoneyInput في InvoiceShared.tsx)
  priceInput: string;
  boxes: DraftBox[];
}

// بناء حالة إدخال فارغة من قائمة الصناديق — بنفس نمط makeDraft في
// InvoiceManager.tsx (لكن للجزء الخاص بسطر واحد فقط، لا فاتورة كاملة).
export function emptyEntry(
  boxes: { id: number; name: string; weight: number }[],
): EntryState {
  return {
    productInput: "",
    scaleWeightInput: "",
    priceInput: "",
    boxes: boxes.map((b) => ({
      id: b.id,
      name: b.name,
      emptyWeight: b.weight,
      countInput: 0,
    })),
  };
}


// ─── التخطيط (CSS فقط: لا state ولا مستمعات resize) ─────────────────────────
// • في RTL أول عنصر في DOM يظهر يميناً: الحقول أولاً (يمين) ثم الصناديق (يسار).
// • الصناديق: 4 في السطر، و3 حين يضيق عرض العمود نفسه (container query لا عرض النافذة).
// • الارتفاع: يتبع ارتفاع الشاشة بين 360 و600px (نحو 4 صفوف كاملة)؛ ما زاد يُمرَّر بالـ scroll.
// • أقل من 1100px (النافذة كلها): يُكدَّس العمودان.
const feedbackBase: CSSProperties = {
  padding: "12px 16px",
  borderRadius: "8px",
  fontSize: "15px",
  fontWeight: 600,
};
const insertBtnBase: CSSProperties = {
  width: "100%",
  boxSizing: "border-box",
  height: "var(--le-action-h)",
  color: "white",
  border: "none",
  borderRadius: "10px",
  fontSize: "17px",
  fontWeight: 700,
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  gap: "10px",
  fontFamily: "'Cairo', sans-serif",
  transition: "all 0.15s",
};

const ui = {
  savedNote: { marginTop: "6px", fontSize: "14px", fontWeight: 600, color: "#047857" },
  weightError: { ...feedbackBase, marginTop: "8px", backgroundColor: "#FEF2F2", border: "2px solid #FECACA", color: "#B91C1C" },
  weightOk: { ...feedbackBase, marginTop: "8px", backgroundColor: "#F0FDF4", border: "2px solid #BBF7D0", color: "#166534" },
  insertArea: { marginTop: "auto", paddingTop: "4px" },
  insertError: { ...feedbackBase, marginBottom: "12px", backgroundColor: "#FEF2F2", border: "2px solid #FECACA", color: "#B91C1C" },
  insertBtn: { ...insertBtnBase, backgroundColor: "#2563EB", cursor: "pointer", boxShadow: "0 4px 14px rgba(37,99,235,0.35)" },
  insertBtnOff: { ...insertBtnBase, backgroundColor: "#93C5FD", cursor: "not-allowed", boxShadow: "none" },
} satisfies Record<string, CSSProperties>;

interface InvoiceLineEntryProps {
  entry: EntryState;
  onChange: (patch: Partial<EntryState>) => void;
  onInsert: (row: DraftRow) => Promise<void>;
  isBusy: boolean;
  merchantSelected: boolean;
  products: Product[];
}

export function InvoiceLineEntry({
  entry,
  onChange,
  onInsert,
  isBusy,
  merchantSelected,
  products,
}: InvoiceLineEntryProps) {
  const [insertError, setInsertError] = useState<string | null>(null);
  // رسالة خطأ خاصة بتقييم حقل "الوزن المُدرَج على الميزان" عند كتابة تعبير
  // حسابي غير صالح (محارف غير مدعومة، صياغة خاطئة، قسمة على صفر، ناتج سالب).
  // منفصلة عن insertError (أخطاء الحفظ في القاعدة)، وتُصفَّر أيضاً مع أي
  // تعديل لأي حقل عبر handleFieldChange (نفس نمط insertError أدناه).
  const [weightInputError, setWeightInputError] = useState<string | null>(null);

  const productSuggestions: Suggestion[] = useMemo(
    () =>
      products.map((p) => ({
        id: p.id,
        label: p.name,
        labelLower: p.name.toLowerCase(),
      })),
    [products],
  );

  // كل تغيير حقل يُصفِّر رسالة خطأ الإدراج السابقة (كما هو مطلوب)، عبر تمرير
  // كل تعديلات الحقول من هنا بدل استدعاء onChange مباشرة.
  const handleFieldChange = useCallback(
    (patch: Partial<EntryState>) => {
      setInsertError(null);
      setWeightInputError(null);
      onChange(patch);
    },
    [onChange],
  );

  // يُستدعى عند onBlur لحقل الوزن المُدرَج، أو عند ضغط Enter داخله (القاعدة
  // المطلوبة: تقييم عند خروج التركيز أو Enter، لا مع كل ضغطة حرف).
  // - نص فارغ: لا شيء يُقيَّم، لا خطأ.
  // - رقم مباشر بسيط (بلا عمليات): يُترَك كما هو دون تغيير — "يُعامل كقيمة
  //   نموذجية للوزن" كما هو مطلوب.
  // - غير ذلك: يُمرَّر لـ safeEvaluateExpression (آمن تماماً، بلا eval).
  //   نتيجة null → تعبير غير صالح. نتيجة سالبة → مرفوضة لأن الوزن لا يمكن أن
  //   يكون سالباً. في الحالتين يبقى النص كما كتبه المستخدم (لا فقدان لما
  //   كتبه، بنفس فلسفة معالجة أخطاء الإدراج في هذا الملف) مع رسالة توضيحية،
  //   ويُمنع "إدراج السطر" (canInsert أدناه) حتى يصحَّح.
  const evaluateScaleWeightInput = useCallback(() => {
    const raw = entry.scaleWeightInput;
    if (!raw.trim()) {
      setWeightInputError(null);
      return;
    }

    if (/^\d+(\.\d+)?$/.test(raw.trim())) {
      // رقم مباشر صحيح/عشري — لا حاجة لتقييم تعبير
      setWeightInputError(null);
      return;
    }

    const result = safeEvaluateExpression(raw);

    if (result === null) {
      setWeightInputError("تعبير غير صالح — تحقّق من الأرقام والعمليات المكتوبة");
      return;
    }
    if (result < 0) {
      setWeightInputError("لا يمكن أن يكون ناتج الوزن سالباً");
      return;
    }

    setWeightInputError(null);
    onChange({ scaleWeightInput: String(round2(result)) });
  }, [entry.scaleWeightInput, onChange]);

  const handleScaleWeightKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault();
        evaluateScaleWeightInput();
      }
    },
    [evaluateScaleWeightInput],
  );

  // هوية ثابتة (useStableCallback) كي تعمل memo على BoxCard؛ الجسم يقرأ دائماً
  // أحدث entry.boxes. الكائنات غير المعدَّلة تحتفظ بهويتها في map.
  const updateBox = useStableCallback((boxId: number, val: string) =>
    handleFieldChange({
      boxes: entry.boxes.map((b) =>
        b.id === boxId
          ? { ...b, countInput: Math.max(0, Math.floor(Number(val) || 0)) }
          : b,
      ),
    }),
  );

  const scaleWeight = useMemo(
    () => parseFloat(entry.scaleWeightInput) || 0,
    [entry.scaleWeightInput],
  );
  const scaleWeightEntered = entry.scaleWeightInput.trim() !== "";

  const totalEmptyWeight = useMemo(
    () => emptyBoxesWeight(entry.boxes),
    [entry.boxes],
  );

  const totalBoxCount = useMemo(
    () => entry.boxes.reduce((sum, b) => sum + b.countInput, 0),
    [entry.boxes],
  );

  const resetBoxes = useCallback(
    () => handleFieldChange({ boxes: entry.boxes.map((b) => ({ ...b, countInput: 0 })) }),
    [entry.boxes, handleFieldChange],
  );

  const boxesExceedScale = scaleWeightEntered && totalEmptyWeight > scaleWeight;

  const netWeight = useMemo(
    () => netWeightOf(scaleWeight, totalEmptyWeight),
    [scaleWeight, totalEmptyWeight],
  );

  // شرط اختيار التاجر إلزامي (نقطة 15 من مهمة الجزء الثاني): بلا تاجر محدَّد
  // فعلياً (merchantSelected) لا يُفعَّل الزر مهما كانت بقية الحقول صحيحة.
  const canInsert = Boolean(
    merchantSelected &&
      entry.productInput.trim() &&
      scaleWeightEntered &&
      !boxesExceedScale &&
      !weightInputError,
  );

  const handleProductChange = useCallback(
    (val: string) => handleFieldChange({ productInput: val, productId: undefined }),
    [handleFieldChange],
  );

  const handleProductSelect = useCallback(
    (label: string, id?: number) =>
      handleFieldChange({ productInput: label, productId: id }),
    [handleFieldChange],
  );

  const handleInsert = useCallback(async () => {
    if (!canInsert || isBusy) {
      return;
    }

    const row: DraftRow = {
      id: Date.now() + Math.random(), // معرّف محلي مؤقت — يُستبدَل بمعرّف حقيقي من القاعدة بعد نجاح onInsert
      product: entry.productInput,
      productId: entry.productId ?? null,
      weight: netWeight,
      price: Number(entry.priceInput) || 0, // أرقام فقط (دنانير كاملة) — انظر EntryState
      boxesSnapshot: entry.boxes
        .filter((b) => b.countInput > 0)
        .map((b) => ({ id: b.id, boxCount: b.countInput, name: b.name })),
    };

    try {
      await onInsert(row);

      // تصفير الحقول فقط في حالة النجاح
      setInsertError(null);
      onChange({
        productInput: "",
        productId: undefined,
        scaleWeightInput: "",
        priceInput: "",
        boxes: entry.boxes.map((b) => ({ ...b, countInput: 0 })),
      });
    } catch (error) {
      console.error("خطأ أثناء إدراج البند:", error);
      // رسالة StaleReferenceError مصمَّمة أصلاً لتُعرَض مباشرة للمستخدم (تشرح
      // بالضبط أن تاجراً أو صندوقاً استُخدِم هنا حُذف في الأثناء)؛ أي خطأ آخر
      // (تقني بحت) يبقى بالرسالة العامة كما كانت.
      setInsertError(
        error instanceof StaleReferenceError
          ? error.message
          : "تعذر إدراج البند، يرجى المحاولة مرة أخرى.",
      );
    }
  }, [entry, netWeight, canInsert, isBusy, onInsert, onChange]);

  const insertDisabled = !canInsert || isBusy;

  return (
    <>
      <style>{LINE_ENTRY_CSS}</style>

      <div className="le-row">
        {/* يمين الشاشة (RTL): الحقول الدائمة، وزر الإدراج مثبَّت أسفل العمود */}
        <div className="le-fields">
          <div className="le-f" style={FIELD_VARS}>
            <FieldLabel icon={<Tag size={17} />}>اسم المنتج</FieldLabel>
            <Autocomplete
              value={entry.productInput}
              onChange={handleProductChange}
              onSelect={handleProductSelect}
              suggestions={productSuggestions}
              placeholder="أدخل اسم المنتج مباشرة أو اختر المقترح..."
            />
            {entry.productId && <div style={ui.savedNote}>✓ منتج محفوظ</div>}
          </div>

          <div className="le-f" style={FIELD_VARS}>
            <FieldLabel icon={<Scale size={17} />}>الوزن المُدرَج على الميزان (كغ)</FieldLabel>
            <input
              type="text"
              inputMode="decimal"
              style={c.input}
              placeholder="مثال: 100 أو 10+20+30"
              value={entry.scaleWeightInput}
              onChange={(e) => handleFieldChange({ scaleWeightInput: e.target.value })}
              onBlur={evaluateScaleWeightInput}
              onKeyDown={handleScaleWeightKeyDown}
            />
            {weightInputError && <div style={ui.weightError}>⚠ {weightInputError}</div>}
            {!weightInputError && scaleWeightEntered && boxesExceedScale && (
              <div style={ui.weightError}>
                ⚠ وزن الصناديق ({round2(totalEmptyWeight).toFixed(2)} كغ)
                يفوق الوزن المُدرَج على الميزان ({scaleWeight.toFixed(2)}{" "}
                كغ) — صحّح عدد الصناديق أو الوزن المُدرَج قبل الإدراج
              </div>
            )}
            {!weightInputError && scaleWeightEntered && !boxesExceedScale && (
              <div style={ui.weightOk}>
                الوزن الصافي: <strong>{netWeight.toFixed(2)} كغ</strong> —
                سيُسجَّل مع هذا السطر
              </div>
            )}
          </div>

          <div className="le-f" style={FIELD_VARS}>
            <FieldLabel icon={<Banknote size={17} />}>سعر المنتج (دج/كغ)</FieldLabel>
            <MoneyInput
              value={entry.priceInput}
              onChange={(digits) => handleFieldChange({ priceInput: digits })}
            />
          </div>

          <div style={ui.insertArea}>
            {insertError && <div style={ui.insertError}>⚠ {insertError}</div>}
            <button
              onClick={handleInsert}
              disabled={insertDisabled}
              style={insertDisabled ? ui.insertBtnOff : ui.insertBtn}
            >
              <Plus size={20} strokeWidth={2.5} />
              {isBusy ? "جارٍ الإدراج..." : "إدراج السطر"}
            </button>
          </div>
        </div>

        {/* يسار الشاشة: الصناديق */}
        <BoxesPanel
          boxes={entry.boxes}
          totalBoxCount={totalBoxCount}
          totalEmptyWeight={totalEmptyWeight}
          onCountChange={updateBox}
          onReset={resetBoxes}
        />
      </div>
    </>
  );
}
