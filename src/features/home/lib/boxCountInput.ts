export const BOX_COUNT_MAX_DIGITS = 6;
export const BOX_COUNT_MAX = 999999;

export const clampBoxCount = (n: number) => Math.min(Math.max(n, 0), BOX_COUNT_MAX);

export function evaluateBoxCountInput(raw: string): { text: string; count: number } {
  const tokens = raw.replace(/[^0-9+-]/g, "").match(/\d+|[+-]/g) ?? [];
  let acc: number | null = null;
  let op: "+" | "-" | null = null;

  for (const tok of tokens) {
    if (tok === "+" || tok === "-") {
      if (acc !== null) op = tok;
      continue;
    }
    const n = Number(tok.replace(/^0+(?=\d)/, "").slice(0, BOX_COUNT_MAX_DIGITS));
    acc = acc === null || op === null ? n : clampBoxCount(op === "+" ? acc + n : acc - n);
    op = null;
  }

  return { text: acc === null ? "" : `${acc}${op ?? ""}`, count: acc ?? 0 };
}
