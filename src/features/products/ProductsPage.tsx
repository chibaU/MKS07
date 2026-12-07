/* eslint-disable react-hooks/set-state-in-effect */
import { useEffect, useState } from "react";
import { Pencil, Trash2, Plus, Search, X } from "lucide-react";
import { productService, type Product } from "../../data/products";
import { adminStyles as s } from "../../shared/adminStyles.ts";

interface ProductsPageProps {
  onDataChange?: () => void;
}

export function ProductsPage({ onDataChange }: ProductsPageProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<number | null>(null);
  const [formName, setFormName] = useState("");
  const [loading, setLoading] = useState(true);

  // 1. جلب المنتجات من قاعدة البيانات
  const loadProducts = async () => {
    try {
      setLoading(true);
      const data = await productService.getAll();
      setProducts(data);
    } catch (error) {
      console.error("خطأ في جلب المنتجات:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  // 2. تصفية البحث للجدول
  const filtered = products.filter((p) =>
    p.name.toLowerCase().includes(search.toLowerCase())
  );

  // 3. فتح نافذة الإضافة
  const handleAddNew = () => {
    setEditing(null);
    setFormName("");
    setShowModal(true);
  };

  // 4. فتح نافذة التعديل
  const handleEditClick = (p: Product) => {
    setEditing(p.id);
    setFormName(p.name);
    setShowModal(true);
  };

  // 5. حفظ البيانات (إضافة أو تعديل) في SQLite
  const handleSave = async () => {
    if (!formName.trim()) return;

    try {
      if (editing === null) {
        await productService.create(formName.trim());
      } else {
        await productService.update(editing, formName.trim());
      }
      setShowModal(false);
      await loadProducts(); // تحديث القائمة فوراً
      onDataChange?.(); // إعلام App.tsx بالتغيير (نفس نمط MerchantsPage)
    } catch (error) {
      console.error("خطأ أثناء حفظ المنتج:", error);
    }
  };

  // 6. حذف المنتج
  const handleDelete = async (id: number) => {
    if (confirm("هل أنت متأكد من حذف هذا المنتج؟")) {
      try {
        await productService.delete(id);
        await loadProducts(); // تحديث القائمة فوراً
        onDataChange?.(); // إعلام App.tsx بالتغيير (نفس نمط MerchantsPage)
      } catch (error) {
        console.error("خطأ أثناء حذف المنتج:", error);
      }
    }
  };

  return (
    <div style={s.page}>
      <div style={{ marginBottom: "24px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <div>
          <h1 style={s.h1}>📦 إدارة المنتجات</h1>
          <div style={s.subtitle}>إدارة أصناف السلع والتمور المتوفرة في النظام</div>
        </div>
        <button style={s.addBtn} onClick={handleAddNew}>
          <Plus size={16} />
          إضافة منتج جديد
        </button>
      </div>

      <div style={s.topBar}>
        <div style={s.searchWrap}>
          <Search size={18} style={s.searchIcon} />
          <input
            style={s.searchInput}
            placeholder="بحث باسم المنتج..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div style={s.tableCard}>
        <table style={s.table}>
          <thead>
            <tr>
              <th style={{ ...s.th, width: "80px" }}>المعرف</th>
              <th style={s.th}>اسم المنتج</th>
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
            ) : filtered.map((p) => {
              return (
                <tr key={p.id}>
                  <td style={{ ...s.td, color: "#64748B", fontFamily: "monospace" }}>#{p.id}</td>
                  <td style={{ ...s.td, fontWeight: 600, color: "#1E293B" }}>{p.name}</td>
                  <td style={{ ...s.td, textAlign: "center" }}>
                    <div style={{ display: "flex", gap: "8px", justifyContent: "center" }}>
                      <button
                        style={{ ...s.actionBtn, color: "#2563EB" }}
                        onClick={() => handleEditClick(p)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        style={{ ...s.actionBtn, color: "#EF4444" }}
                        onClick={() => handleDelete(p.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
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
                {editing !== null ? "تعديل المنتج" : "إضافة منتج جديد"}
              </span>
              <button style={s.closeBtn} onClick={() => setShowModal(false)}>
                <X size={20} />
              </button>
            </div>
            <div style={s.fieldGroup}>
              <label style={s.label}>اسم المنتج</label>
              <input
                style={s.input}
                placeholder="أدخل اسم المنتج (مثال: دقلة نور)"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSave()}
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
