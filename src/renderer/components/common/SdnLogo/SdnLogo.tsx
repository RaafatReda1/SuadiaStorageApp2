import logoCompact from '../../../assets/sdn-logo-compact.png';
import logoDark from '../../../assets/sdn-logo-dark.png';
import logoLight from '../../../assets/sdn-logo-light.png';
import styles from './SdnLogo.module.css';

interface SdnLogoProps {
  compact?: boolean;
  onDark?: boolean;
  size?: 'md' | 'lg';
}

export function SdnLogo({ compact = false, onDark = false, size = 'md' }: SdnLogoProps) {
  if (compact) {
    return (
      <div className={styles.compact} aria-label="سدن Sdn">
        <img src={logoCompact} alt="سدن Sdn" className={styles.compactImg} />
      </div>
    );
  }
  const sz = size === 'lg' ? styles.lg : styles.md;
  if (onDark) {
    return (
      <div className={styles.wrap} aria-label="سدن Sdn">
        <img src={logoDark} alt="سدن Sdn" className={`${styles.img} ${sz}`} />
      </div>
    );
  }
  return (
    <div className={styles.wrap} aria-label="سدن Sdn">
      <img src={logoLight} alt="سدن Sdn" className={`${styles.img} ${sz} ${styles.lightOnly}`} />
      <img src={logoDark} alt="سدن Sdn" className={`${styles.img} ${sz} ${styles.darkOnly}`} />
    </div>
  );
}
