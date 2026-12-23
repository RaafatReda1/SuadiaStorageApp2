import { Phone, Plus } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Badge } from '../../../components/common/Badge/Badge';
import { Button } from '../../../components/common/Button/Button';
import styles from './PartyColumn.module.css';

export interface PartyItemRow {
  id: number;
  name: string;
  tag?: string;
  tagTone?: 'lime' | 'ok' | 'info' | 'warn' | 'neutral';
  phone?: string | null;
  linkedCount?: number;
}

interface PartyColumnProps {
  title: string;
  subtitle: string;
  Icon: LucideIcon;
  accent: 'lime' | 'info' | 'warn';
  items: PartyItemRow[];
  readOnly: boolean;
  addLabel: string;
  onAdd: () => void;
}

export function PartyColumn({ title, subtitle, Icon, accent, items, readOnly, addLabel, onAdd }: PartyColumnProps) {
  return (
    <section className={styles.col}>
      <div className={styles.head}>
        <div className={styles.hLeft}>
          <span className={`${styles.ic} ${styles[accent]}`}><Icon size={17} /></span>
          <div className={styles.titles}><strong>{title}</strong><small>{subtitle}</small></div>
        </div>
        <span className={styles.cnt}><span className="num">{items.length}</span></span>
      </div>
      {!readOnly && <Button variant="secondary" size="sm" className={styles.addBtn} onClick={onAdd}><Plus size={14} /><span>{addLabel}</span></Button>}
      <div className={styles.list}>
        {items.length === 0 ? <p className={styles.empty}>لا توجد سجلات مطابقة.</p> : items.map((it) => (
          <div key={it.id} className={styles.row}>
            <div className={styles.rTop}><strong>{it.name}</strong>{it.tag && <Badge tone={it.tagTone ?? 'neutral'}>{it.tag}</Badge>}</div>
            {(it.phone || (it.linkedCount ?? 0) > 0) && (
              <div className={styles.rMeta}>
                {it.phone && <span className={styles.phone}><Phone size={11} /><span dir="ltr">{it.phone}</span></span>}
                {(it.linkedCount ?? 0) > 0 && <span className={styles.link}><span className="num">{it.linkedCount}</span> أصناف مرتبطة</span>}
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
