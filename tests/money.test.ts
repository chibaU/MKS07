import test from "node:test";
import assert from "node:assert/strict";
import {
  caretForDigitCount,
  formatMoney,
  groupThousands,
  MONEY_MAX_DIGITS,
  parseMoneyInput,
  round2,
  wholeDinarsFromText,
} from "../src/shared/money.ts";

test("تنسيق المال يثبت العرض الموحد", () => {
  assert.equal(formatMoney(100000), "100.000,00");
  assert.equal(formatMoney(0), "0,00");
  assert.equal(formatMoney(999999999), "999.999.999,00");
  assert.equal(formatMoney(12.34), "12,34");
  assert.equal(formatMoney(-0.001), "0,00");
  assert.equal(formatMoney(Number.NaN), "0,00");
  assert.equal(formatMoney(Number.POSITIVE_INFINITY), "0,00");
});

test("تجميع الألوف والتقريب", () => {
  assert.equal(groupThousands("1234567"), "1.234.567");
  assert.equal(groupThousands("0"), "0");
  assert.equal(round2(12.345), 12.35);
  assert.equal(round2(-12.345), -12.34);
});

test("تنظيف إدخال المال يحافظ على موضع المؤشر", () => {
  assert.deepEqual(parseMoneyInput("007", 3), { digits: "7", digitsLeftOfCaret: 1 });
  assert.deepEqual(parseMoneyInput("١٢٣", 2), { digits: "123", digitsLeftOfCaret: 2 });
  assert.deepEqual(parseMoneyInput("۱۲۳", 3), { digits: "123", digitsLeftOfCaret: 3 });
  assert.equal(parseMoneyInput("1234567890", 10).digits.length, MONEY_MAX_DIGITS);
  assert.equal(caretForDigitCount("1.234.567", 0), 0);
  assert.equal(caretForDigitCount("1.234.567", 3), 4);
  assert.equal(caretForDigitCount("1.234.567", 99), 9);
});

test("اللصق يستخرج الدنانير الكاملة فقط", () => {
  assert.equal(wholeDinarsFromText("1.500,00"), "1500");
  assert.equal(wholeDinarsFromText("1500.50"), "1500");
  assert.equal(wholeDinarsFromText("1.500"), "1500");
});
