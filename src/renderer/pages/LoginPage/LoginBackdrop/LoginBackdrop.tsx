import { useRef } from 'react';
import { useLoginAmbientMotion } from '../../../hooks/useLoginAmbientMotion';
import styles from './LoginBackdrop.module.css';

export function LoginBackdrop({ contained = false }: { contained?: boolean }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const parallaxRef = useRef<HTMLDivElement>(null);
  useLoginAmbientMotion(rootRef, parallaxRef);

  return (
    <div ref={rootRef} className={`${styles.root} ${contained ? styles.contained : ''}`} aria-hidden="true">
      <div className={styles.grid} />
      <div data-orb className={`${styles.orb} ${styles.orbLime}`} />
      <div data-orb className={`${styles.orb} ${styles.orbGold}`} />
      <div data-orb className={`${styles.orb} ${styles.orbSlate}`} />
      <div ref={parallaxRef} className={styles.parallax}>
        <div data-slab className={`${styles.slab} ${styles.slabMarble}`}><i className={styles.corner} /></div>
        <div data-slab className={`${styles.slab} ${styles.slabSlate}`} />
        <div data-slab className={`${styles.slab} ${styles.slabWood}`} />
        <div data-slab className={`${styles.slab} ${styles.slabQuartz}`} />
        <div data-slab className={`${styles.slab} ${styles.slabCad}`}><i className={styles.cutLine} /></div>
      </div>
    </div>
  );
}
