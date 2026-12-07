import type { RawDatabaseConnection } from '../connection.ts';

export class StaleReferenceError extends Error {}

export async function assertMerchantExists(raw: RawDatabaseConnection, merchantId: number): Promise<void> {
  const rows = await raw.select<{ id: number }[]>('SELECT id FROM merchants WHERE id = $1 LIMIT 1', [merchantId]);
  if (rows.length === 0) {
    throw new StaleReferenceError('التاجر المحدَّد لم يعد موجوداً في النظام (رُبما حُذف للتو) — يرجى اختيار تاجر آخر والمحاولة من جديد.');
  }
}

export async function assertBoxesExist(raw: RawDatabaseConnection, boxIds: number[]): Promise<void> {
  const uniqueIds = [...new Set(boxIds)];
  if (uniqueIds.length === 0) return;
  const placeholders = uniqueIds.map((_, i) => `$${i + 1}`).join(', ');
  const rows = await raw.select<{ id: number }[]>(`SELECT id FROM boxes WHERE id IN (${placeholders})`, uniqueIds);
  if (rows.length !== uniqueIds.length) {
    throw new StaleReferenceError('أحد الصناديق المستخدَمة في هذا البند لم يعد موجوداً في النظام (رُبما حُذف للتو) — يرجى تحديث الصفحة وإعادة اختيار الصناديق.');
  }
}
