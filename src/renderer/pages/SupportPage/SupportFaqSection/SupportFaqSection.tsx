import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SUPPORT_FAQS } from '../supportProfile';
import styles from './SupportFaqSection.module.css';

export function SupportFaqSection() {
  const [openId, setOpenId] = useState<string>(SUPPORT_FAQS[0]?.id ?? '');
  return (
    <section className={styles.wrap}>
      <div className={styles.head}>
        <h3 className={styles.title}>إرشادات سريعة قبل التواصل</h3>
        <span className={styles.sub}>حلول مباشرة لأبرز الحالات التشغيلية داخل نظام سدن</span>
      </div>
      <div className={styles.list}>
        {SUPPORT_FAQS.map((item) => {
          const open = openId === item.id;
          return (
            <div key={item.id} className={styles.item}>
              <button type="button" className={styles.qBtn} onClick={() => setOpenId(open ? '' : item.id)}>
                <span>{item.q}</span>
                <ChevronDown size={15} className={`${styles.chev} ${open ? styles.rot : ''}`} />
              </button>
              {open && <p className={styles.ans}>{item.a}</p>}
            </div>
          );
        })}
      </div>
    </section>
  );
}
