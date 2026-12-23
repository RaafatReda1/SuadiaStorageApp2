export type AuditCategory = 'security' | 'movements' | 'critical' | 'system';

export interface AuditEventMeta {
  labelAr: string;
  category: AuditCategory;
  tone: 'ok' | 'warn' | 'err' | 'info' | 'lime' | 'neutral';
  accent: string;
  highlightRow?: boolean;
}

const DEFAULT_META: AuditEventMeta = {
  labelAr: 'عملية نظام',
  category: 'system',
  tone: 'neutral',
  accent: 'var(--text-muted)',
};

const ACTION_META: Record<string, AuditEventMeta> = {
  login: { labelAr: 'تسجيل دخول', category: 'security', tone: 'ok', accent: 'var(--status-ok-text)' },
  logout: { labelAr: 'تسجيل خروج', category: 'security', tone: 'neutral', accent: 'var(--text-muted)' },
  staff_create: { labelAr: 'إنشاء حساب', category: 'security', tone: 'info', accent: 'var(--status-info-text)', highlightRow: true },
  staff_update: { labelAr: 'تعديل صلاحية/حساب', category: 'security', tone: 'warn', accent: 'var(--status-warn-text)', highlightRow: true },
  stock_in: { labelAr: 'تسجيل وارد', category: 'movements', tone: 'ok', accent: 'var(--status-ok-text)' },
  stock_in_update: { labelAr: 'تعديل حركة وارد', category: 'critical', tone: 'warn', accent: 'var(--status-warn-text)', highlightRow: true },
  stock_out_whole: { labelAr: 'صرف لوح كامل', category: 'movements', tone: 'info', accent: 'var(--status-info-text)' },
  stock_out_cut: { labelAr: 'صرف بالقص', category: 'movements', tone: 'lime', accent: 'var(--sdn-lime)' },
  stock_out_update: { labelAr: 'تعديل حركة منصرف', category: 'critical', tone: 'warn', accent: 'var(--status-warn-text)', highlightRow: true },
  board_create: { labelAr: 'إضافة صنف', category: 'movements', tone: 'info', accent: 'var(--status-info-text)' },
  board_update: { labelAr: 'تعديل صنف', category: 'movements', tone: 'neutral', accent: 'var(--text-secondary)' },
  piece_scrap: { labelAr: 'إتلاف بواقي (هالك)', category: 'critical', tone: 'err', accent: 'var(--status-err-text)', highlightRow: true },
  excel_import: { labelAr: 'استيراد Excel', category: 'critical', tone: 'warn', accent: 'var(--status-warn-text)', highlightRow: true },
  backup_create: { labelAr: 'نسخة احتياطية', category: 'system', tone: 'lime', accent: 'var(--sdn-lime)' },
  db_maintenance: { labelAr: 'صيانة القاعدة', category: 'system', tone: 'info', accent: 'var(--status-info-text)' },
  diagnostics_export: { labelAr: 'تصدير تشخيص', category: 'system', tone: 'neutral', accent: 'var(--text-secondary)' },
};

export function getAuditEventMeta(action: string): AuditEventMeta {
  return ACTION_META[action] ?? DEFAULT_META;
}

export const AUDIT_CATEGORY_LABELS: Record<AuditCategory | 'all', string> = {
  all: 'الكل',
  security: 'أمن وصلاحيات',
  movements: 'حركات المخزون',
  critical: 'أحداث حرجة',
  system: 'النظام',
};

export const TABLE_LABELS_AR: Record<string, string> = {
  boards: 'الأصناف والألواح',
  board_pieces: 'البواقي المقصوصة',
  stock_in: 'حركات الوارد',
  stock_out: 'حركات المنصرف',
  categories: 'الفئات',
  colors: 'الألوان والخامات',
  suppliers: 'الموردون',
  clients: 'العملاء والورش',
  staff: 'الموظفون',
  audit_logs: 'سجل العمليات',
};
