import test from "node:test";
import assert from "node:assert/strict";
import {
  deriveYearMonth,
  formatInvoiceNumber,
  isUniqueConstraintError,
  withInvoiceNumberRetry,
} from "../src/data/invoices/numbering.ts";

test("تنسيق رقم الفاتورة واشتقاق التاريخ", () => {
  assert.equal(formatInvoiceNumber(2026, 6, 12, 7), "2606-12-7");
  assert.deepEqual(deriveYearMonth("2026-06-18"), { year: 2026, month: 6 });
  assert.equal(isUniqueConstraintError(new Error("UNIQUE constraint failed: invoices.x")), true);
  assert.equal(isUniqueConstraintError("UNIQUE constraint failed: invoices.x"), true);
  assert.equal(isUniqueConstraintError(new Error("other")), false);
});

function rawWithCounters(counters: number[]) {
  let reads = 0;
  return {
    raw: {
      select: async () => [{ next_counter: counters[reads++] ?? 1 }],
    },
    reads: () => reads,
  };
}

test("الترقيم ينجح من المحاولة الأولى", async () => {
  const mock = rawWithCounters([4]);
  const result = await withInvoiceNumberRetry(mock.raw as never, 12, 2026, 6, async (counter, number) => ({ counter, number }));
  assert.deepEqual(result, { counter: 4, number: "2606-12-4" });
  assert.equal(mock.reads(), 1);
});

test("UNIQUE يعيد حساب العداد في كل محاولة", async () => {
  const mock = rawWithCounters([4, 5, 6]);
  let writes = 0;
  const result = await withInvoiceNumberRetry(mock.raw as never, 12, 2026, 6, async (counter) => {
    writes++;
    if (writes < 3) throw new Error("UNIQUE constraint failed: invoices.number");
    return counter;
  });
  assert.equal(result, 6);
  assert.equal(mock.reads(), 3);
});

test("خمسة تعارضات UNIQUE تفشل بالرسالة المتوقعة", async () => {
  const mock = rawWithCounters([1, 2, 3, 4, 5]);
  await assert.rejects(
    () => withInvoiceNumberRetry(mock.raw as never, 1, 2026, 6, async () => { throw new Error("UNIQUE constraint failed"); }),
    { message: "تعذر توليد رقم فاتورة فريد، حاول مرة أخرى" },
  );
  assert.equal(mock.reads(), 5);
});

test("الخطأ غير UNIQUE لا يعاد", async () => {
  const mock = rawWithCounters([1]);
  const failure = new Error("network down");
  await assert.rejects(
    () => withInvoiceNumberRetry(mock.raw as never, 1, 2026, 6, async () => { throw failure; }),
    (error) => error === failure,
  );
  assert.equal(mock.reads(), 1);
});
