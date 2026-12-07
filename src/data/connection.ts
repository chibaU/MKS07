import Database, { type QueryResult } from '@tauri-apps/plugin-sql';

export type RawDatabaseConnection = Awaited<ReturnType<typeof Database.load>>;

export const DB_PATH = 'sqlite:mks.db';

export let dbPromise: Promise<RawDatabaseConnection> | null = null;

// ⚠️ قرار معماري متعمد: PRAGMA foreign_keys غير مفعَّل عمداً على هذا الاتصال.
// SQLite لا يفرض قيود المفاتيح الأجنبية افتراضياً إلا بتفعيل هذا الـ pragma
// صراحة لكل اتصال. تفعيله الآن — دون تعديل ON DELETE CASCADE الحالي على
// invoices.merchant_id (مُعرَّف منذ migration نسخة 1 في lib.rs) — سيجعل أي حذف
// خاطئ لتاجر (لو تجاوز فحص invoiceService.merchantHasInvoices بالخطأ) يحذف
// صامتاً كل فواتير ذلك التاجر عبر الـ CASCADE، بدل رفض العملية بخطأ واضح
// قابل للاكتشاف. تصحيح هذا يتطلب أولاً تغيير ON DELETE CASCADE إلى ما يعادل
// RESTRICT، وهو تعديل على قيد جدول قائم يستلزم إعادة بناء الجدول بالكامل في
// SQLite — خارج نطاق هذا الجزء. الحماية الوحيدة الفعلية حالياً من حذف تاجر
// له فواتير هي invoiceService.merchantHasInvoices() على مستوى التطبيق.
export async function loadRawDb(): Promise<RawDatabaseConnection> {
  dbPromise ??= Database.load(DB_PATH);
  return await dbPromise;
}

// ── حصرية إلزامية على مستوى "الوحدة المنطقية الكاملة" (يحل خطأ "cannot
// rollback - no transaction is active" عند إدراج بند فاتورة) ──
// tauri-plugin-sql (v2.4.0) يفتح connection pool حقيقي متعدد الاتصالات من جهة
// Rust (sqlx::Pool، حتى 10 اتصالات افتراضياً — تحقّقنا من مصدر المكتبة نفسها
// على crates.io). كل استدعاء execute/select من جهة JS هو أمر IPC مستقل، يسحب
// Rust له أي اتصال متاح من الـ pool وقتها، ينفّذ عليه وحده، ثم يعيده فوراً —
// بلا أي ضمان استمرارية بين الاستدعاءات المتتالية، ولا يوجد API رسمي في
// المكتبة لتثبيت الاتصال أو لتصغير حجم الـ pool إلى 1.
//
// ⚠️ ملاحظة جوهرية (تصحيح لتصميم سابق أُرسِل بالخطأ): تسلسل كل استدعاء
// execute/select بمفرده (queue على مستوى العبارة الواحدة) *لا يكفي*. يمنع
// ذلك تنفيذ استدعاءي IPC في آن واحد فعلياً، لكنه لا يمنع تسلل عبارة تابعة
// لمعاملة أخرى (مثلاً BEGIN B) بين عبارتين تابعتين لنفس المعاملة (BEGIN A ثم
// SELECT A) — وهذا بالضبط سيناريو App.tsx (فواتير مفتوحة متعددة بلا رقم عند
// الإقلاع، تُرقَّم بالتوازي عبر Promise.all). لذا يجب حجز الحصرية لكامل مدة
// الوحدة المنطقية (معاملة BEGIN..COMMIT كاملة بكل عباراتها، أو استعلام مفرد)
// دفعة واحدة عبر runExclusive، لا لكل عبارة SQL بمفردها.
//
// القاعدة الوحيدة الواجب الالتزام بها في باقي هذا الملف: runExclusive لا
// يُستدعى أبداً من داخل work تابع لاستدعاء runExclusive آخر (سيُسبِّب انسداداً
// تاماً لأن الطابور غير قابل لإعادة الدخول عمداً). أي عملية DB إضافية مطلوبة
// ضمن نفس الوحدة المنطقية (مثل عبارات BEGIN/COMMIT داخل executeInTransaction،
// أو حلقة إعادة المحاولة في withInvoiceNumberRetry، أو نداء
// fetchInvoiceDetailsFull من getInvoiceFullDetails) تُنفَّذ عبر raw المُمرَّرة
// مباشرة، لا عبر استدعاء جديد لـ runExclusive. كل دالة مُصدَّرة في هذا الملف
// تستدعي runExclusive مرة واحدة بالضبط على مستواها الأعلى (باستثناء الحلقات
// التي تستدعي دوالاً أخرى مُصدَّرة بالتتابع، مثل getOpenInvoices).
export let dbQueue: Promise<unknown> = Promise.resolve();

export function runExclusive<T>(
  work: (raw: RawDatabaseConnection) => Promise<T>
): Promise<T> {
  const task = () => loadRawDb().then(work);
  const result = dbQueue.then(task, task);
  // نلتقط الخطأ هنا فقط لمنع Unhandled Promise Rejection على سلسلة الطابور
  // الداخلية؛ الخطأ الحقيقي يصل كاملاً للمستدعي عبر `result` نفسها أدناه.
  dbQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

export function requireLastInsertId(result: QueryResult, entityName: string): number {
  if (typeof result.lastInsertId !== 'number') {
    throw new Error(`Failed to read inserted ${entityName} id.`);
  }

  return result.lastInsertId;
}

// تُنفَّذ العمليات المركبة تحت runExclusive كي لا تتداخل طلبات الواجهة.
// لا تدعم @tauri-apps/plugin-sql معاملة موزَّعة على استدعاءات IPC متتالية:
// كل execute/select قد يستعير اتصالاً مختلفاً من pool، لذا BEGIN/COMMIT هنا
// كانا يتركان إنشاء الفاتورة يفشل. الذرية الحقيقية عبر هذا الـ plugin تتطلب
// Rust command يحتفظ بالاتصال؛ إلى أن توجد تلك الحاجة، نستخدم تسلسلاً حصرياً
// ونضع جميع فحوصات المراجع قبل أول كتابة.
export async function executeInTransaction<T>(
  _raw: RawDatabaseConnection,
  operation: () => Promise<T>
): Promise<T> {
  return await operation();
}
