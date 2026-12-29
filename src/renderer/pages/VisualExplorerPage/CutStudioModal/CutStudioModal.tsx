import { useEffect, useState } from 'react';
import type { BoardPiece, BoardWithStock, Client } from '../../../../shared/types/inventory';
import { Modal } from '../../../components/common/Modal/Modal';
import { QuickClientModal } from '../../../components/modals/QuickClientModal';
import { useCutStudio } from '../../../hooks/useCutStudio';
import { resolvePieceShapeMeta } from '../../../utils/resolvePieceShapeMeta';
import { CadDimensionBar } from './CadDimensionBar/CadDimensionBar';
import { CutActionDock } from './CutActionDock/CutActionDock';
import { CutModeBar } from './CutModeBar/CutModeBar';
import { CutSplitCards } from './CutSplitCards/CutSplitCards';
import { KonvaSlabCanvas } from './KonvaSlabCanvas/KonvaSlabCanvas';
import { ShapeConstraintBanner } from './ShapeConstraintBanner/ShapeConstraintBanner';
import styles from './CutStudioModal.module.css';

interface CutStudioModalProps {
  board: BoardWithStock | null; piece: BoardPiece | null; clients: Client[]; readOnly: boolean;
  onClose: () => void; onSaved: (msg: string) => void; onError: (msg: string) => void; onClientAdded: () => void;
}

function CutStudioBody(p: Omit<CutStudioModalProps, 'board'> & { board: BoardWithStock }) {
  const [activePiece, setActivePiece] = useState<BoardPiece | null>(p.piece); useEffect(() => { setActivePiece(p.piece); }, [p.piece]);
  const s = useCutStudio(p.board, activePiece);
  const [busy, setBusy] = useState(false); const [cliModal, setCliModal] = useState<string | null>(null);
  const confirm = async () => {
    if (!s.clientId) { p.onError(s.outType === 'workshop' ? 'يرجى اختيار الورشة' : 'يرجى اختيار العميل / المشروع'); return; }
    if (!s.invoiceNo.trim()) { p.onError(s.outType === 'workshop' ? 'يرجى إدخال رقم أمر العمل' : 'يرجى إدخال رقم الفاتورة'); return; }
    if ((s.manualNum ?? s.pricing.autoPrice ?? 0) <= 0) { p.onError('يرجى إدخال سعر بيع صحيح أكبر من صفر'); return; }
    if (busy) return; setBusy(true);
    try { await window.sdnApi.movements.recordStockOut({ movementDate: new Date().toISOString().slice(0, 10), invoiceOrWoNumber: s.invoiceNo, boardId: p.board.id, clientId: s.clientId ? Number(s.clientId) : null, outType: s.outType, cutMode: s.cutMode, wholeQtyToSell: s.wholeNum, sourcePieceId: activePiece?.id ?? null, cutLengthCm: s.cutMode === 'whole' ? undefined : s.cutLengthNum, cutWidthCm: s.cutMode === 'whole' ? undefined : s.cutWidthNum, cutDirection: s.cutDirection, markRemainderScrap: s.markScrap, manualPiecePrice: s.manualNum, notes: s.notes }); p.onSaved(s.cutMode === 'whole' ? 'تم صرف اللوح الكامل بنجاح' : 'تم تسجيل عملية القص وتحديث المخزون'); p.onClose(); }
    catch (err) { p.onError(err instanceof Error ? err.message : 'فشل العملية'); } finally { setBusy(false); }
  };
  const resolved = resolvePieceShapeMeta(activePiece, p.board.partialPieces); const shapeMeta = resolved?.shapeMeta ?? null, siblings = resolved?.siblings ?? [];
  return (
    <div className={styles.grid}>
      <div className={styles.left}>
        <CutModeBar mode={s.cutMode} direction={s.cutDirection} allowWhole={!activePiece} onMode={s.setCutMode} onDirection={s.setCutDirection} />
        {activePiece && shapeMeta && <ShapeConstraintBanner shapeMeta={shapeMeta} activePiece={activePiece} siblings={siblings} onSelectPiece={setActivePiece} />}
        <KonvaSlabCanvas sourceL={s.sourceL} sourceW={s.sourceW} cutL={s.cutLengthNum} cutW={s.cutWidthNum} cutMode={s.cutMode} color={p.board.color} remainders={s.remainders} markScrap={s.markScrap} onChange={s.setCutDimensions} boardSku={p.board.skuCode} shapeMeta={shapeMeta} siblings={siblings} onSelectSibling={setActivePiece} onExported={() => p.onSaved('تم حفظ مخطط القص بصيغة PNG')} />
        <CadDimensionBar sourceL={s.sourceL} sourceW={s.sourceW} cutL={s.cutLengthNum} cutW={s.cutWidthNum} cutMode={s.cutMode} onChange={s.setCutDimensions} />
      </div>
      <div className={styles.right}>
        <CutSplitCards cutMode={s.cutMode} cutL={s.cutLengthNum} cutW={s.cutWidthNum} wholeQty={s.wholeNum} remainders={s.remainders} markScrap={s.markScrap} onToggleScrap={() => s.setMarkScrap((m) => !m)} />
        <CutActionDock cutMode={s.cutMode} pricing={s.pricing} manualPrice={s.manualPrice} onManualPrice={s.setManualPrice} clients={p.clients} clientId={s.clientId} onClient={s.setClientId} onNewClient={(t) => setCliModal(t)} outType={s.outType} onOutType={s.setOutType} wholeQty={s.wholeQty} onWholeQty={s.setWholeQty} invoiceNo={s.invoiceNo} onInvoice={s.setInvoiceNo} notes={s.notes} onNotes={s.setNotes} isRemnant={Boolean(activePiece)} busy={busy} disabled={s.pricing.requiresManual && s.manualNum === undefined} readOnly={p.readOnly} onSubmit={() => void confirm()} />
      </div>
      <QuickClientModal open={cliModal !== null} initialName={cliModal ?? ''} onClose={() => setCliModal(null)} onCreated={(c) => { s.setClientId(String(c.id)); p.onClientAdded(); }} onError={p.onError} />
    </div>
  );
}
export function CutStudioModal(props: CutStudioModalProps) {
  return <Modal open={Boolean(props.board)} title={props.board ? `${props.board.name} — ${props.piece ? `باقي ${props.piece.pieceCode}` : 'لوح كامل'}` : ''} xl onClose={props.onClose}>{props.board && <CutStudioBody {...props} board={props.board} />}</Modal>;
}
