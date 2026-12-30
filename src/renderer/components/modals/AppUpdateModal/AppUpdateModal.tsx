import { Download, ShieldCheck, Sparkles } from 'lucide-react';
import { Button } from '../../common/Button/Button';
import { Modal } from '../../common/Modal/Modal';
import { useAppUpdater } from './useAppUpdater';
import styles from './AppUpdateModal.module.css';

export function AppUpdateModal({ enabled }: { enabled: boolean }) {
  const u = useAppUpdater(enabled);
  if (!u.open || !u.info) return null;
  const mb = u.info.assetSizeBytes > 0 ? `${(u.info.assetSizeBytes / (1024 * 1024)).toFixed(1)} MB` : '';
  const showProgress = u.busy || u.ev?.phase === 'backing_up' || u.ev?.phase === 'downloading' || u.ev?.phase === 'ready';
  return (
    <Modal open={u.open} title="يتوفر تحديث جديد لنظام سدن" onClose={u.dismiss}>
      <div className={styles.wrap}>
        <div className={styles.verCard}>
          <div className={styles.verBadge}><Sparkles size={16} /><strong>الإصدار الجديد <bdi dir="ltr" className="num">{u.info.latestVersion}</bdi></strong></div>
          <span className={styles.verMeta}>نسختك الحالية: <bdi dir="ltr" className="num">{u.info.currentVersion}</bdi>{mb ? ` • الحجم: ${mb}` : ''}</span>
        </div>
        <div className={styles.safeNote}><ShieldCheck size={16} /><span>سيتم أخذ نسخة احتياطية كاملة تلقائياً قبل استبدال ملفات التشغيل، وتبقى قاعدة البيانات وصور الألواح محفوظة بأمان.</span></div>
        {u.info.notes && <div className={styles.notes}><strong>ما الجديد في هذا الإصدار:</strong><pre>{u.info.notes}</pre></div>}
        {showProgress && (
          <div className={styles.progWrap}>
            <div className={styles.progRow}><span>{u.ev?.messageAr || 'جاري التحضير...'}</span><strong className="num">{u.ev?.pct ?? 0}%</strong></div>
            <div className={styles.bar}><div style={{ width: `${Math.max(4, u.ev?.pct ?? 0)}%` }} /></div>
          </div>
        )}
        {u.ev?.phase === 'error' && <div className={styles.err}>{u.ev.messageAr}</div>}
        {!u.info.canAutoInstall && <div className={styles.devHint}>ملاحظة: التحديث التلقائي التثبيتي يعمل على النسخة المثبتة Sdn.exe فقط.</div>}
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={u.dismiss} disabled={u.busy}>تذكيري لاحقاً</Button>
          <Button type="button" onClick={() => void u.startInstall()} disabled={u.busy || !u.info.canAutoInstall}><Download size={15} /><span>{u.busy ? 'جاري التحديث...' : 'تحديث آمن الآن'}</span></Button>
        </div>
      </div>
    </Modal>
  );
}
