import { round2 } from "../../../shared/money.ts";
import type { DraftBox } from "./draft.ts";

export function emptyBoxesWeight(boxes: readonly DraftBox[]): number {
  return boxes.reduce((sum, box) => sum + box.countInput * box.emptyWeight, 0);
}

export function netWeightOf(scale: number, empty: number): number {
  return round2(scale - empty);
}

export function scaleWeightOf(net: number, empty: number): number {
  return round2(net + empty);
}
