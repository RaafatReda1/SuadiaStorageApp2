import type { ReactNode } from 'react';
import styles from './SectionHeader.module.css';

interface SectionHeaderProps {
  icon: ReactNode;
  title: string;
  subtitle: string;
  badge?: string;
  tone?: 'lime' | 'ok' | 'info' | 'warn';
}

export function SectionHeader({ icon, title, subtitle, badge, tone = 'lime' }: SectionHeaderProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.main}>
        <span className={`${styles.icon} ${styles[tone]}`}>{icon}</span>
        <div className={styles.texts}>
          <div className={styles.row}>
            <h2 className={styles.title}>{title}</h2>
            {badge && <span className={`${styles.badge} ${styles[tone]}`}>{badge}</span>}
          </div>
          <p className={styles.sub}>{subtitle}</p>
        </div>
      </div>
      <span className={styles.rule} aria-hidden="true" />
    </div>
  );
}
