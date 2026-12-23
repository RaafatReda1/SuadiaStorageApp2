import { FileSpreadsheet, History } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import { Badge } from '../../../components/common/Badge/Badge';
import { Button } from '../../../components/common/Button/Button';
import { SurfaceSwatch } from '../../../components/common/SurfaceSwatch/SurfaceSwatch';
import { formatCurrency } from '../../../utils/formatCurrency';
import { formatDimensions } from '../../../utils/formatDimensions';
import styles from './BoardsTab.module.css';

interface BoardsTabProps {
  boards: BoardWithStock[]; readOnly: boolean;
  onHistory: (board: BoardWithStock) => void; onImportExcel: () => void;
}

export function BoardsTab({ boards, readOnly, onHistory, onImportExcel }: BoardsTabProps) {
  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <span>إجمالي الأصناف المسجلة: {boards.length}</span>
        {!readOnly && <Button variant="secondary" size="sm" onClick={onImportExcel}><FileSpreadsheet size={16} /> استيراد من Excel</Button>}
      </div>
      <div className={styles.scroll}>
        <table className={styles.table}>
          <thead><tr><th>العينة</th><th>الكود</th><th>الاسم</th><th>الفئة</th><th>المقاس</th><th>كامل</th><th>بواقي</th><th>التكلفة</th><th>البيع</th><th>سعر 1D</th><th>سعر 2D</th><th>الحالة</th><th></th></tr></thead>
          <tbody>
            {boards.map((b) => (
              <tr key={b.id}>
                <td><SurfaceSwatch color={b.color} width={44} height={26} /></td>
                <td>{b.skuCode}</td><td><strong>{b.name}</strong></td><td>{b.categoryName}</td>
                <td>{formatDimensions(b.lengthCm, b.widthCm, b.thicknessCm)}</td>
                <td className="num">{b.wholeQty}</td><td className="num">{b.partialCount}</td>
                <td className="num">{formatCurrency(b.defaultCost)}</td><td className="num">{formatCurrency(b.defaultSellingPrice)}</td>
                <td className="num">{b.pricePerMeter1d ? formatCurrency(b.pricePerMeter1d) : '-'}</td>
                <td className="num">{b.pricePerSqm2d ? formatCurrency(b.pricePerSqm2d) : '-'}</td>
                <td><Badge tone={b.status === 'متوفر' ? 'ok' : b.status === 'نفذ' ? 'err' : 'warn'}>{b.status}</Badge></td>
                <td><Button variant="ghost" size="sm" onClick={() => onHistory(b)}><History size={15} /></Button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
