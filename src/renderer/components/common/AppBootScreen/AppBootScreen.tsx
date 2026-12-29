import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import styles from './AppBootScreen.module.css';

interface BootStep { id: string; labelAr: string; status: string; ms?: number; error?: string; }

export function AppBootScreen() {
  const [pct, setPct] = useState(82);
  const [msg, setMsg] = useState('جاري التحقق من صلاحية الجلسة...');
  const [err, setErr] = useState<string | null>(null);
  const [steps, setSteps] = useState<BootStep[]>([]);

  useEffect(() => {
    window.sdnApi.system?.getBootStatus?.().then((st) => {
      if (!st) return;
      setPct(Math.max(85, st.progress));
      setSteps(st.steps);
      if (st.error) setErr(st.error);
    }).catch((e) => setErr(e instanceof Error ? e.message : 'تعذر قراءة حالة التهيئة'));
    const t = setTimeout(() => setPct((p) => Math.max(p, 94)), 250);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className={styles.wrap}>
      <div className={styles.card}>
        <div className={styles.top}><strong>سدن | نظام إدارة المخزون</strong><span className={styles.pct}>{pct}%</span></div>
        <div className={styles.track}><div className={`${styles.fill} ${err ? styles.fillErr : ''}`} style={{ width: `${pct}%` }} /></div>
        <p className={styles.msg}>{err ? 'حدث عارض أثناء التهيئة' : msg}</p>
        {steps.length > 0 && <div className={styles.steps}>{steps.map((s) => <span key={s.id} className={styles[s.status] ?? ''}>{s.status === 'done' ? '✓' : s.status === 'error' ? '✕' : '◐'} {s.labelAr}{s.ms != null ? ` (${s.ms}ms)` : ''}</span>)}</div>}
        {err && <div className={styles.err}><span>{err}</span><button type="button" className={styles.btn} onClick={() => { setErr(null); setMsg('إعادة التحقق...'); window.location.reload(); }}><RefreshCw size={13} /> إعادة المحاولة</button></div>}
      </div>
    </div>
  );
}
