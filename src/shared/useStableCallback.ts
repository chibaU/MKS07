import { useCallback, useEffect, useRef } from "react";

// يُرجع دالة بهوية ثابتة (لا تتغير بين الرسمات) تستدعي دائماً آخر نسخة من fn.
// الغرض: السماح لـ memo (صفوف الجدول، التبويبات، بطاقات الصناديق) بأن تعمل فعلاً
// حتى حين تعتمد الدالة الأصلية على حالة تتغير مع كل ضغطة مفتاح. المرجع يُحدَّث بعد
// كل commit (داخل effect)، والدالة المُرجَعة تُستدعى فقط من معالجات الأحداث، فهي
// تقرأ دائماً أحدث نسخة وقت الحدث.
export function useStableCallback<A extends unknown[], R>(
  fn: (...args: A) => R,
): (...args: A) => R {
  const ref = useRef(fn);
  useEffect(() => {
    ref.current = fn;
  });
  return useCallback((...args: A) => ref.current(...args), []);
}
