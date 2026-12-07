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

type ExprToken =
  | { kind: "num"; value: number }
  | { kind: "op"; value: "+" | "-" | "*" | "/" }
  | { kind: "paren"; value: "(" | ")" };

function tokenizeExpression(input: string): ExprToken[] | null {
  const tokens: ExprToken[] = [];
  let i = 0;
  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if ((ch >= "0" && ch <= "9") || ch === ".") {
      let j = i;
      let seenDot = false;
      while (j < input.length && ((input[j] >= "0" && input[j] <= "9") || input[j] === ".")) {
        if (input[j] === ".") {
          if (seenDot) return null; // نقطتان عشريتان في نفس الرقم
          seenDot = true;
        }
        j++;
      }
      const numStr = input.slice(i, j);
      if (numStr === ".") return null;
      const value = Number(numStr);
      if (!Number.isFinite(value)) return null;
      tokens.push({ kind: "num", value });
      i = j;
      continue;
    }
    if (ch === "+" || ch === "-" || ch === "*" || ch === "/") {
      tokens.push({ kind: "op", value: ch });
      i++;
      continue;
    }
    if (ch === "(" || ch === ")") {
      tokens.push({ kind: "paren", value: ch });
      i++;
      continue;
    }
    return null; // محرف غير مدعوم — رفض فوري
  }
  return tokens;
}

// Recursive-descent parser: expression := term (('+'|'-') term)*
//                            term       := unary (('*'|'/') unary)*
//                            unary      := ('+'|'-')? primary
//                            primary    := number | '(' expression ')'
function parseTokens(tokens: ExprToken[]): number | null {
  let pos = 0;
  const peek = () => tokens[pos];

  function parsePrimary(): number | null {
    const tok = peek();
    if (!tok) return null;
    if (tok.kind === "num") {
      pos++;
      return tok.value;
    }
    if (tok.kind === "paren" && tok.value === "(") {
      pos++;
      const inner = parseExpr();
      if (inner === null) return null;
      const close = peek();
      if (!close || close.kind !== "paren" || close.value !== ")") return null;
      pos++;
      return inner;
    }
    return null;
  }

  function parseUnary(): number | null {
    const tok = peek();
    if (tok && tok.kind === "op" && (tok.value === "+" || tok.value === "-")) {
      pos++;
      const val = parseUnary();
      if (val === null) return null;
      return tok.value === "-" ? -val : val;
    }
    return parsePrimary();
  }

  function parseTerm(): number | null {
    let left = parseUnary();
    if (left === null) return null;
    for (;;) {
      const tok = peek();
      if (tok && tok.kind === "op" && (tok.value === "*" || tok.value === "/")) {
        pos++;
        const right = parseUnary();
        if (right === null) return null;
        if (tok.value === "*") {
          left = left * right;
        } else {
          if (right === 0) return null; // قسمة على صفر — تعبير غير صالح
          left = left / right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  function parseExpr(): number | null {
    let left = parseTerm();
    if (left === null) return null;
    for (;;) {
      const tok = peek();
      if (tok && tok.kind === "op" && (tok.value === "+" || tok.value === "-")) {
        pos++;
        const right = parseTerm();
        if (right === null) return null;
        left = tok.value === "+" ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  const result = parseExpr();
  if (result === null) return null;
  if (pos !== tokens.length) return null; // رموز متبقية غير مُستهلَكة — تعبير غير صالح
  if (!Number.isFinite(result)) return null;
  return result;
}

/**
 * يُقيِّم تعبيراً حسابياً بسيطاً (أرقام + - * / وأقواس) بأمان تام دون eval.
 * يُرجع الناتج الرقمي عند النجاح، أو null عند أي تعبير غير صالح (محارف غير
 * مسموحة، صياغة خاطئة، قسمة على صفر، ...).
 */
export function safeEvaluateExpression(raw: string): number | null {
  const cleaned = raw.trim();
  if (!cleaned) return null;
  // قائمة سماح صريحة للمحارف قبل أي محاولة تحليل — دفاع إضافي (defense in
  // depth) فوق رفض tokenizeExpression لأي محرف غير معروف أصلاً.
  if (!/^[0-9.+\-*/()\s]+$/.test(cleaned)) return null;

  const tokens = tokenizeExpression(cleaned);
  if (!tokens || tokens.length === 0) return null;
  return parseTokens(tokens);
}
