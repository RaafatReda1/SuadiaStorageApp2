import { Check } from 'lucide-react';
import heroArt from '../../assets/support-hero-art.jpg';
import { SdnLogo } from '../../components/common/SdnLogo/SdnLogo';
import type { InstallerScreen } from '../useInstallerFlow';
import styles from './InstallerSidebar.module.css';

interface InstallerSidebarProps {
  screen: InstallerScreen;
  isUninstalling: boolean;
}

const STEPS = [
  { id: 'step1', n: 1, title: 'المسار والاختصارات' },
  { id: 'step2', n: 2, title: 'التخصيص واستيراد البيانات' },
  { id: 'progress', n: 3, title: 'التثبيت والإعداد' },
];

export function InstallerSidebar({ screen, isUninstalling }: InstallerSidebarProps) {
  const rank = screen === 'step1' ? 1 : screen === 'step2' ? 2 : screen === 'progress' || screen === 'done' ? 3 : 0;
  return (
    <aside className={styles.side}>
      <img src={heroArt} alt="" className={styles.bgArt} aria-hidden="true" />
      <div className={styles.scrim} aria-hidden="true" />
      <div className={styles.inner}>
        <SdnLogo onDark size="md" />
        <p className={styles.tagline}>نظام إدارة مخزون الألواح والقص المرئي للبيئات التجارية</p>
        {isUninstalling ? (
          <div className={styles.unPill}>وضع إلغاء التثبيت</div>
        ) : (
          <ol className={styles.steps}>
            {STEPS.map((st) => {
              const active = st.n === rank;
              const done = st.n < rank || screen === 'done';
              return (
                <li key={st.id} className={`${styles.step} ${active ? styles.active : ''} ${done ? styles.done : ''}`}>
                  <span className={styles.badge}>{done ? <Check size={12} /> : st.n}</span>
                  <span>{st.title}</span>
                </li>
              );
            })}
          </ol>
        )}
        <span className={styles.ver}>الإصدار 1.0.0 • سدن</span>
      </div>
    </aside>
  );
}
