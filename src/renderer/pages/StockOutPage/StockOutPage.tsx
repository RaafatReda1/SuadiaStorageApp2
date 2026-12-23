import { Scissors } from 'lucide-react';
import type { BoardWithStock, Client } from '../../../shared/types/inventory';
import { Button } from '../../components/common/Button/Button';
import { Card } from '../../components/common/Card/Card';
import { useStockOutFlow } from '../../hooks/useStockOutFlow';
import { QuickWholeOutForm } from './QuickWholeOutForm/QuickWholeOutForm';
import { StockOutHistoryTable } from './StockOutHistoryTable/StockOutHistoryTable';
import styles from './StockOutPage.module.css';

interface StockOutPageProps {
  boards: BoardWithStock[]; clients: Client[]; readOnly: boolean; reloadKey: number;
  onChanged: () => void; onOpenExplorer: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void;
}

export function StockOutPage(p: StockOutPageProps) {
  const f = useStockOutFlow(p.reloadKey, () => { p.onToast('تم تسجيل المنصرف بنجاح', 'ok'); p.onChanged(); });
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try { await f.submitWhole(); }
    catch (err) { p.onToast(err instanceof Error ? err.message : 'فشل تسجيل المنصرف', 'err'); }
  };
  return (
    <div className={styles.page}>
      <Card className={styles.banner}>
        <div>
          <h3 className={styles.h}>تريد قص جزء من لوح (1D أو 2D)؟</h3>
          <p className={styles.p}>استخدم المخطط التفاعلي لاختيار اللوح أو الباقي ومعاينة القص لحظياً قبل التأكيد.</p>
        </div>
        <Button onClick={p.onOpenExplorer}><Scissors size={16} /> فتح استوديو القص المرئي</Button>
      </Card>
      <Card><QuickWholeOutForm boards={p.boards} clients={p.clients} {...f} readOnly={p.readOnly} onChanged={p.onChanged} onToast={p.onToast} onSubmit={handleSubmit} /></Card>
      <StockOutHistoryTable records={f.records} />
    </div>
  );
}
