// تقريب موحّد لمنزلتين عشريتين — نفس المنطق المستخدَم في
// InvoiceForm.tsx و HomePage.tsx (القسم 6.1 من AI_CONTEXT.md).
export const round2 = (n: number) => Math.round(n * 100) / 100;

// ─── نظام المال: دج بالسنتيم ────────────────────────────────────────────────
// نظام جزائري: كل مبلغ في التطبيق يُعرض بصيغة موحَّدة واحدة — فاصل آلاف ".",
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
export const MONEY_MAX_DIGITS = 9;

// "1234567" → "1.234.567" (نص أرقام فقط بدون إشارة أو كسر)
export const groupThousands = (digits: string): string =>
  digits.replace(/\B(?=(\d{3})+(?!\d))/g, ".");

// صيغة العرض الموحَّدة لأي مبلغ: formatMoney(100000) → "100.000,00".
// نفس تقريب round2 تماماً (Math.round(n * 100)) كي يطابق المعروضُ المحفوظَ.
export function formatMoney(amount: number): string {
  if (!Number.isFinite(amount)) return "0,00";
  const centimes = Math.round(Math.abs(amount) * 100);
  const whole = Math.floor(centimes / 100);
  const fraction = centimes % 100;
  const sign = amount < 0 && centimes > 0 ? "-" : "";
  return `${sign}${groupThousands(String(whole))},${String(fraction).padStart(2, "0")}`;
}

// الأرقام الهندية (٠-٩) والفارسية (۰-۹) → لاتينية، بنفس الطول حرفاً بحرف
// (فيبقى موضع المؤشر صالحاً)، كي لا تُهمَل بصمت إن كتبها لوح مفاتيح عربي.
export const toLatinDigits = (s: string): string =>
  s.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (ch) => String(ch.charCodeAt(0) & 0xf));

// نص حقل المال الخام (بأي فواصل عرض) → أرقام صحيحة فقط، مع عدد الأرقام الواقعة
// يسار المؤشر بعد التنظيف (لاستعادة المؤشر بعد إعادة التنسيق). أي محرف غير رقمي
// (نقطة، فاصلة، حروف) يُتجاهَل: المستخدم لا يكتب الكسر أبداً.
// الأصفار البادئة تُحذف ("007" → "7") مع إبقاء "0" وحدها كقيمة صالحة.
export function parseMoneyInput(
  raw: string,
  caret: number,
): { digits: string; digitsLeftOfCaret: number } {
  const latin = toLatinDigits(raw);
  const allDigits = latin.replace(/\D/g, "");
  const before = latin.slice(0, caret).replace(/\D/g, "").length;
  const stripped = allDigits.replace(/^0+(?=\d)/, "");
  const removedLeadingZeros = allDigits.length - stripped.length;
  const digits = stripped.slice(0, MONEY_MAX_DIGITS);
  return {
    digits,
    digitsLeftOfCaret: Math.min(Math.max(before - removedLeadingZeros, 0), digits.length),
  };
}

// موضع المؤشر في النص المنسَّق بحيث يسبقه بالضبط digitCount رقماً.
export function caretForDigitCount(formatted: string, digitCount: number): number {
  if (digitCount <= 0) return 0;
  let seen = 0;
  for (let i = 0; i < formatted.length; i++) {
    if (formatted[i] >= "0" && formatted[i] <= "9") {
      seen++;
      if (seen === digitCount) return i + 1;
    }
  }
  return formatted.length;
}

// الدنانير الكاملة فقط من نص ملصوق: "1.500,00" و"1500.50" و"1.500" كلها ← "1500".
// خانة المال لا تقبل سنتيماً، والفصل هنا ضروري كي لا تُقرأ ",00" المنسوخة من
// مبلغ منسَّق كرقمين إضافيين (فيتضاعف المبلغ ×100 بصمت). فاصلة/نقطة يليها رقم أو
// رقمان في آخر النص = كسر يُهمَل؛ ثلاثة أرقام بعد الفاصل = فاصل آلاف.
export function wholeDinarsFromText(text: string): string {
  const t = toLatinDigits(text).trim();
  const withoutFraction = t.replace(/[.,]\d{1,2}$/, "");
  return withoutFraction.replace(/\D/g, "");
}
