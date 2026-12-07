import test from "node:test";
import assert from "node:assert/strict";
import {
  invoiceTotal,
  lineSubtotal,
  rawTotal,
  totalWeight,
  type InvoiceMathLine,
} from "../src/shared/invoiceMath.ts";

const oldLineSubtotal = (weight: number, price: number) => Math.round(weight * price * 100) / 100;
const oldRawTotal = (lines: readonly InvoiceMathLine[]) =>
  lines.reduce((sum, line) => sum + line.weight * line.price, 0);
const oldInvoiceTotal = (lines: readonly InvoiceMathLine[]) => Math.round(oldRawTotal(lines) * 100) / 100;
const oldTotalWeight = (weights: readonly number[]) =>
  Math.round(weights.reduce((sum, weight) => sum + weight, 0) * 100) / 100;

function random(seed: { value: number }): number {
  seed.value = (seed.value * 1664525 + 1013904223) >>> 0;
  return seed.value / 0x100000000;
}

test("صيغ الإجماليات تطابق الصيغ السابقة بتفاضل واسع", () => {
  const seed = { value: 0x5eed1234 };
  for (let caseIndex = 0; caseIndex < 10_240; caseIndex++) {
    const lines: InvoiceMathLine[] = Array.from(
      { length: Math.floor(random(seed) * 201) },
      () => ({
        weight: Math.floor(random(seed) * 100_000_000) / 100,
        price: Math.floor(random(seed) * 1_000_000_000),
      }),
    );
    assert.ok(Object.is(rawTotal(lines), oldRawTotal(lines)), `raw case ${caseIndex}`);
    assert.ok(Object.is(invoiceTotal(lines), oldInvoiceTotal(lines)), `invoice case ${caseIndex}`);
    assert.ok(Object.is(totalWeight(lines.map((line) => line.weight)), oldTotalWeight(lines.map((line) => line.weight))), `weight case ${caseIndex}`);
    for (const line of lines) {
      assert.ok(Object.is(lineSubtotal(line.weight, line.price), oldLineSubtotal(line.weight, line.price)), `line case ${caseIndex}`);
    }
  }
});

test("صيغ الإجماليات تحافظ على حالات الفاصلة المعروفة", () => {
  const lines = [
    { weight: 0.1, price: 0.2 },
    { weight: 1.005, price: 10 },
    { weight: 999999.99, price: 999999999 },
  ];
  assert.ok(Object.is(rawTotal(lines), oldRawTotal(lines)));
  assert.ok(Object.is(invoiceTotal(lines), oldInvoiceTotal(lines)));
  assert.ok(Object.is(totalWeight(lines.map((line) => line.weight)), oldTotalWeight(lines.map((line) => line.weight))));
});
