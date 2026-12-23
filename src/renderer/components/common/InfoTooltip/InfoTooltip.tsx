import { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { HelpCircle } from 'lucide-react';
import styles from './InfoTooltip.module.css';

interface InfoTooltipProps { title: string; body: string; formula?: string; light?: boolean; }

export function InfoTooltip({ title, body, formula, light }: InfoTooltipProps) {
  const btnRef = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number; below: boolean } | null>(null);

  const open = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    const width = 276;
    const below = r.top < 155;
    const left = Math.max(12, Math.min(window.innerWidth - width - 12, r.left + r.width / 2 - width / 2));
    setPos({ top: below ? r.bottom + 8 : r.top - 8, left, below });
  };
  const close = () => setPos(null);

  return (
    <>
      <button ref={btnRef} type="button" aria-label={`شرح ${title}`}
        className={`${styles.trigger} ${light ? styles.light : ''}`}
        onMouseEnter={open} onMouseLeave={close} onFocus={open} onBlur={close}
        onClick={(e) => { e.stopPropagation(); if (pos) close(); else open(); }}
        onPointerDown={(e) => e.stopPropagation()}>
        <HelpCircle size={14} />
      </button>
      {pos && createPortal(
        <div role="tooltip" className={`${styles.pop} ${pos.below ? styles.below : styles.above}`} style={{ top: pos.top, left: pos.left }}>
          <strong className={styles.title}>{title}</strong>
          <p className={styles.body}>{body}</p>
          {formula && <div className={styles.formula}>{formula}</div>}
        </div>,
        document.body,
      )}
    </>
  );
}
