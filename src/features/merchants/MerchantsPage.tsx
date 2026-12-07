/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import { Pencil, Trash2, Plus, Search, X } from "lucide-react";
import { invoiceService } from "../../data/invoices/invoiceService";
import { merchantService, type Merchant } from "../../data/merchants";
import { adminStyles } from "../../shared/adminStyles.ts";

const s = {
  ...adminStyles,
  header: { marginBottom: "24px", display: "flex", justifyContent: "space-between", alignItems: "center" },
  modal: { ...adminStyles.modal, width: "440px", direction: "rtl" as const },
} as const;

interface MerchantsPageProps {
  // إصلاح 3: callback يُعلم App.tsx بتغيير البيانات لتحديث قائمة الـ autocomplete
  onDataChange?: () => void;
}

export function MerchantsPage({ onDataChange }: MerchantsPageProps) {
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [search,    setSearch]    = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing,   setEditing]   = useState<number | null>(null);
  const [loading,   setLoading]   = useState(true);

  const [form, setForm] = useState({ name: "", address: "", phone: "" });

  const loadMerchants = async () => {
    try {
      setLoading(true);
      const data = await merchantService.getAll();
      setMerchants(data);
    } catch (error) {
      console.error("خطأ في جلب التجار:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadMerchants();
  }, []);

  const filtered = merchants.filter((m) =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    (m.address && m.address.toLowerCase().includes(search.toLowerCase())) ||
    (m.phone && m.phone.includes(search))
  );

  const handleAddNew = () => {
    setEditing(null);
    setForm({ name: "", address: "", phone: "" });
    setShowModal(true);
  };

  const handleEditClick = (m: Merchant) => {
    setEditing(m.id);
    setForm({ name: m.name, address: m.address || "", phone: m.phone || "" });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name.trim()) return;
    try {
      if (editing === null) {
        await merchantService.create(form.name, form.address.trim() || null, form.phone.trim() || null);
      } else {
        await merchantService.update(editing, form.name, form.address.trim() || null, form.phone.trim() || null);
      }
      setShowModal(false);
      await loadMerchants();
      onDataChange?.(); // إصلاح 3: إعلام App.tsx بالتغيير
    } catch (error) {
      console.error("خطأ أثناء حفظ التاجر:", error);
    }
  };

  // نقطة 16 (القسم 3): يُمنع حذف تاجر له فواتير مرتبطة به تماماً — لا اعتماد
  // على أن قاعدة البيانات سترفض العملية تلقائياً (PRAGMA foreign_keys غير
  // مفعَّل عمداً، راجع تعليق القسم 4.1 أعلى loadRawDb في data/connection.ts).
  const handleDelete = async (id: number) => {
    if (!confirm("هل أنت متأكد من حذف هذا التاجر؟")) return;

    try {
      const hasInvoices = await invoiceService.merchantHasInvoices(id);
      if (hasInvoices) {
        alert(
          "لا يمكن حذف هذا التاجر لوجود فواتير مرتبطة به. يجب حذف جميع الفواتير الخاصة بالتاجر أولاً لتتمكن من حذفه.",
        );
        return;
      }

      await merchantService.delete(id);
      await loadMerchants();
      onDataChange?.(); // إصلاح 3: إعلام App.tsx بالتغيير
    } catch (error) {
      console.error("خطأ أثناء حذف التاجر:", error);
    }
  };

  return (
    <div style={s.page}>
      <div style={s.header}>
        <div>
          <h1 style={s.h1}>💼 إدارة التجار</h1>
          <div style={s.subtitle}>إدارة الحسابات وبيانات الاتصال الخاصة بالتجار</div>
        </div>
        <button style={s.addBtn} onClick={handleAddNew}>
          <Plus size={16} />
          إضافة تاجر جديد
        </button>
      </div>

      <div style={s.topBar}>
        <div style={s.searchWrap}>
          <Search size={18} style={s.searchIcon} />
          <input
            style={s.searchInput}
            placeholder="بحث باسم التاجر، العنوان أو رقم الهاتف..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div style={s.tableCard}>
        <table style={s.table}>
          <thead>
            <tr>
              <th style={s.th}>اسم التاجر</th>
              <th style={s.th}>العنوان</th>
              <th style={s.th}>رقم الهاتف</th>
              <th style={{ ...s.th, width: "100px", textAlign: "center" }}>الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={4} style={{ ...s.td, textAlign: "center", color: "#64748B" }}>
                  جاري جلب البيانات...
                </td>
              </tr>
            ) : filtered.map((m) => (
              <tr key={m.id}>
                <td style={{ ...s.td, fontWeight: 600, color: "#1E293B" }}>{m.name}</td>
                <td style={s.td}>{m.address || "—"}</td>
                <td style={{ ...s.td, fontFamily: "monospace" }}>{m.phone || "—"}</td>
                <td style={{ ...s.td, textAlign: "center" }}>
                  <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                    <button style={{ ...s.actionBtn, color: "#2563EB" }} onClick={() => handleEditClick(m)}>
                      <Pencil size={16} />
                    </button>
                    <button style={{ ...s.actionBtn, color: "#EF4444" }} onClick={() => handleDelete(m.id)}>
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
            <div style={s.modalHeader}>
              <span style={s.modalTitle}>
                {editing !== null ? "تعديل بيانات التاجر" : "إضافة تاجر جديد"}
              </span>
              <button style={s.closeBtn} onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div style={s.fieldGroup}>
              <label style={s.label}>اسم التاجر *</label>
              <input
                style={s.input}
                placeholder="أدخل اسم التاجر"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div style={s.fieldGroup}>
              <label style={s.label}>العنوان</label>
              <input
                style={s.input}
                placeholder="المدينة، الحي"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
            <div style={s.fieldGroup}>
              <label style={s.label}>رقم الهاتف</label>
              <input
                style={s.input}
                placeholder="05XXXXXXXX"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div style={s.modalFooter}>
              <button style={s.cancelBtn} onClick={() => setShowModal(false)}>إلغاء</button>
              <button style={s.saveBtn} onClick={handleSave}>حفظ</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
