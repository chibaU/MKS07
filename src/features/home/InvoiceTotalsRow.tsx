import { formatMoney } from "../../shared/money.ts";
import { formStyles as c } from "./fields/fieldStyles";

export function InvoiceTotalsRow({ totals, grandTotal, visibleBoxTypes, hiddenBoxTypesCount, boxTypesExpanded, onToggle }: { totals: { weight: number; boxes: number; boxTypes: { id: number; name: string; count: number }[] }; grandTotal: number; visibleBoxTypes: { id: number; name: string; count: number }[]; hiddenBoxTypesCount: number; boxTypesExpanded: boolean; onToggle: () => void }) {
  return (
              <tr
                style={{
                  backgroundColor: "#EFF6FF",
                  borderTop: "2px solid #BFDBFE",
                }}
              >
                {/* صف الإجماليات: الوزن الصافي + عدد الصناديق (يمين) ثم المبلغ الكلي
                    (يسار، في مكانه المعتاد). خلية واحدة بعرض الجدول كله كي لا ترتبط
                    الإجماليات بأعمدة الجدول المتغيّرة العرض. */}
                <td style={{ ...c.td, color: "#1E40AF" }} colSpan={7}>
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      flexWrap: "wrap",
                      gap: "12px 32px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "12px 32px",
                      }}
                    >
                      <span>
                        <span style={{ fontWeight: 700 }}>إجمالي الوزن الصافي: </span>
                        <span style={{ fontWeight: 800, fontSize: "18px" }}>
                          {totals.weight.toFixed(2)} كغ
                        </span>
                      </span>
                      <span>
                        <span style={{ fontWeight: 700 }}>عدد الصناديق الكلي: </span>
                        <span style={{ fontWeight: 800, fontSize: "18px" }}>
                          {totals.boxes}
                        </span>
                      </span>
                    </div>
                    <span>
                      <span style={{ fontWeight: 700 }}>الإجمالي الكلي: </span>
                      <span style={{ fontWeight: 800, fontSize: "18px" }}>
                        {formatMoney(grandTotal)} دج
                      </span>
                    </span>
                  </div>

                  {/* تفصيل الصناديق حسب النوع — نفس شكل شارات الصناديق داخل البنود
                      (الاسم ×العدد)، بخلفية بيضاء لتتضح فوق خلفية صف الإجماليات */}
                  {totals.boxTypes.length > 0 && (
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        flexWrap: "wrap",
                        gap: "8px",
                        marginTop: "12px",
                        paddingTop: "12px",
                        borderTop: "1px dashed #BFDBFE",
                      }}
                    >
                      <span style={{ fontWeight: 700 }}>الصناديق حسب النوع:</span>
                      {visibleBoxTypes.map((bt) => (
                        <span
                          key={bt.id}
                          style={{
                            backgroundColor: "white",
                            border: "1px solid #BFDBFE",
                            padding: "4px 10px",
                            borderRadius: "4px",
                            fontSize: "14px",
                            fontWeight: 600,
                            color: "#1E40AF",
                          }}
                        >
                          {bt.name} ×{bt.count}
                        </span>
                      ))}
                      {hiddenBoxTypesCount > 0 && (
                        <button
                          onClick={() =>
                            onToggle()
                          }
                          style={{
                            backgroundColor: "transparent",
                            border: "1px dashed #93C5FD",
                            padding: "4px 10px",
                            borderRadius: "4px",
                            fontSize: "14px",
                            fontWeight: 700,
                            color: "#1E40AF",
                            cursor: "pointer",
                            fontFamily: "'Cairo', sans-serif",
                          }}
                        >
                          {boxTypesExpanded ? "إخفاء" : `+${hiddenBoxTypesCount} أخرى`}
                        </button>
                      )}
                    </div>
                  )}
                </td>
              </tr>
  );
}
