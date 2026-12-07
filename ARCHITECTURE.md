# MKS Architecture

الاتجاه: `shared` لا يعرف المشروع؛ `data` يستورد من shared فقط؛ `print` من data/shared؛ كل `features/<name>` من نفسه وprint/data/shared؛ و`app` يجمعها. `main.tsx` يستورد app وprint فقط.

```text
src/app        الغلاف والتنقل والتفعيل
src/data       اتصال SQLite والخدمات
src/features   ميزات الواجهة؛ home محرر الفواتير وinvoices الأرشيف
src/print      محرك ومستندات الطباعة
src/shared     منطق نقي ومساعدات مشتركة
```

| أضع… | في… |
|---|---|
| حساباً نقياً مشتركاً | `shared/` |
| SQL أو خدمة SQLite | `data/` |
| سلوك/بيانات الطباعة | `print/` |
| واجهة أو منطق ميزة | `features/<name>/` |
| تركيب التطبيق والتنقل | `app/` |

الملفات النقية في `shared/` (عدا hooks) و`features/*/lib/` و`data/invoices/numbering.ts` وملفات print النقية لا تستورد React أو Tauri أو `.tsx`، وتحمل الاستيرادات النسبية فيها امتداد `.ts` صريحاً.

دورة المسودة، مع القاعدة `invoiceId !== null ⟺ rows.length > 0`:

| خطوة | الموضع |
|---|---|
| الاسترجاع عند الإقلاع | `features/home/draftLoaders.ts: restoreOpenDrafts` |
| فتح للتعديل | `draftLoaders.ts: loadInvoiceAsDraft` |
| أول بند/اللاحق | `HomePage.tsx: handleInsertRow` |
| حذف بند | `InvoiceForm.tsx: deleteRow` |
| تغيير التاجر | `InvoiceForm.tsx: handleMerchantSelect` |
| الإغلاق | `HomePage.tsx: doClose` |
| الطباعة | `HomePage.tsx` و`print/printInvoice.ts` |

لا تقرأ: lockfiles وملفات SVG والخطوط.

بوابات التحقق:

```bash
npx tsc -b
npm run lint
npm test
npm run build
```
