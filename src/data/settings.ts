import { type QueryResult } from '@tauri-apps/plugin-sql';
import { runExclusive } from './connection';

export interface Setting {
  key: string;
  value: string;
}

// ── طباعة الفاتورة (راجع PRINTING.md) ──
// اسم الطابعة التي يختارها المستخدم من صفحة الإعدادات (بطاقة «طريقة الطباعة»،
// وضع «طباعة مباشرة») ويُمرَّر كما حُفظ إلى أمر print_webview. قيمة فارغة/غائبة
// تعني «طابعة ويندوز الافتراضية».
export const SETTINGS_KEY_PRINTER_NAME = 'invoice_printer_name';

export const settingsService = {
  async get(key: string): Promise<string | null> {
    return await runExclusive(async (raw) => {
      const rows = await raw.select<Setting[]>(
        'SELECT key, value FROM settings WHERE key = $1 LIMIT 1',
        [key]
      );

      return rows[0]?.value ?? null;
    });
  },

  async update(key: string, value: string): Promise<QueryResult> {
    return await runExclusive((raw) =>
      raw.execute(
        'INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
        [key, value]
      )
    );
  }
};
