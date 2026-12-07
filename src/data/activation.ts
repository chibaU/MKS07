import { type QueryResult } from '@tauri-apps/plugin-sql';
import { runExclusive } from './connection';
import { settingsService } from './settings';

// ── ميزة تفعيل الجهاز (راجع AI_CONTEXT.md القسم 9) ──
// device_id هذا الجهاز تحديداً يُخزَّن كسطر عادي في settings (لا عمود/جدول
// خاص به) لأنه بيانات فردية بسيطة تماماً كبيانات صاحب المؤسسة الموجودة أصلاً
// في نفس الجدول. trusted_devices (أدناه) منفصل تماماً: يحمل فقط قائمة
// معرّفات الأجهزة المسموح لها بالعمل، لا أي بيانات عن الجهاز الحالي بعينه.
export const SETTINGS_KEY_DEVICE_ID = 'device_id';

export interface TrustedDevice {
  device_id: string;
  activated_at: string;
}

// كود التحقق من كود التفعيل السري نفسه (verify_activation_code) موجود فقط
// في Rust (src-tauri/src/activation.rs) عمداً — هذه الخدمة لا تتحقق من أي
// كود، فقط تدير معرّف الجهاز وقائمة الموثوقين محلياً بعد أن يُتحقَّق من
// الكود من جهة Rust.
export const activationService = {
  // يولّد معرّف جهاز عشوائياً (UUID) مرة واحدة فقط ويثبته دائماً في settings،
  // أو يعيد نفس القيمة المولَّدة سابقاً إن كانت موجودة أصلاً. لا يتغيّر هذا
  // المعرّف بعد أول توليد له طوال عمر ملف mks.db هذا.
  async getOrCreateDeviceId(): Promise<string> {
    const existing = await settingsService.get(SETTINGS_KEY_DEVICE_ID);
    if (existing) return existing;

    const generated = crypto.randomUUID();
    await settingsService.update(SETTINGS_KEY_DEVICE_ID, generated);
    return generated;
  },

  async isDeviceTrusted(deviceId: string): Promise<boolean> {
    return await runExclusive(async (raw) => {
      const rows = await raw.select<{ device_id: string }[]>(
        'SELECT device_id FROM trusted_devices WHERE device_id = $1 LIMIT 1',
        [deviceId]
      );
      return rows.length > 0;
    });
  },

  // تُستدعى فقط بعد نجاح verify_activation_code من جهة Rust. INSERT OR
  // IGNORE بدل INSERT عادي: استدعاء مزدوج غير متوقَّع (مثلاً StrictMode في
  // التطوير) لا يجب أن يفشل بخطأ UNIQUE.
  async trustDevice(deviceId: string): Promise<QueryResult> {
    return await runExclusive((raw) =>
      raw.execute(
        'INSERT OR IGNORE INTO trusted_devices (device_id, activated_at) VALUES ($1, $2)',
        [deviceId, new Date().toISOString()]
      )
    );
  }
};
