import { useState } from 'react';
import type { BoardWithStock, Category, Supplier } from '../../../shared/types/inventory';
import type { OperationTarget } from '../../../shared/types/movements';
import { Button } from '../../components/common/Button/Button';
import { Card } from '../../components/common/Card/Card';
import { QuickCategoryModal } from '../../components/modals/QuickCategoryModal';
import { QuickSupplierModal } from '../../components/modals/QuickSupplierModal';
import { useStockInForm } from '../../hooks/useStockInForm';
import { suggestNextBatch, suggestNextInvoice, suggestNextSku } from '../../utils/suggestNextCodes';
import { BoardModeToggle } from './BoardModeToggle/BoardModeToggle';
import { BoardPredictorInput } from './BoardPredictorInput/BoardPredictorInput';
import { NewBoardFields } from './NewBoardFields/NewBoardFields';
import { PricingFields } from './PricingFields/PricingFields';
import { ShipmentMeta } from './ShipmentMeta/ShipmentMeta';
import { StockInHistoryTable } from './StockInHistoryTable/StockInHistoryTable';
import { StockInSuccessBanner } from './StockInSuccessBanner/StockInSuccessBanner';
import { VariantStockInList } from './VariantStockInList/VariantStockInList';
import styles from './StockInPage.module.css';

interface StockInPageProps {
  boards: BoardWithStock[]; categories: Category[]; suppliers: Supplier[]; readOnly: boolean; reloadKey: number;
  onChanged: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void;
  onInspectOp?: (op: OperationTarget) => void; onGoToOut?: () => void; onGoToExplorer?: (sku: string) => void;
}

export function StockInPage(p: StockInPageProps) {
  const f = useStockInForm(p.reloadKey, () => { p.onToast('تم تسجيل حركة الوارد وتحديث الرصيد بالمتر', 'ok'); p.onChanged(); });
  const [supModal, setSupModal] = useState<string | null>(null);
  const [catModal, setCatModal] = useState<string | null>(null);
  const selBoard = p.boards.find((b) => String(b.id) === f.boardId) ?? null;
  const activeLengthCm = selBoard ? selBoard.lengthCm : Number(f.lengthCm) || 300;
  const submit = async (e: React.FormEvent) => { e.preventDefault(); try { await f.submit(p.boards); } catch (err) { p.onToast(err instanceof Error ? err.message : 'فشل تسجيل الوارد', 'err'); } };
  return (
    <div className={styles.page}>
      <StockInSuccessBanner receipt={f.lastReceipt} onDismiss={f.clearReceipt} onGoToOut={p.onGoToOut} onGoToCatalog={f.lastReceipt ? () => p.onGoToExplorer?.(f.lastReceipt!.skuCode) : undefined} />
      <div data-tour="stockin-form"><Card><form className={styles.form} onSubmit={submit}>
        <BoardModeToggle mode={f.mode} onChange={(m) => f.switchMode(m, p.boards)} />
        {f.mode === 'existing' ? (
          <BoardPredictorInput boards={p.boards} selectedId={f.boardId} onSelect={f.selectExistingBoard} onClear={() => f.setBoardId('')} onCreateNew={(t) => f.startNewBoard(t, p.boards)} />
        ) : <NewBoardFields categories={p.categories} {...f} onSuggestSku={() => f.setSkuCode(suggestNextSku(p.boards, f.materialType))} onNewCategory={(t) => setCatModal(t)} />}
        <VariantStockInList boardLengthCm={activeLengthCm} existingVariants={selBoard?.variants ?? []} rows={f.variantRows} inputUnit={f.inputUnit} patternType={f.patternType} onUnitChange={f.setInputUnit} onPatternChange={f.setPatternType} onAdd={f.addVariantRow} onUpdate={f.updateVariantRow} onRemove={f.removeVariantRow} />
        <PricingFields boardLengthCm={activeLengthCm} {...f} />
        <ShipmentMeta suppliers={p.suppliers} {...f} onNewSupplier={(t) => setSupModal(t)} onSuggestInvoice={() => f.setInvoiceNumber(suggestNextInvoice(f.records))} onSuggestBatch={() => f.setBatchNumber(suggestNextBatch(f.records))} />
        <Button type="submit" size="lg" disabled={p.readOnly || f.submitting}>{f.submitting ? 'جاري الحفظ...' : 'تسجيل الوارد وإضافة للمخزون'}</Button>
      </form></Card></div>
      <div data-tour="stockin-history"><StockInHistoryTable records={f.records} boards={p.boards} onInspectOp={p.onInspectOp} /></div>
      <QuickSupplierModal open={supModal !== null} initialName={supModal ?? ''} onClose={() => setSupModal(null)} onCreated={(s) => { f.setSupplierId(String(s.id)); p.onChanged(); p.onToast(`تمت إضافة المورد: ${s.name}`, 'ok'); }} onError={(m) => p.onToast(m, 'err')} />
      <QuickCategoryModal open={catModal !== null} initialName={catModal ?? ''} onClose={() => setCatModal(null)} onCreated={(c) => { f.setCategoryId(String(c.id)); p.onChanged(); p.onToast(`تمت إضافة الفئة: ${c.name}`, 'ok'); }} onError={(m) => p.onToast(m, 'err')} />
    </div>
  );
}
