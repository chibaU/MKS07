import type { Box } from "../../data/boxes";
import { invoiceService } from "../../data/invoices/invoiceService";
import { draftFromInvoice } from "./lib/draftFactory";
import type { Draft } from "./lib/draft";

export async function restoreOpenDrafts(boxes: Box[]): Promise<Draft[]> {
  const openInvoices = await invoiceService.getOpenInvoices();
  const numberedInvoices = await Promise.all(openInvoices.map(async (invoice) => {
    if (invoice.invoice_number !== null) return invoice;
    const numbered = await invoiceService.ensureInvoiceNumbered(invoice.id);
    return { ...invoice, invoice_number: numbered.invoiceNumber };
  }));
  return numberedInvoices.map((invoice) => draftFromInvoice(invoice, boxes));
}

export async function loadInvoiceAsDraft(invoiceId: number, boxes: Box[]): Promise<Draft | null> {
  await invoiceService.setOpenState(invoiceId, 1);
  const invoice = await invoiceService.getInvoiceFullDetails(invoiceId);
  if (!invoice) return null;
  if (invoice.invoice_number !== null) return draftFromInvoice(invoice, boxes);
  const numbered = await invoiceService.ensureInvoiceNumbered(invoice.id);
  return draftFromInvoice({ ...invoice, invoice_number: numbered.invoiceNumber }, boxes);
}
