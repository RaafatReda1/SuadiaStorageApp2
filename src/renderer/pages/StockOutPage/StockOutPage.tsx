import type { BoardWithStock, Client } from '../../../shared/types/inventory';
import type { OperationTarget } from '../../../shared/types/movements';
import { Card } from '../../components/common/Card/Card';
import { useStockOutFlow } from '../../hooks/useStockOutFlow';
import { QuickWholeOutForm } from './QuickWholeOutForm/QuickWholeOutForm';
import { StockOutHeroHeader } from './StockOutHeroHeader/StockOutHeroHeader';
import { StockOutHistoryTable } from './StockOutHistoryTable/StockOutHistoryTable';
import styles from './StockOutPage.module.css';

interface StockOutPageProps {
  boards: BoardWithStock[]; clients: Client[]; readOnly: boolean; reloadKey: number;
  onChanged: () => void; onOpenExplorer: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void; onInspectOp?: (op: OperationTarget) => void;
}

export function StockOutPage(p: StockOutPageProps) {
  const f = useStockOutFlow(p.reloadKey, () => { p.onToast('تم تسجيل المنصرف بنجاح', 'ok'); p.onChanged(); });
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await f.submitWhole(p.boards); }
    catch (err) { p.onToast(err instanceof Error ? err.message : 'فشل تسجيل المنصرف', 'err'); }
  };
  return (
    <div className={styles.page}>
      <StockOutHeroHeader records={f.records} onOpenExplorer={p.onOpenExplorer} />
      <div data-tour="stockout-form"><Card><QuickWholeOutForm boards={p.boards} clients={p.clients} {...f} readOnly={p.readOnly} onChanged={p.onChanged} onToast={p.onToast} onSubmit={handleSubmit} /></Card></div>
      <StockOutHistoryTable records={f.records} onInspectOp={p.onInspectOp} />
    </div>
  );
}
