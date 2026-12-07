import { useCallback, useEffect, useMemo, useState } from "react";
import type { DraftRow } from "./lib/draft";
import { invoiceTotal } from "../../shared/invoiceMath.ts";
import { useStableCallback } from "../../shared/useStableCallback.ts";

// تحديد صفوف الواجهة محلي تماماً؛ لا يُكتب إلى المسودة أو قاعدة البيانات.
export function useRowSelection(rows: DraftRow[]) {
  const [selectedIds, setSelectedIds] = useState<Set<number>>(() => new Set());
  const [anchorRowId, setAnchorRowId] = useState<number | null>(null);

  useEffect(() => {
    const idSet = new Set(rows.map((row) => row.id));
    // تنظيف حالة عرض محلية بعد تغير البيانات لا يكتب في المسودة.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSelectedIds((previous) => {
      if (previous.size === 0) return previous;
      const next = new Set([...previous].filter((id) => idSet.has(id)));
      return next.size === previous.size ? previous : next;
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setAnchorRowId((previous) => previous !== null && !idSet.has(previous) ? null : previous);
  }, [rows]);

  const handleRowClick = useStableCallback(
    (event: React.MouseEvent<HTMLTableRowElement>, rowId: number, index: number) => {
      if (event.shiftKey) {
        const anchorIndex = anchorRowId === null ? -1 : rows.findIndex((row) => row.id === anchorRowId);
        if (anchorIndex !== -1) {
          const [start, end] = anchorIndex <= index ? [anchorIndex, index] : [index, anchorIndex];
          setSelectedIds(new Set(rows.slice(start, end + 1).map((row) => row.id)));
          return;
        }
      }
      if (event.ctrlKey || event.metaKey) {
        setSelectedIds((previous) => {
          const next = new Set(previous);
          if (next.has(rowId)) next.delete(rowId);
          else next.add(rowId);
          return next;
        });
        setAnchorRowId(rowId);
        return;
      }
      setSelectedIds((previous) => previous.size === 1 && previous.has(rowId) ? new Set() : new Set([rowId]));
      setAnchorRowId(rowId);
    },
  );

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setAnchorRowId(null);
  }, []);

  const selectedTotal = useMemo(
    () => invoiceTotal(rows.filter((row) => selectedIds.has(row.id))),
    [rows, selectedIds],
  );

  return { selectedIds, selectedTotal, clearSelection, handleRowClick };
}
