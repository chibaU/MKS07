import type { RawDatabaseConnection } from '../connection.ts';

export function deriveYearMonth(dateStr: string): { year: number; month: number } {
  const [yearPart, monthPart] = dateStr.split('-');
  return { year: Number(yearPart), month: Number(monthPart) };
}

export function formatInvoiceNumber(year: number, month: number, merchantId: number, counter: number): string {
  const yy = String(year % 100).padStart(2, '0');
  const mm = String(month).padStart(2, '0');
  return `${yy}${mm}-${merchantId}-${counter}`;
}

export function isUniqueConstraintError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return message.includes('UNIQUE constraint failed');
}

export async function withInvoiceNumberRetry<T>(
  raw: RawDatabaseConnection,
  merchantId: number,
  year: number,
  month: number,
  performWrite: (nextCounter: number, invoiceNumber: string) => Promise<T>
): Promise<T> {
  const MAX_ATTEMPTS = 5;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const counterRows = await raw.select<{ next_counter: number }[]>(
        `SELECT COALESCE(MAX(number_counter), 0) + 1 AS next_counter
         FROM invoices
         WHERE number_merchant_id = $1 AND number_year = $2 AND number_month = $3`,
        [merchantId, year, month]
      );
      const nextCounter = counterRows[0]?.next_counter ?? 1;
      const invoiceNumber = formatInvoiceNumber(year, month, merchantId, nextCounter);
      const result = await performWrite(nextCounter, invoiceNumber);
      return result;
    } catch (error: unknown) {
      if (!isUniqueConstraintError(error)) throw error;
    }
  }
  throw new Error('تعذر توليد رقم فاتورة فريد، حاول مرة أخرى');
}
