import heroArt from '../../../assets/support-hero-art.jpg';
import { SDN_BRAND } from '../supportProfile';
import styles from './SupportHeader.module.css';

interface SupportHeaderProps {
  openErrors: number;
}

export function SupportHeader({ openErrors }: SupportHeaderProps) {
  return (
    <header className={styles.wrap}>
      <div className={styles.copy}>
        <h2 className={styles.title}>{SDN_BRAND.pageTitle}</h2>
        <p className={styles.sub}>{SDN_BRAND.pageSub}</p>
        <div className={styles.metaRow}>
          <span className={`${styles.state} ${openErrors > 0 ? styles.warn : styles.ok}`}>
            <i className={styles.dot} />
            {openErrors > 0 ? `${openErrors} تنبيهات في السجل` : 'النظام يعمل باستقرار'}
          </span>
          <span className={styles.ver}>الإصدار الإنتاجي 1.0</span>
        </div>
      </div>
      <div className={styles.artFrame}>
        <img src={heroArt} alt="تصميم معماري لنظام سدن" className={styles.art} />
      </div>
    </header>
  );
}
