export type NullableString = string | null;
export type NullableNumber = number | null;

export interface Invoice { id: number; merchant_id: NullableNumber; invoice_date: NullableString; total_amount: number; is_open: number; invoice_number: NullableString; number_year: NullableNumber; number_month: NullableNumber; number_merchant_id: NullableNumber; number_counter: NullableNumber; }
export interface InvoiceDetail { id: number; invoice_id: number; product_name: string; quantity: number; price: number; subtotal: number; }
export interface InvoiceDetailBox { invoice_detail_id: number; box_id: number; box_count: number; }
export interface CreateInvoiceDetailBox { box_id: number; box_count: number; }
export interface CreateInvoiceDetail { product_name: string; quantity: number; price: number; subtotal: number; boxes: CreateInvoiceDetailBox[]; }
export interface InvoiceWithMerchant extends Invoice { merchant_name: NullableString; merchant_phone: NullableString; merchant_address: NullableString; }
export interface InvoiceDetailBoxFull extends InvoiceDetailBox { box_name: string; box_weight: number; }
export interface InvoiceDetailFull extends InvoiceDetail { boxes: InvoiceDetailBoxFull[]; }
export interface InvoiceFullDetails extends InvoiceWithMerchant { details: InvoiceDetailFull[]; }
export interface SearchInvoicesOptions { search: string; limit: number; offset: number; dateFrom?: string; dateTo?: string; }
export interface SearchInvoicesResult { items: InvoiceWithMerchant[]; totalCount: number; }
export interface CreateInvoiceWithFirstDetailResult { invoiceId: number; invoiceNumber: string; year: number; month: number; counter: number; detailId: number; }
export interface EnsureInvoiceNumberedResult { invoiceNumber: string; year: number; month: number; counter: number; merchantId: number; }
export interface ArchivePruneResult { deleted: number; vacuumed: boolean; }
