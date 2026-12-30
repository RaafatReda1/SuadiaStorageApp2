import { useState } from 'react';
import { Check, Copy, FileDown, Send } from 'lucide-react';
import { Button } from '../../../components/common/Button/Button';
import { formatSupportPayload, SDN_BRAND, type SupportLogsSummary } from '../supportProfile';
import styles from './SupportTicketCard.module.css';

interface SupportTicketCardProps {
  logs: SupportLogsSummary | null; copiedId: string | null; exporting: boolean;
  onOpenUrl: (url: string) => void; onCopy: (id: string, value: string, label: string) => void; onExportLogs: () => void;
}

export function SupportTicketCard({ logs, copiedId, exporting, onOpenUrl, onCopy, onExportLogs }: SupportTicketCardProps) {
  const [subject, setSubject] = useState(''); const [details, setDetails] = useState('');
  const [attachLogs, setAttachLogs] = useState(true); const [showPreview, setShowPreview] = useState(false);
  const payload = formatSupportPayload(subject, details, attachLogs, logs);
  const logSummary = logs ? `${logs.openErrors} أخطاء مفتوحة • ${logs.recentLines.length} سجل حديث` : 'ملخص النظام وسجل التشغيل';

  return (
    <section className={styles.panel}>
      <div className={styles.head}>
        <h3 className={styles.title}>إرسال بلاغ فني مع السجلات</h3>
        <span className={styles.hint}>تُرفق سجلات الأخطاء تلقائياً لتسريع التشخيص</span>
      </div>
      <div className={styles.body}>
        <input className={styles.input} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="عنوان مختصر للمشكلة أو الطلب (اختياري)..." />
        <textarea className={styles.area} rows={4} value={details} onChange={(e) => setDetails(e.target.value)} placeholder="اكتب تفاصيل ما واجهته أو اسم الشاشة التي ظهر بها الخطأ..." />
        <div className={styles.logsBar}>
          <label className={styles.checkRow}>
            <input type="checkbox" checked={attachLogs} onChange={(e) => setAttachLogs(e.target.checked)} />
            <span>إرفاق سجل الأخطاء وبيانات النظام تلقائياً</span>
          </label>
          <div className={styles.logsMeta}>
            <span className={styles.logStat}>{logSummary}</span>
            <button type="button" className={styles.textLink} onClick={() => setShowPreview((v) => !v)}>{showPreview ? 'إخفاء المعاينة' : 'معاينة السجل'}</button>
          </div>
        </div>
        {showPreview && (
          <pre className={styles.logBox} dir="ltr">{logs?.recentLines.length ? logs.recentLines.join('\n') : `Sdn v${logs?.appVersion ?? '1.0.0'} • ${logs?.platform ?? 'Windows'} • No open errors recorded.`}</pre>
        )}
        <div className={styles.foot}>
          <Button size="md" onClick={() => onOpenUrl(`${SDN_BRAND.whatsappPrimary}?text=${encodeURIComponent(payload)}`)}><Send size={14} /><span>إرسال البلاغ عبر واتساب</span></Button>
          <Button variant="secondary" size="md" onClick={() => onCopy('ticket-msg', payload, 'البلاغ والسجلات')}>{copiedId === 'ticket-msg' ? <Check size={14} /> : <Copy size={14} />}<span>نسخ البلاغ مع السجلات</span></Button>
          <Button variant="ghost" size="sm" disabled={exporting} onClick={onExportLogs}><FileDown size={14} /><span>{exporting ? 'جاري التصدير...' : 'تصدير ملف السجلات'}</span></Button>
        </div>
      </div>
    </section>
  );
}
