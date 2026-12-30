import { History, Pencil } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import { Badge } from '../../../components/common/Badge/Badge';
import { SurfaceSwatch } from '../../../components/common/SurfaceSwatch/SurfaceSwatch';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDimensions } from '../../../utils/formatDimensions';
import styles from './BoardsTableView.module.css';

interface BoardsTableViewProps {
  boards: BoardWithStock[]; readOnly: boolean;
  onEdit: (b: BoardWithStock) => void; onHistory: (b: BoardWithStock) => void;
}

export function BoardsTableView({ boards, readOnly, onEdit, onHistory }: BoardsTableViewProps) {
  return (
    <div className={styles.frame}>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead><tr>
            <th>العينة</th><th>الصنف / الكود</th><th>الفئة</th><th>المقاس</th>
            <th className={styles.cCenter}>المتاح (م / لوح)</th>
            <th className={styles.cEnd}>تكلفة اللوح</th><th className={styles.cEnd}>بيع اللوح</th>
            <th className={styles.cEnd}>بيع المتر (1D / م²)</th><th className={styles.cCenter}>الحالة</th><th className={styles.cAct}>إجراء</th>
          </tr></thead>
          <tbody>{boards.map((b) => (
            <tr key={b.id}>
              <td><SurfaceSwatch color={b.color} width={44} height={26} /></td>
              <td><div className={styles.item}><strong>{b.name}</strong><small dir="ltr">{b.skuCode}</small></div></td>
              <td>{b.categoryName}</td>
              <td>{formatDimensions(b.lengthCm, b.widthCm, b.thicknessCm)}</td>
              <td className={styles.cCenter}><div className={styles.item}><strong className="num">{b.totalAvailableMeters1d} م</strong><small className="num">{b.wholeQty} لوح</small></div></td>
              <td className={styles.cEnd}><span className="num">{b.defaultCost > 0 ? formatCurrency(b.defaultCost) : '—'}</span></td>
              <td className={`${styles.cEnd} ${styles.bold}`}><span className="num">{b.defaultSellingPrice > 0 ? formatCurrency(b.defaultSellingPrice) : '—'}</span></td>
              <td className={styles.cEnd}><div className={styles.item}><span className="num">{b.pricePerMeter1d ? formatCurrency(b.pricePerMeter1d) : '—'}</span><small><span className="num">{b.pricePerSqm2d ? formatCurrency(b.pricePerSqm2d) : '—'}</span></small></div></td>
              <td className={styles.cCenter}><Badge tone={b.status === 'متوفر' ? 'ok' : b.status === 'نفذ' ? 'err' : 'warn'}>{b.status}</Badge></td>
              <td className={styles.cAct}>
                <div className={styles.acts}>
                  {!readOnly && <button type="button" className={styles.ic} onClick={() => onEdit(b)} title="تعديل الصنف"><Pencil size={13} /></button>}
                  <button type="button" className={styles.ic} onClick={() => onHistory(b)} title="السجل"><History size={13} /></button>
                </div>
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
