import type { BoardWithStock } from '../../../../shared/types/inventory';
import { Badge } from '../../../components/common/Badge/Badge';
import { Card } from '../../../components/common/Card/Card';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { SurfaceSwatch } from '../../../components/common/SurfaceSwatch/SurfaceSwatch';
import { CARD_HELP } from '../../../utils/dashboardHelpTexts';
import styles from './LowStockAlerts.module.css';

interface LowStockAlertsProps {
  boards: BoardWithStock[];
  onInspect: (board: BoardWithStock) => void;
}

export function LowStockAlerts({ boards, onInspect }: LowStockAlertsProps) {
  return (
    <Card className={styles.card}>
      <div className={styles.titleRow}><h3 className={styles.title}>تنبيهات إعادة الطلب ({boards.length})</h3><InfoTooltip {...CARD_HELP.lowStockAlerts} /></div>
      {boards.length === 0 ? (
        <p className={styles.ok}>جميع الأصناف والألوان فوق حد إعادة الطلب.</p>
      ) : (
        <div className={styles.list}>
          {boards.map((b) => {
            const lowVars = (b.variants ?? []).filter((v) => v.isLowStock);
            const sub = lowVars.length > 0
              ? `ألوان منخفضة (${lowVars.length}): ${lowVars.slice(0, 2).map((v) => `${v.variantName} (${v.totalMeters} م)`).join('، ')}${lowVars.length > 2 ? '...' : ''}`
              : `المتاح: ${b.totalAvailableMeters1d} م • حد الطلب: ${b.reorderLevel} م`;
            return (
              <button key={b.id} className={styles.item} onClick={() => onInspect(b)}>
                <SurfaceSwatch color={b.color} width={38} height={26} />
                <div className={styles.info}><span className={styles.name}>{b.name}</span><span className={styles.meta}>{sub}</span></div>
                <Badge tone={b.status === 'نفذ' ? 'err' : 'warn'}>{lowVars.length > 0 ? `${lowVars.length} لون` : b.status}</Badge>
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
