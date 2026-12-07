/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import { Pencil, Trash2, Plus, Search, X } from "lucide-react";
import { boxService, type Box } from "../../data/boxes";
import { invoiceService } from "../../data/invoices/invoiceService";
import { adminStyles } from "../../shared/adminStyles.ts";

const s = {
  page: adminStyles.page, h1: adminStyles.h1, subtitle: adminStyles.subtitle,
  topBar: adminStyles.topBar, searchWrap: adminStyles.searchWrap, searchIcon: adminStyles.searchIcon, searchInput: adminStyles.searchInput,
  addBtn: adminStyles.addBtn, tableCard: adminStyles.tableCard, table: adminStyles.table, th: adminStyles.th, td: adminStyles.td,
  actionBtn: adminStyles.actionBtn, overlay: adminStyles.overlay, modal: adminStyles.modal,
  fieldGroup: adminStyles.fieldGroup, label: adminStyles.label, input: adminStyles.input,
  cancelBtn: adminStyles.cancelBtn, saveBtn: adminStyles.saveBtn, closeBtn: adminStyles.closeBtn,
};

interface BoxesPageProps {
  onDataChange?: () => void;
}

export function BoxesPage({ onDataChange }: BoxesPageProps) {
  const [boxes, setBoxes] = useState<Box[]>([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState({
    name: "",
    weight: "",
  });

  // 1. جلب الصناديق من قاعدة البيانات
  const loadBoxes = async () => {
    try {
      setLoading(true);
      const data = await boxService.getAll();
      setBoxes(data);
    } catch (error) {
      console.error("خطأ في جلب الصناديق:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBoxes();
  }, []);

  // 2. تصفية البيانات حسب البحث
  const filtered = boxes.filter((b) =>
    b.name.toLowerCase().includes(search.toLowerCase())
  );

  // 3. فتح نافذة الإضافة
  const handleAddNew = () => {
    setEditing(null);
    setForm({ name: "", weight: "" });
    setShowModal(true);
  };

  // 4. فتح نافذة التعديل ببيانات الصندوق المختار
  const handleEditClick = (b: Box) => {
    setEditing(b.id);
    setForm({
      name: b.name,
      weight: b.weight.toString(),
    });
    setShowModal(true);
  };

  // 5. حفظ البيانات (إضافة أو تعديل) في SQLite
  const handleSave = async () => {
    const parsedWeight = parseFloat(form.weight);
    if (!form.name.trim() || isNaN(parsedWeight)) return;

    try {
      if (editing === null) {
        await boxService.create(form.name.trim(), parsedWeight);
      } else {
        await boxService.update(editing, form.name.trim(), parsedWeight);
      }
      setShowModal(false);
      await loadBoxes();
      onDataChange?.(); // إعلام App.tsx بالتغيير (نفس نمط MerchantsPage)
    } catch (error) {
      console.error("خطأ أثناء حفظ الصندوق:", error);
    }
  };

  // 6. حذف صندوق نهائياً — نقطة 17 (القسم 3): يُمنع صراحة على مستوى التطبيق
  // حذف صندوق مُستخدَم في أي فاتورة (مفتوحة أو مغلقة). لا اعتماد على أن
  // boxService.delete نفسها سترفض العملية (PRAGMA foreign_keys غير مفعَّل
  // عمداً، راجع تعليق القسم 4.1 أعلى loadRawDb في data/connection.ts).
  const handleDelete = async (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذا الصندوق؟")) return;

    try {
      const hasReferences = await invoiceService.boxHasInvoiceReferences(id);
      if (hasReferences) {
        alert(
          "لا يمكن حذف الصناديق المستعملة في فواتير محفوظة؛ يجب حذف البنود المرتبطة بها أو تعديل الفواتير أولاً.",
        );
        return;
      }

      await boxService.delete(id);
      await loadBoxes();
      onDataChange?.(); // إعلام App.tsx بالتغيير (نفس نمط MerchantsPage)
    } catch (error) {
      console.error("خطأ أثناء حذف الصندوق:", error);
    }
  };

  return (
    <div style={s.page}>
      <div style={{ marginBottom: "24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={s.h1}>📦 إدارة الصناديق</h1>
          <div style={s.subtitle}>تحديد وتعديل أوزان الصناديق الفارغة (العبوات)</div>
        </div>
        <button style={s.addBtn} onClick={handleAddNew}>
          <Plus size={16} />
          إضافة صندوق جديد
        </button>
      </div>

      <div style={s.topBar}>
        <div style={s.searchWrap}>
          <Search size={18} style={s.searchIcon} />
          <input
            style={s.searchInput}
            placeholder="بحث باسم الصندوق..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div style={s.tableCard}>
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>اسم الصندوق</th>
              <th style={s.th}>الوزن الفارغ (كغ)</th>
              <th style={{ ...s.th, width: "120px", textAlign: "center" }}>الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={3} style={{ ...s.td, textAlign: "center", color: "#64748B" }}>
                  جاري جلب البيانات من قاعدة البيانات...
                </td>
              </tr>
            ) : filtered.map((b) => (
              <tr key={b.id}>
                <td style={{ ...s.td, fontWeight: 600, color: "#1E293B" }}>{b.name}</td>
                <td style={{ ...s.td, fontFamily: "monospace" }}>{b.weight.toFixed(2)} كغ</td>
                <td style={{ ...s.td, textAlign: "center" }}>
                  <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                    <button
                      style={{ ...s.actionBtn, color: "#2563EB" }}
                      onClick={() => handleEditClick(b)}
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      style={{ ...s.actionBtn, color: "#EF4444" }}
                      onClick={() => handleDelete(b.id)}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!loading && filtered.length === 0 && (
          <div style={{ padding: "40px", textAlign: "center", color: "#94A3B8", fontSize: "14px" }}>
            لا توجد نتائج مطابقة
          </div>
        )}
      </div>

      {showModal && (
        <div style={s.overlay} onClick={() => setShowModal(false)}>
          <div style={s.modal} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "24px" }}>
              <span style={{ color: "#1E293B", fontSize: "18px", fontWeight: 700 }}>
                {editing !== null ? "تعديل الصندوق" : "إضافة صندوق جديد"}
              </span>
              <button style={s.closeBtn} onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div style={s.fieldGroup}>
              <label style={s.label}>اسم الصندوق</label>
              <input
                style={s.input}
                placeholder="مثال: صندوق A"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div style={s.fieldGroup}>
              <label style={s.label}>الوزن الفارغ (كغ)</label>
              <input
                type="number"
                style={s.input}
                placeholder="0.0"
                value={form.weight}
                onChange={(e) => setForm({ ...form, weight: e.target.value })}
                min="0"
                step="0.1"
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
              />
            </div>
            <div style={{ display: "flex", gap: "12px", marginTop: "24px", justifyContent: "flex-end" }}>
              <button style={s.cancelBtn} onClick={() => setShowModal(false)}>إلغاء</button>
              <button style={s.saveBtn} onClick={handleSave}>حفظ</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
