import { formatDate } from '../../utils/formatDate';

export interface SupportLogsSummary {
  appVersion: string;
  platform: string;
  openErrors: number;
  openCrashes: number;
  recentLines: string[];
}

export interface SupportPhoneItem {
  id: string;
  number: string;
  label: string;
  whatsapp?: string;
}

export interface SupportLinkItem {
  id: 'portfolio' | 'linkedin' | 'github';
  label: string;
  subtitle: string;
  url: string;
}

export interface SupportFaqItem {
  id: string;
  q: string;
  a: string;
}

export const SDN_BRAND = {
  pageTitle: 'الدعم الفني وخدمة العملاء',
  pageSub: 'إرسال البلاغات مرفقة بسجلات التشغيل، التواصل المباشر مع الدعم، ومراجعة الحلول السريعة.',
  rightsAr: '© 2026 جميع الحقوق محفوظة لنظام سدن (Sdn) لإدارة المخزون والألواح',
  engineerName: 'م. رأفت رضا',
  engineerTitle: 'المطوّر المسؤول عن دعم وتطوير نظام سدن',
  whatsappPrimary: 'https://wa.me/201022779263',
};

export const SUPPORT_PHONES: SupportPhoneItem[] = [
  { id: 'p1', number: '01022779263', label: 'الخط الرئيسي — واتساب واتصال مباشر', whatsapp: 'https://wa.me/201022779263' },
  { id: 'p2', number: '0158652113', label: 'خط الدعم والمتابعة المباشرة' },
];

export const SUPPORT_LINKS: SupportLinkItem[] = [
  { id: 'portfolio', label: 'الموقع الرسمي', subtitle: 'معرض الأعمال والخدمات', url: 'https://raafat-shahin.vercel.app/' },
  { id: 'linkedin', label: 'LinkedIn', subtitle: 'الملف المهني', url: 'https://www.linkedin.com/in/raafat-rada-277841334/' },
  { id: 'github', label: 'GitHub', subtitle: 'المشاريع البرمجية', url: 'https://github.com/RaafatReda1' },
];

export const SUPPORT_FAQS: SupportFaqItem[] = [
  { id: 'faq-1', q: 'توقفت الشاشة أو ظهر خطأ غير متوقع — ما الحل السريع؟', a: 'استخدم زر «إصلاح سريع» في الشريط العلوي لفحص سلامة قاعدة البيانات وإعادة تنشيط الواجهة دون فقدان أي بيانات.' },
  { id: 'faq-2', q: 'كيف أفتح نسخة احتياطية سابقة أو أعود للبيانات الحالية؟', a: 'من تبويب «النسخ الاحتياطي» اختر «معاينة» للتصفح الآمن أو «استيراد والعمل عليها» مع حفظ نسخة أمان تلقائية.' },
  { id: 'faq-3', q: 'كيف أعدّل فاتورة وارد أو منصرف بعد حفظها؟', a: 'اضغط على العملية من السجل أو لوحة التحكم (للمدير أو المطور) لتعديل الكميات أو الأسعار وتحديث المخزون تلقائياً.' },
  { id: 'faq-4', q: 'كيف أغيّر كلمة مرور مستخدم أو أعدّل صلاحيته؟', a: 'من تبويب «الموظفون والصلاحيات» يستطيع المدير تعديل بيانات الحسابات وتفعيلها أو تعطيلها فوراً.' },
];

export function formatSupportPayload(subject: string, details: string, attachLogs: boolean, logs: SupportLogsSummary | null): string {
  const parts = ['بلاغ دعم فني — نظام سدن'];
  if (subject.trim()) parts.push(`• الموضوع: ${subject.trim()}`);
  parts.push(`• التفاصيل: ${details.trim() || 'يرجى التواصل للمساعدة الفنية.'}`);
  if (attachLogs) {
    const ver = logs?.appVersion ?? '1.0.0';
    const plat = logs?.platform ?? 'Windows';
    parts.push(`• البيئة: سدن ${ver} (${plat}) — ${formatDate(new Date().toISOString())}`);
    if (logs) {
      parts.push(`• السجلات: ${logs.openErrors} أخطاء مفتوحة، ${logs.openCrashes} أعطال`);
      if (logs.recentLines.length > 0) parts.push(`• تفاصيل السجل:\n${logs.recentLines.slice(0, 4).join('\n')}`);
    }
  }
  return parts.join('\n');
}

export function triggerClientDiagnosticsDownload(logs: SupportLogsSummary | null): string {
  const fileName = `sdn-diagnostics-${new Date().toISOString().slice(0, 10)}.json`;
  const payload = {
    app: 'Sdn Storage App', exportedAt: new Date().toISOString(), platform: logs?.platform ?? navigator.platform,
    appVersion: logs?.appVersion ?? '1.0.0', openErrors: logs?.openErrors ?? 0, openCrashes: logs?.openCrashes ?? 0,
    recentLogs: logs?.recentLines ?? [], userAgent: navigator.userAgent,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  const href = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = href; a.download = fileName; document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(href), 1500);
  return fileName;
}
