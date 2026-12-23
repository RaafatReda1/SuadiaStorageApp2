import type { BoardWithStock } from '../../../../shared/types/inventory';
import { Badge } from '../../../components/common/Badge/Badge';
import { Card } from '../../../components/common/Card/Card';
import { SurfaceSwatch } from '../../../components/common/SurfaceSwatch/SurfaceSwatch';
import styles from './LowStockAlerts.module.css';

interface LowStockAlertsProps {
  boards: BoardWithStock[];
  onInspect: (board: BoardWithStock) => void;
}

export function LowStockAlerts({ boards, onInspect }: LowStockAlertsProps) {
  return (
    <Card className={styles.card}>
      <h3 className={styles.title}>تنبيهات إعادة الطلب ({boards.length})</h3>
      {boards.length === 0 ? (
        <p className={styles.ok}>جميع الأصناف فوق حد إعادة الطلب.</p>
      ) : (
        <div className={styles.list}>
          {boards.map((b) => (
            <button key={b.id} className={styles.item} onClick={() => onInspect(b)}>
              <SurfaceSwatch color={b.color} width={38} height={26} />
              <div className={styles.info}>
                <span className={styles.name}>{b.name}</span>
                <span className={styles.meta}>المتاح: {b.wholeQty} (الحد: {b.reorderLevel})</span>
              </div>
              <Badge tone={b.status === 'نفذ' ? 'err' : 'warn'}>{b.status}</Badge>
            </button>
          ))}
        </div>
      )}
    </Card>
  );
}
