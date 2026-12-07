/* eslint-disable react-refresh/only-export-components */
import {
  useState,
  useRef,
  useEffect,
  useMemo,
  memo,
  type ChangeEvent,
  type ClipboardEvent,
  type CSSProperties,
  type ReactNode,
} from "react";
import {
  caretForDigitCount,
  groupThousands,
  parseMoneyInput,
  toLatinDigits,
  wholeDinarsFromText,
} from "../shared/money.ts";

// ─── وحدة مشتركة ─────────────────────────────────────────────────────────────
// هذا الملف يجمع القطع القابلة لإعادة الاستخدام دون علاقة بمنطق أعمال معيّن:
// أنماط تنسيق الحقول، دالة التقريب، نظام المال (formatMoney + MoneyInput)،
// ومكوّن الـ Autocomplete العام.
// تُستخدَم الآن من كل من InvoiceForm.tsx (الشاشة الموحَّدة لإنشاء/تعديل
// الفاتورة) وInvoiceLineEntry.tsx وHomePage.tsx — مصدر واحد مشترك بدل نسخ
// مكرَّرة من نفس الأنماط/المنطق (الجزء الثاني من المهمة: دمج شاشتي الإنشاء
// والتعديل، وحذف InvoiceEditPanel.tsx الذي كان يستخدمها سابقاً بمفرده).

// نفس كائن الأنماط (c) المُعرَّف في InvoiceForm.tsx — يُصدَّر هنا باسم formStyles
// ملاحظة UI/UX (طلب صريح: تحسين بروز عناصر الصفحة الرئيسية لمستخدم ضعيف
// النظر): تكبير خط شامل + تعميق ألوان النص المكتوم (كانت فاتحة جداً بحيث
// تقارب حد وضوح غير كافٍ على خلفية بيضاء) + حدود أغلظ وأغمق بدل الرمادي
// الفاتح جداً السابق (#E2E8F0) الذي كان بالكاد مرئي. هذه القيم تتحكم في كل
// حقل/بطاقة/جدول عبر الصفحة الرئيسية (تُستورَد من InvoiceForm وHomePage
// وInvoiceLineEntry)، فتغييرها هنا يرفع البروز في كل مكان دفعة واحدة.
export const formStyles = {
  input: {
    padding: "13px 16px",
    borderRadius: "8px",
    border: "2px solid #64748B",
    backgroundColor: "#FFFFFF",
    color: "#0F172A",
    fontSize: "17px",
    outline: "none",
    fontFamily: "'Cairo', sans-serif",
    width: "100%",
    boxSizing: "border-box" as const,
  },
  label: {
    color: "#1E293B",
    fontSize: "16px",
    fontWeight: 700,
    display: "block",
    marginBottom: "8px",
  },
  card: {
    backgroundColor: "#F5F7FF",
    borderRadius: "12px",
    border: "1px solid #C7D2FE",
    padding: "24px 28px",
    marginBottom: "18px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.05)",
  },
  th: {
    backgroundColor: "#F1F5F9",
    color: "#1E293B",
    padding: "13px 16px",
    textAlign: "right" as const,
    fontSize: "15px",
    fontWeight: 700,
    borderBottom: "2px solid #CBD5E1",
  },
  td: {
    padding: "14px 16px",
    borderBottom: "1px solid #E2E8F0",
    color: "#0F172A",
    fontSize: "16px",
  },
} as const;

// ─── هوية حقول الإدخال (الصفحة الرئيسية) ─────────────────────────────────────
// لون واحد هو أزرق التطبيق؛ التمييز بين الحقول بالأيقونة والعنوان لا باللون. التيل محجوز
// للصناديق، والأخضر/الأحمر لرسائل الحالة. الحد داكن عمداً لمستخدم ضعيف النظر.
// يُطبَّق بوضع className="le-f" + style={FIELD_VARS} على غلاف الحقل (مع <style>{FIELD_CSS}</style>)
// لا عبر formStyles.input، كي لا يتغير أي حقل لا يريده (مثل رقم فاتورة مقفل).
export const FIELD_TONE = {
  border: "#7283a5",
  bg: "#F3F7FF",
  ring: "rgba(37,99,235,0.25)",
  tile: "#DBEAFE",
  text: "#1E40AF",
} as const;

export const FIELD_VARS = {
  "--fc": FIELD_TONE.border,
  "--fbg": FIELD_TONE.bg,
  "--ring": FIELD_TONE.ring,
} as CSSProperties;

export const FIELD_CSS = `
  .le-f input { border-color: var(--fc) !important; background-color: var(--fbg) !important; transition: box-shadow .12s, background-color .12s; }
  .le-f input:focus { background-color: #FFFFFF !important; box-shadow: 0 0 0 4px var(--ring); }
  .le-f input + span[aria-hidden="true"] { color: var(--fc) !important; }
  @media (prefers-reduced-motion: reduce) { .le-f input { transition: none !important; } }
`;

export function FieldLabel({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <label
      style={{ ...formStyles.label, display: "flex", alignItems: "center", gap: "8px", color: FIELD_TONE.text }}
    >
      <span
        aria-hidden="true"
        style={{
          width: "28px",
          height: "28px",
          borderRadius: "8px",
          backgroundColor: FIELD_TONE.tile,
          color: FIELD_TONE.text,
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0,
        }}
      >
        {icon}
      </span>
      {children}
    </label>
  );
}

// ─── نظام المال: دج بالسنتيم ────────────────────────────────────────────────
// نظام جزائري: كل مبلغ في التطبيق يُعرض بصيغة موحَّدة واحدة — فاصل آلاف "."،
// فاصلة عشرية ","، ومنزلتان عشريتان دائماً (السنتيم):  100.000,00
//
// • العرض: أي مبلغ (الفاتورة، الأرشيف، الطباعة) يمر عبر formatMoney حصراً —
//   لا toFixed ولا toLocaleString لأي مبلغ. الدالة مكتوبة يدوياً عمداً (بلا Intl)
//   كي لا يتغيّر الناتج باختلاف بيانات اللغة المثبَّتة في WebView2 على Windows.
// • الإدخال: المستخدم يكتب الدنانير الكاملة فقط، والسنتيم ",00" تُضاف دائماً
//   ولا يكتبها (100 ← 100,00 ، 1000 ← 1.000,00) — انظر MoneyInput أدناه.
// • التخزين لم يتغيّر: REAL بالدينار مقرَّب لمنزلتين عبر round2؛ لا migration.

// أقصى عدد أرقام لمبلغ مُدخَل (9 أرقام = حتى 999.999.999 دج) — يبقي الحساب
// (وزن × سعر ثم الجمع) بعيداً عن حدود دقة الأعداد العشرية بفارق كبير.

// "1234567" → "1.234.567" (نص أرقام فقط بدون إشارة أو كسر)

// صيغة العرض الموحَّدة لأي مبلغ: formatMoney(100000) → "100.000,00".
// نفس تقريب round2 تماماً (Math.round(n * 100)) كي يطابق المعروضُ المحفوظَ.

// الأرقام الهندية (٠-٩) والفارسية (۰-۹) → لاتينية، بنفس الطول حرفاً بحرف
// (فيبقى موضع المؤشر صالحاً)، كي لا تُهمَل بصمت إن كتبها لوح مفاتيح عربي.

// نص حقل المال الخام (بأي فواصل عرض) → أرقام صحيحة فقط، مع عدد الأرقام الواقعة
// يسار المؤشر بعد التنظيف (لاستعادة المؤشر بعد إعادة التنسيق). أي محرف غير رقمي
// (نقطة، فاصلة، حروف) يُتجاهَل: المستخدم لا يكتب الكسر أبداً.
// الأصفار البادئة تُحذف ("007" → "7") مع إبقاء "0" وحدها كقيمة صالحة.

// موضع المؤشر في النص المنسَّق بحيث يسبقه بالضبط digitCount رقماً.

// الدنانير الكاملة فقط من نص ملصوق: "1.500,00" و"1500.50" و"1.500" كلها ← "1500".
// خانة المال لا تقبل سنتيماً، والفصل هنا ضروري كي لا تُقرأ ",00" المنسوخة من
// مبلغ منسَّق كرقمين إضافيين (فيتضاعف المبلغ ×100 بصمت). فاصلة/نقطة يليها رقم أو
// رقمان في آخر النص = كسر يُهمَل؛ ثلاثة أرقام بعد الفاصل = فاصل آلاف.

interface MoneyInputProps {
  /** أرقام صحيحة فقط بلا فواصل — دنانير كاملة ("1000" تعني 1.000,00). */
  value: string;
  /** يُستدعى بالأرقام النظيفة فقط، لا بالنص المنسَّق. */
  onChange: (digits: string) => void;
  placeholder?: string;
}

// خانة إدخال مبلغ بالدينار: يكتب المستخدم الدنانير الكاملة فقط فتظهر فوراً
// بفواصل الآلاف (1000 → 1.000)، بينما ",00" (السنتيم) ثابتة تُعرَض بجانبها ولا
// تُكتَب — فهي جزء من النظام لا من الإدخال. الحالة الخارجية (value) أرقام فقط.
export function MoneyInput({ value, onChange, placeholder = "0" }: MoneyInputProps) {
  // نكتب النص المنسَّق وموضع المؤشر مباشرةً داخل معالج الحدث (متزامناً)، لا لاحقاً.
  // السبب: React يعيد تعيين قيمة الحقل المتحكَّم به بعد كل إعادة تنسيق فيقفز المؤشر
  // إلى آخره، وأي إصلاح مؤجَّل (requestAnimationFrame/effect) يتسابق مع ما يأتي
  // بعده — ضغطة أخرى أو تحديد (Ctrl+A) أو نقرة — فيُفسده (ثبت بالاختبار على
  // Chromium حقيقي: تحديد الكل ثم كتابة رقم كان يُلغي التحديد). هنا يطابق DOM
  // بالضبط ما سيرسمه React فلا يعيد كتابته ويبقى المؤشر في مكانه.
  const commit = (el: HTMLInputElement, digits: string, digitsLeft: number) => {
    const formatted = groupThousands(digits);
    if (el.value !== formatted) el.value = formatted;
    const pos = caretForDigitCount(formatted, digitsLeft);
    el.setSelectionRange(pos, pos);
    // إدخال لم يغيّر الأرقام (محرف غير رقمي تم تجاهله، صفر بادئ زائد، حذف فاصل
    // آلاف) = لا عملية: لا نستدعي onChange كي لا تُمسح رسائل الخطأ الظاهرة في
    // حقول أخرى (handleFieldChange).
    if (digits !== value) onChange(digits);
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const el = e.currentTarget;
    const { digits, digitsLeftOfCaret } = parseMoneyInput(
      el.value,
      el.selectionStart ?? el.value.length,
    );
    commit(el, digits, digitsLeftOfCaret);
  };

  const handlePaste = (e: ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = wholeDinarsFromText(e.clipboardData.getData("text"));
    if (!pasted) return;

    // استبدال المحدَّد (أو الإدراج عند المؤشر) داخل الأرقام النظيفة.
    const el = e.currentTarget;
    const start = el.selectionStart ?? el.value.length;
    const end = el.selectionEnd ?? start;
    const countDigits = (text: string) => toLatinDigits(text).replace(/\D/g, "").length;
    const left = countDigits(el.value.slice(0, start));
    const right = countDigits(el.value.slice(end));
    const merged =
      value.slice(0, left) + pasted + (right > 0 ? value.slice(value.length - right) : "");

    const { digits, digitsLeftOfCaret } = parseMoneyInput(merged, left + pasted.length);
    commit(el, digits, digitsLeftOfCaret);
  };

  return (
    <div style={{ position: "relative", width: "100%" }}>
      <input
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={groupThousands(value)}
        placeholder={placeholder}
        onChange={handleChange}
        onPaste={handlePaste}
        // إفلات نص بالسحب يتجاوز معالجة اللصق فيُقرأ "1.500,00" كـ150000 — يُمنع.
        onDrop={(e) => e.preventDefault()}
        // الأرقام تُقرأ يساراً-إلى-يمين حتى داخل صفحة RTL؛ محاذاة يمين مع حشوة
        // تفسح مكان ",00" الثابتة (عرضها ≈ 20px + 14px هامش) بفراغ صغير فتُقرأ كمبلغ واحد: 1.000,00
        style={{
          ...formStyles.input,
          direction: "ltr",
          textAlign: "right",
          paddingRight: "50px",
        }}
      />
      <span
        aria-hidden="true"
        style={{
          position: "absolute",
          top: 0,
          bottom: 0,
          right: "16px",
          display: "flex",
          alignItems: "center",
          direction: "ltr",
          color: "#475569",
          fontSize: "17px",
          fontWeight: 600,
          fontFamily: "'Cairo', sans-serif",
          pointerEvents: "none",
          userSelect: "none",
        }}
      >
        ,00
      </span>
    </div>
  );
}

// ─── تقييم آمن لتعبير حسابي بسيط ────────────────────────────────────────────
// يُستخدَم من حقل "الوزن المُدرَج على الميزان" في InvoiceLineEntry.tsx لدعم
// كتابة تعبيرات مثل "10+20+30" أو "50*2" بدل رقم مباشر فقط.
//
// تنبيه أمني متعمَّد: هذا محلِّل (parser) مكتوب يدوياً بالكامل — لا يستخدم
// eval() ولا new Function() إطلاقاً. أي نص لا يتطابق حرفياً مع أرقام/عمليات/
// أقواس مسموحة يُرفَض فوراً قبل أي محاولة تقييم، لذلك لا يوجد أي مسار يسمح
// بتنفيذ كود JS عشوائي مهما كان محتوى الحقل.
//
// النحو المدعوم: أرقام عشرية، + - * /، أقواس، وعامل أحادي (+/-) قبل رقم أو قوس.
// القسمة على صفر تُعامَل كتعبير غير صالح (null) بدل إرجاع Infinity/NaN.
// إرجاع null يعني "تعبير غير صالح" — على المستدعي إظهار رسالة خطأ مناسبة
// بدل استخدام الناتج.

// Recursive-descent parser: expression := term (('+'|'-') term)*
//                            term       := unary (('*'|'/') unary)*
//                            unary      := ('+'|'-')? primary
//                            primary    := number | '(' expression ')'
/**
 * يُقيِّم تعبيراً حسابياً بسيطاً (أرقام + - * / وأقواس) بأمان تام دون eval.
 * يُرجع الناتج الرقمي عند النجاح، أو null عند أي تعبير غير صالح (محارف غير
 * مسموحة، صياغة خاطئة، قسمة على صفر، ...).
 */
export interface Suggestion {
  id: number;
  label: string;
  labelLower: string;
}

interface AutocompleteProps {
  value: string;
  onChange: (val: string) => void;
  onSelect: (val: string, id?: number) => void;
  suggestions: Suggestion[];
  placeholder?: string;
  style?: React.CSSProperties;
}

const VISIBLE_LIMIT = 10;

function AutocompleteInner({
  value,
  onChange,
  onSelect,
  suggestions,
  placeholder,
  style,
}: AutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);
  const wrapRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const suggestionsLen = suggestions.length;
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHighlighted(-1);
  }, [suggestionsLen]);

  const filtered = useMemo(() => {
    if (!value.trim()) return suggestions.slice(0, VISIBLE_LIMIT);
    const q = value.toLowerCase();
    const results: Suggestion[] = [];
    for (const s of suggestions) {
      if (s.labelLower.includes(q)) {
        results.push(s);
        if (results.length >= VISIBLE_LIMIT) break;
      }
    }
    return results;
  }, [value, suggestions]);

  const handleBlur = (e: React.FocusEvent) => {
    const rel = e.relatedTarget as Node | null;
    if (rel && !wrapRef.current?.contains(rel)) {
      setOpen(false);
    } else if (!rel) {
      setTimeout(() => setOpen(false), 150);
    }
  };

  // تمييز عنصر عبر أسهم الكيبورد مع إبقائه ظاهراً داخل القائمة. يحرّك scrollTop
  // للقائمة وحدها، ولا يستخدم scrollIntoView لأنه يحرّك كل أسلاف العنصر (الصفحة
  // نفسها)، وهذا مع مرور الماوس فوق عنصر كان يولّد حلقة تمرير↔hover. مرور الماوس
  // صار تمييزاً بصرياً فقط (onMouseEnter يضبط highlighted بلا تمرير).
  const moveHighlight = (next: number) => {
    setHighlighted(next);
    const list = listRef.current;
    const el = list?.children[next] as HTMLElement | undefined;
    if (!list || !el) return;
    if (el.offsetTop < list.scrollTop) {
      list.scrollTop = el.offsetTop;
    } else if (el.offsetTop + el.offsetHeight > list.scrollTop + list.clientHeight) {
      list.scrollTop = el.offsetTop + el.offsetHeight - list.clientHeight;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!open || filtered.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      moveHighlight(Math.min(highlighted + 1, filtered.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      moveHighlight(Math.max(highlighted - 1, 0));
    } else if (e.key === "Enter" && highlighted >= 0) {
      e.preventDefault();
      const item = filtered[highlighted];
      if (!item) return;
      onSelect(item.label, item.id);
      setOpen(false);
      setHighlighted(-1);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  return (
    <div
      ref={wrapRef}
      onBlur={handleBlur}
      style={{ position: "relative", width: "100%" }}
    >
      <input
        style={{ ...formStyles.input, ...style }}
        value={value}
        placeholder={placeholder}
        onChange={(e) => {
          onChange(e.target.value);
          setOpen(true);
          setHighlighted(-1);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={handleKeyDown}
        autoComplete="off"
      />
      {open && filtered.length > 0 && (
        <div
          ref={listRef}
          style={{
            position: "absolute",
            top: "calc(100% + 4px)",
            right: 0,
            left: 0,
            zIndex: 500,
            backgroundColor: "white",
            border: "2px solid #CBD5E1",
            borderRadius: "8px",
            boxShadow: "0 8px 24px rgba(0,0,0,0.10)",
            maxHeight: "260px",
            overflowY: "auto",
          }}
        >
          {filtered.map((item, idx) => (
            <div
              key={item.id}
              onMouseDown={(e) => {
                e.preventDefault();
                onSelect(item.label, item.id);
                setOpen(false);
                setHighlighted(-1);
              }}
              onMouseEnter={() => setHighlighted(idx)}
              style={{
                padding: "12px 16px",
                cursor: "pointer",
                fontSize: "16px",
                color: "#0F172A",
                fontFamily: "'Cairo', sans-serif",
                backgroundColor: idx === highlighted ? "#DBEAFE" : "white",
                borderBottom:
                  idx < filtered.length - 1 ? "1px solid #E2E8F0" : "none",
              }}
            >
              {item.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export const Autocomplete = memo(AutocompleteInner);
