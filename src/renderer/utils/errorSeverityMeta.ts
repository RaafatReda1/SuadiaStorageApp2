import type { AppErrorRow, AppErrorSeverity, AppErrorSource } from '../../shared/types/api';

export const ERROR_SEVERITY_META: Record<
  AppErrorSeverity,
  { labelAr: string; tone: 'err' | 'warn' | 'info'; accent: string }
> = {
  crash: { labelAr: 'انهيار حرج', tone: 'err', accent: '#ef4444' },
  error: { labelAr: 'خطأ برمجي', tone: 'err', accent: '#f97316' },
  warning: { labelAr: 'تحذير تشغيلي', tone: 'warn', accent: 'var(--status-warn-text)' },
};

export const ERROR_SOURCE_LABELS: Record<AppErrorSource, string> = {
  main: 'العملية الرئيسية',
  renderer: 'الواجهة الأمامية',
  ipc: 'قناة IPC',
  react: 'مكوّن React',
  database: 'قاعدة البيانات',
};

export function formatErrorReportMarkdown(err: AppErrorRow): string {
  const lines = [
    `## Sdn Error Report (#${err.id})`,
    `- **Severity:** ${err.severity.toUpperCase()} (${ERROR_SEVERITY_META[err.severity].labelAr})`,
    `- **Source:** ${err.source} (${ERROR_SOURCE_LABELS[err.source]})`,
    `- **Code:** \`${err.code}\``,
    `- **Occurrences:** ${err.occurrences}`,
    `- **Status:** ${err.status}`,
    `- **First Seen:** ${err.createdAt}`,
    `- **Last Seen:** ${err.lastSeenAt}`,
    '',
    '### Message',
    err.message,
  ];
  if (err.stack) lines.push('', '### Stack Trace', '```text', err.stack, '```');
  if (err.contextJson) lines.push('', '### Context', '```json', err.contextJson, '```');
  return lines.join('\n');
}
