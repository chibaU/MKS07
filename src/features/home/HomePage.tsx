import { useState, useCallback, memo } from "react";
import { Plus } from "lucide-react";
import type { Draft, DraftRow } from "./lib/draft";
import { InvoiceForm } from "./InvoiceForm";
import { makeDraft, newDraftId } from "./lib/draftFactory";
import { round2 } from "../../shared/money.ts";
import { lineSubtotal, invoiceTotal } from "../../shared/invoiceMath.ts";
import { useStableCallback } from "../../shared/useStableCallback.ts";
import { invoiceService } from "../../data/invoices/invoiceService";
import type { Box } from "../../data/boxes";
import type { Merchant } from "../../data/merchants";
import type { Product } from "../../data/products";
import { printInvoice } from "../../print/printInvoice";
import { TabItem } from "./TabItem";
import { ConfirmCloseDialog } from "./ConfirmCloseDialog";

interface HomePageProps {
  realBoxes:  Box[];
  drafts:     Draft[];
  setDrafts:  React.Dispatch<React.SetStateAction<Draft[]>>;
  activeId:   string;
  setActiveId:(id: string) => void;
  merchants:  Merchant[];
  products:   Product[];
}
const MemoInvoiceForm = memo(InvoiceForm);

// ─── تبويب واحد ──────────────────────────────────────────────────────────────
// memo: عند الكتابة في الفاتورة النشطة لا تتغير بيانات بقية التبويبات (label،
// isActive، busy كلها قيم بسيطة)، ودوال onSelect/onClose ثابتة الهوية، فلا يُعاد
// رسم التبويبات الخمسة عشر مع كل ضغطة مفتاح. التنقل بين التبويبات والإغلاق
// يعملان كما كانا تماماً.

export function HomePage({
  realBoxes,
  drafts,
  setDrafts,
  activeId,
  setActiveId,
  merchants,
  products,
}: HomePageProps) {
  const [confirmCloseId, setConfirmCloseId] = useState<string | null>(null);

  const activeDraft = drafts.find((d) => d.id === activeId) ?? drafts[0];

  const patchDraft = useCallback((id: string, patch: Partial<Draft>) =>
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d))),
  [setDrafts]);

  const handleChange = useCallback((patch: Partial<Draft>) =>
    patchDraft(activeId, patch),
  [patchDraft, activeId]);

  const addDraft = useCallback(() => {
    const id = newDraftId();
    setDrafts((prev) => [...prev, makeDraft(id, realBoxes)]);
    setActiveId(id);
  }, [realBoxes, setDrafts, setActiveId]);

  // القسم 6: إغلاق فعلي لتبويب — يُنفَّذ setOpenState(invoiceId, false) أولاً
  // إن كانت الفاتورة محفوظة فعلياً (invoiceId !== null)، قبل إزالة التبويب.
  const doClose = useCallback(async (id: string) => {
    setConfirmCloseId(null);

    const target = drafts.find((d) => d.id === id);
    if (target && target.invoiceId !== null) {
      try {
        await invoiceService.setOpenState(target.invoiceId, 0);
      } catch (error) {
        console.error("خطأ أثناء إغلاق الفاتورة:", error);
      }
    }

    setDrafts((prev) => {
      const remaining = prev.filter((d) => d.id !== id);
      if (remaining.length === 0) {
        const newDraft = makeDraft(newDraftId(), realBoxes);
        setActiveId(newDraft.id);
        return [newDraft];
      }
      if (activeId === id) setActiveId(remaining[remaining.length - 1].id);
      return remaining;
    });
  }, [drafts, activeId, realBoxes, setDrafts, setActiveId]);

  // القسم 6: الشرط الجديد لإظهار حوار التأكيد هو invoiceId !== null فقط (بدل
  // isDirty القديمة المبنية على merchantName/rows.length) — البيانات تُحفَظ
  // فوراً أولاً بأول الآن، فلا يوجد شيء "يُفقَد" فعلياً بالإغلاق؛ الحوار يؤكّد
  // إجراءً تجارياً متعمَّداً (إنهاء فاتورة نشطة) لا منع فقدان بيانات.
  const requestClose = useCallback((id: string) => {
    const draft = drafts.find((d) => d.id === id);
    if (draft && draft.invoiceId !== null) {
      setConfirmCloseId(id);
    } else {
      doClose(id);
    }
  }, [drafts, doClose]);

  // نسخة بهوية ثابتة من requestClose (تعتمد على drafts التي تتغير مع كل ضغطة)
  // كي لا يُبطل تغييرها memo على التبويبات. تستدعي دائماً أحدث requestClose.
  const stableRequestClose = useStableCallback(requestClose);

  // ── إدراج بند (أول بند أو بند لاحق) — القلب التشغيلي لدمج الشاشتين ──
  // ملاحظة حرجة (القسم 3 نقطة 1): row الواردة من InvoiceLineEntry تحمل id
  // مؤقتاً محلياً (Date.now() + Math.random())؛ يجب استبداله بالـ detailId
  // الحقيقي المُرجَع من createInvoiceWithFirstDetail/appendDetail قبل إضافة
  // الصف إلى draft.rows، وإلا تُبطَل قدرة deleteDetailAndTouch على استهداف
  // الصف الصحيح لاحقاً.
  const handleInsertRow = useCallback(async (row: DraftRow) => {
    if (!activeDraft) return;
    if (!activeDraft.merchantId) {
      // احترازي: زر الإدراج معطَّل أصلاً بلا تاجر محدَّد فعلياً (نقطة 15) —
      // هذا المسار لا يجب أن يُستدعى عملياً، لكن نرفض بوضوح إن حدث.
      throw new Error("لا يمكن إدراج بند بدون تاجر محدَّد فعلياً.");
    }

    const targetId = activeDraft.id;
    patchDraft(targetId, { isSavingLine: true });

    // نفس تقريب round2 المستخدَم سابقاً في handleSave القديمة
    const detail = {
      product_name: row.product,
      quantity: round2(row.weight),
      price: round2(row.price),
      subtotal: lineSubtotal(row.weight, row.price),
      boxes: row.boxesSnapshot.map((b) => ({ box_id: b.id, box_count: b.boxCount })),
    };

    try {
      if (activeDraft.invoiceId === null) {
        // أول بند فعلي — يُنشئ الفاتورة فعلياً في القاعدة (القاعدة الثابتة، القسم 2)
        const result = await invoiceService.createInvoiceWithFirstDetail(
          activeDraft.merchantId,
          new Date().toISOString().split("T")[0],
          detail,
        );

        patchDraft(targetId, {
          invoiceId: result.invoiceId,
          invoiceNumberInput: result.invoiceNumber,
          isNumberLocked: true,
          rows: [{ ...row, id: result.detailId }],
          isSavingLine: false,
        });
      } else {
        const totalAmount = invoiceTotal([...activeDraft.rows, row]);

        const detailId = await invoiceService.appendDetail(
          activeDraft.invoiceId,
          activeDraft.merchantId,
          totalAmount,
          detail,
        );

        patchDraft(targetId, {
          rows: [...activeDraft.rows, { ...row, id: detailId }],
          isSavingLine: false,
        });
      }
    } catch (error) {
      patchDraft(targetId, { isSavingLine: false });
      // إعادة رمي الخطأ لازمة: InvoiceLineEntry.tsx يتلقّط هذا الاستثناء
      // ليعرض رسالة الخطأ المحلية ويحافظ على قيم الحقول (لا يُصفِّرها).
      throw error;
    }
  }, [activeDraft, patchDraft]);



  // الطباعة عملية مستقلة: لا تغلق الفاتورة ولا تغيّر حالة التبويبة.
  const onPrintInvoice = useCallback((includeRepeatedProductSummary = false) => {
    if (
      !activeDraft ||
      activeDraft.invoiceId === null ||
      activeDraft.isSavingLine ||
      activeDraft.isClosing
    ) {
      return;
    }

    printInvoice(activeDraft.invoiceId, includeRepeatedProductSummary).catch((error) => {
      console.error("خطأ أثناء توليد PDF الفاتورة:", error);
      alert(
        error instanceof Error
          ? error.message
          : "تعذّر توليد ملف الطباعة لهذه الفاتورة.",
      );
    });
  }, [activeDraft]);

  if (!activeDraft) {
    return (
      <div style={{ padding: "40px", textAlign: "center", fontFamily: "'Cairo', sans-serif", color: "#475569", fontSize: "16px" }}>
        جاري تحميل البيانات...
      </div>
    );
  }

  return (
    <div style={{ direction: "rtl", fontFamily: "'Cairo', sans-serif" }}>
      {/* ── TAB BAR ── */}
      <div
        style={{
          backgroundColor: "white",
          borderBottom: "2px solid #E2E8F0",
          display: "flex",
          alignItems: "flex-end",
          padding: "0 24px",
          gap: "4px",
          overflowX: "auto",
          flexWrap: "nowrap",
        }}
      >
        {/* القسم 7 (نقطة 14): تعطيل زر إغلاق التبويب أثناء أي عملية حفظ
            متعلقة ببند أو بإغلاق فاتورة لنفس التبويب تحديداً (busy). */}
        {drafts.map((draft) => (
          <TabItem
            key={draft.id}
            id={draft.id}
            label={draft.merchantName.trim() || "فاتورة جديدة"}
            isActive={draft.id === activeId}
            busy={draft.isSavingLine || draft.isClosing}
            onSelect={setActiveId}
            onClose={stableRequestClose}
          />
        ))}

        <button
          onClick={addDraft}
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "12px 16px",
            border: "2px dashed #94A3B8",
            borderBottom: "none",
            borderRadius: "8px 8px 0 0",
            backgroundColor: "transparent",
            color: "#334155",
            fontSize: "15px",
            fontWeight: 500,
            cursor: "pointer",
            fontFamily: "'Cairo', sans-serif",
            marginBottom: "2px",
            whiteSpace: "nowrap",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLButtonElement).style.backgroundColor = "#EFF6FF";
            (e.currentTarget as HTMLButtonElement).style.color = "#2563EB";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLButtonElement).style.backgroundColor = "transparent";
            (e.currentTarget as HTMLButtonElement).style.color = "#334155";
          }}
        >
          <Plus size={16} />
          فاتورة جديدة
        </button>
      </div>

      <MemoInvoiceForm
        draft={activeDraft}
        onChange={handleChange}
        handleInsertRow={handleInsertRow}
        onPrintInvoice={onPrintInvoice}
        merchants={merchants}
        products={products}
      />

      {confirmCloseId && (
        <ConfirmCloseDialog
          invoiceNumber={drafts.find((d) => d.id === confirmCloseId)?.invoiceNumberInput ?? ""}
          onConfirm={() => doClose(confirmCloseId)}
          onCancel={() => setConfirmCloseId(null)}
        />
      )}
    </div>
  );
}
