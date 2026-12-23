import type { HelpInfo } from './dashboardHelpTexts';

export type BackupDatePreset = 'this_month' | 'last_90d' | 'last_year' | 'clear';

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeBackupDatePreset(preset: BackupDatePreset): {
  fromDate: string;
  toDate: string;
  suggestedName: string;
} {
  const now = new Date();
  const today = toIsoDate(now);
  if (preset === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const ym = today.slice(0, 7);
    return { fromDate: toIsoDate(start), toDate: today, suggestedName: `backup_month_${ym}` };
  }
  if (preset === 'last_90d') {
    const start = new Date(now.getTime() - 90 * 86400000);
    return { fromDate: toIsoDate(start), toDate: today, suggestedName: `backup_90d_${today}` };
  }
  if (preset === 'last_year') {
    const yr = now.getFullYear() - 1;
    return { fromDate: `${yr}-01-01`, toDate: `${yr}-12-31`, suggestedName: `archive_${yr}` };
  }
  return { fromDate: '', toDate: '', suggestedName: `backup_${today}` };
}

export const BACKUP_HELP: Record<'overview' | 'scope' | 'destination' | 'preview', HelpInfo> = {
  overview: {
    title: 'ما هو مركز النسخ الاحتياطي والأرشيف؟',
    body: 'يحفظ لقطة مستقلة تماماً من بيانات المستودع داخل مجلد منفصل. يمكنك لاحقاً فتح أي نسخة قديمة لاستعراض أرصدتها وحركاتها بوضع القراءة فقط دون تعديل أو فقدان بياناتك الحالية.',
  },
  scope: {
    title: 'الفرق بين النسخة الشاملة والمخصصة',
    body: 'النسخة الشاملة تحفظ كل الأصناف والحركات والأرصدة كما هي الآن. أما النسخة المخصصة فتسمح بأرشفة سنة محددة أو مجموعة أصناف بعينها (مثل أرشيف مبيعات عام 2025).',
  },
  destination: {
    title: 'مكان حفظ النسخة الاحتياطية',
    body: 'الحفظ في المسار الافتراضي للبرنامج يضمن ظهور النسخة مباشرة في قائمة الأرشيف. يمكنك أيضاً اختيار قرص خارجي أو فلاشة لحفظ نسخة احتياطية إضافية بأمان.',
  },
  preview: {
    title: 'معاينة النسخ المحفوظة بأمان',
    body: 'عند الضغط على «معاينة» يفتح النظام النسخة بوضع القراءة فقط ويظهر شريط تنبيه علوي للعودة إلى البيانات الحية في أي لحظة.',
  },
};
