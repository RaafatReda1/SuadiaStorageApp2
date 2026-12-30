import { ArrowUpLeft, Check, Copy, MessageCircle, Phone } from 'lucide-react';
import { SDN_BRAND, SUPPORT_LINKS, SUPPORT_PHONES } from '../supportProfile';
import { BrandIcon } from './BrandIcon';
import styles from './VendorContactCard.module.css';

interface VendorContactCardProps {
  copiedId: string | null;
  onOpenUrl: (url: string) => void;
  onCopy: (id: string, value: string, label: string) => void;
}

export function VendorContactCard({ copiedId, onOpenUrl, onCopy }: VendorContactCardProps) {
  return (
    <aside className={styles.panel}>
      <div className={styles.head}>
        <h3 className={styles.title}>قنوات التواصل والدعم</h3>
        <span className={styles.sub}>{SDN_BRAND.engineerName} — {SDN_BRAND.engineerTitle}</span>
      </div>
      <div className={styles.section}>
        <span className={styles.secTitle}>الهاتف المباشر</span>
        {SUPPORT_PHONES.map((ph) => (
          <div key={ph.id} className={styles.phoneCard}>
            <div className={styles.info}><strong className={`${styles.num} num`} dir="ltr">{ph.number}</strong><span className={styles.meta}>{ph.label}</span></div>
            <div className={styles.acts}>
              {ph.whatsapp && <button type="button" className={styles.waBtn} onClick={() => onOpenUrl(ph.whatsapp!)}><MessageCircle size={13} /><span>واتساب</span></button>}
              <button type="button" className={styles.icBtn} onClick={() => onOpenUrl(`tel:${ph.number}`)} title="اتصال"><Phone size={13} /></button>
              <button type="button" className={styles.icBtn} onClick={() => onCopy(ph.id, ph.number, 'الرقم')} title="نسخ الرقم">{copiedId === ph.id ? <Check size={13} /> : <Copy size={13} />}</button>
            </div>
          </div>
        ))}
      </div>
      <div className={styles.section}>
        <span className={styles.secTitle}>الحسابات والمنصات الرسمية</span>
        <div className={styles.linksGrid}>
          {SUPPORT_LINKS.map((lk) => (
            <div key={lk.id} className={styles.linkCard}>
              <button type="button" className={styles.linkBtn} onClick={() => onOpenUrl(lk.url)}>
                <span className={`${styles.netIc} ${styles[lk.id]}`}><BrandIcon kind={lk.id} /></span>
                <div className={styles.info}><strong className={styles.lkTitle}>{lk.label}</strong><span className={styles.meta}>{lk.subtitle}</span></div>
                <ArrowUpLeft size={14} className={styles.arrow} />
              </button>
              <button type="button" className={styles.copyEdge} onClick={() => onCopy(lk.id, lk.url, lk.label)} title="نسخ الرابط">{copiedId === lk.id ? <Check size={13} /> : <Copy size={13} />}</button>
            </div>
          ))}
        </div>
      </div>
    </aside>
  );
}
