import { FIELD_CSS } from "./fields/fieldStyles";

// تنسيق لوحة إدخال البند مستقل عن حالتها حتى يبقى المكوّن المسؤول عن التفاعل صغيراً.
export const LINE_ENTRY_CSS = `
  .le-row {
    --le-action-h: 60px;  /* ارتفاع زر الإدراج وبطاقة وزن الصناديق الفارغة معاً */
    --le-pad: 14px;       /* حشوة لوحة الصناديق */
    --le-border: 1px;     /* حدّ لوحة الصناديق */
    display: flex; align-items: stretch; gap: 24px;
  }
  /* الحشوة السفلية = حشوة اللوحة + حدّها، فيقع الزر على خط البطاقة نفسه */
  .le-fields {
    flex: 2 1 340px; min-width: 0; display: flex; flex-direction: column; gap: 16px;
    padding-bottom: calc(var(--le-pad) + var(--le-border));
  }
  .le-boxes {
    flex: 3 1 520px; min-width: 0; box-sizing: border-box;
    display: flex; flex-direction: column; gap: 12px; padding: var(--le-pad);
    background-color: #F8FAFC; border: var(--le-border) solid #E2E8F0; border-radius: 12px;
  }
  .le-box-scroll {
    flex: 1 1 auto; min-height: 0;
    max-height: clamp(360px, calc(100vh - 340px), 600px);
    overflow-y: auto; margin: -2px; padding: 2px;
    container-type: inline-size;
  }
  .le-box-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; }
  @container (max-width: 480px) {
    .le-box-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  }
  @media (max-width: 1100px) {
    .le-row { flex-direction: column; }
    .le-fields, .le-boxes { flex: 0 0 auto; }
    .le-fields { padding-bottom: 0; }
  }
  .le-box-input:focus { outline: 2px solid #2563EB; outline-offset: 1px; }
  .le-box-card { transition: background-color .12s, border-color .12s; }
  @media (prefers-reduced-motion: reduce) { .le-box-card { transition: none; } }
  ${FIELD_CSS}
`;
