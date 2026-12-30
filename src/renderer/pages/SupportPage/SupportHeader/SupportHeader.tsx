import { RefreshCw } from 'lucide-react';
import heroArt from '../../../assets/support-hero-art.jpg';
import { SDN_BRAND } from '../supportProfile';
import styles from './SupportHeader.module.css';

interface SupportHeaderProps { openErrors: number; version?: string; checkingUpdate?: boolean; onCheckUpdate?: () => void; }

export function SupportHeader({ openErrors, version, checkingUpdate, onCheckUpdate }: SupportHeaderProps) {
  return (
    <header className={styles.wrap}>
      <div className={styles.copy}>
        <h2 className={styles.title}>{SDN_BRAND.pageTitle}</h2>
        <p className={styles.sub}>{SDN_BRAND.pageSub}</p>
        <div className={styles.metaRow}>
          <span className={`${styles.state} ${openErrors > 0 ? styles.warn : styles.ok}`}><i className={styles.dot} />{openErrors > 0 ? `${openErrors} تنبيهات في السجل` : 'النظام يعمل باستقرار'}</span>
          <span className={styles.ver}>الإصدار الإنتاجي <bdi dir="ltr" className="num">{version || '1.0.0'}</bdi></span>
          {onCheckUpdate && <button type="button" className={styles.updBtn} onClick={onCheckUpdate} disabled={checkingUpdate}><RefreshCw size={12} className={checkingUpdate ? styles.spin : ''} /><span>{checkingUpdate ? 'جاري الفحص...' : 'التحقق من التحديثات'}</span></button>}
        </div>
      </div>
      <div className={styles.artFrame}><img src={heroArt} alt="تصميم معماري لنظام سدن" className={styles.art} /></div>
    </header>
  );
}
