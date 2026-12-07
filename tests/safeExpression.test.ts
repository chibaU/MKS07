import test from "node:test";
import assert from "node:assert/strict";
import { safeEvaluateExpression } from "../src/shared/safeExpression.ts";

test("يقيّم التعبيرات الحسابية المسموحة", () => {
  assert.equal(safeEvaluateExpression("10+20+30"), 60);
  assert.equal(safeEvaluateExpression("50*2"), 100);
  assert.equal(safeEvaluateExpression("2+3*4"), 14);
  assert.equal(safeEvaluateExpression("(2+3)*4"), 20);
  assert.equal(safeEvaluateExpression("-5+10"), 5);
  assert.equal(safeEvaluateExpression(" 10 + 20 "), 30);
});

test("يرفض التعبيرات غير الصالحة", () => {
  for (const expression of ["1/0", "2 3", "1e5", "", "(1", "1..2", "."]) {
    assert.equal(safeEvaluateExpression(expression), null, expression);
  }
});
