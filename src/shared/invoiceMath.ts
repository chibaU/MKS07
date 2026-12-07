import { round2 } from "./money.ts";

export interface InvoiceMathLine {
  weight: number;
  price: number;
}

export function lineSubtotal(weight: number, price: number): number {
  return round2(weight * price);
}

export function rawTotal(lines: readonly InvoiceMathLine[]): number {
  return lines.reduce((sum, line) => sum + line.weight * line.price, 0);
}

export function invoiceTotal(lines: readonly InvoiceMathLine[]): number {
  return round2(rawTotal(lines));
}

export function totalWeight(weights: readonly number[]): number {
  return round2(weights.reduce((sum, weight) => sum + weight, 0));
}
