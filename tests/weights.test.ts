import test from "node:test";
import assert from "node:assert/strict";
import { emptyBoxesWeight, netWeightOf, scaleWeightOf } from "../src/features/home/lib/weights.ts";

test("صيغ الأوزان تطابق الصيغ السابقة", () => {
  const boxes = [{ id: 1, name: "أ", emptyWeight: 1.25, countInput: 3 }, { id: 2, name: "ب", emptyWeight: 0.6, countInput: 2 }];
  const empty = boxes.reduce((sum, box) => sum + box.countInput * box.emptyWeight, 0);
  assert.equal(emptyBoxesWeight(boxes), empty);
  assert.equal(netWeightOf(10.01, empty), Math.round((10.01 - empty) * 100) / 100);
  assert.equal(scaleWeightOf(8.16, empty), Math.round((8.16 + empty) * 100) / 100);
});
