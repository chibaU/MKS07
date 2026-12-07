import test from "node:test";
import assert from "node:assert/strict";
import { draftFromInvoice, makeDraft, newDraftId } from "../src/features/home/lib/draftFactory.ts";
import type { Box } from "../src/data/boxes.ts";
import type { InvoiceFullDetails } from "../src/data/invoices/types.ts";

const boxes: Box[] = [{ id: 1, name: "صندوق أ", weight: 1.25 }];
const invoice: InvoiceFullDetails = {
  id: 7, merchant_id: 3, invoice_date: "2026-06-18", total_amount: 12,
  is_open: 1, invoice_number: "2606-3-1", number_year: 2026, number_month: 6,
  number_merchant_id: 3, number_counter: 1, merchant_name: "تاجر", merchant_phone: null,
  merchant_address: null,
  details: [{ id: 11, invoice_id: 7, product_name: "تمر", quantity: 2.5, price: 4.8, subtotal: 12,
    boxes: [{ invoice_detail_id: 11, box_id: 1, box_count: 2, box_name: "صندوق أ", box_weight: 1.25 }] }],
};

test("makeDraft ينشئ مسودة جديدة بالقيم الافتراضية", () => {
  const draft = makeDraft("draft-1", boxes);
  assert.equal(draft.id, "draft-1");
  assert.equal(draft.invoiceId, null);
  assert.equal(draft.isNumberLocked, false);
  assert.equal(draft.boxes[0]?.countInput, 0);
});

test("draftFromInvoice يربط البنود ولقطات الصناديق ويقفل الرقم", () => {
  const draft = draftFromInvoice(invoice, boxes);
  assert.equal(draft.invoiceId, 7);
  assert.equal(draft.isNumberLocked, true);
  assert.deepEqual(draft.rows, [{ id: 11, product: "تمر", productId: null, weight: 2.5, price: 4.8,
    boxesSnapshot: [{ id: 1, boxCount: 2, name: "صندوق أ" }] }]);
});

test("معرفات المسودات تتفرد حتى عند تكرار الفاتورة نفسها", () => {
  assert.notEqual(draftFromInvoice(invoice, boxes).id, draftFromInvoice(invoice, boxes).id);
  assert.notEqual(newDraftId(), newDraftId());
});
