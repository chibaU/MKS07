import test from "node:test";
import assert from "node:assert/strict";
import { evaluateBoxCountInput } from "../src/features/home/lib/boxCountInput.ts";

test("حقل عدد الصناديق يحافظ على الصيغ المؤقتة", () => {
  assert.deepEqual(evaluateBoxCountInput("5+"), { text: "5+", count: 5 });
  assert.deepEqual(evaluateBoxCountInput("1+1"), { text: "2", count: 2 });
  assert.deepEqual(evaluateBoxCountInput("+5"), { text: "5", count: 5 });
  assert.deepEqual(evaluateBoxCountInput("5+-2"), { text: "3", count: 3 });
  assert.deepEqual(evaluateBoxCountInput("1-9"), { text: "0", count: 0 });
  assert.equal(evaluateBoxCountInput("1234567").count, 123456);
});
