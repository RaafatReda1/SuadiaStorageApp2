import { useState } from 'react';
import type { BoardPiece, BoardWithStock, Client } from '../../../../shared/types/inventory';
import { Modal } from '../../../components/common/Modal/Modal';
import { QuickClientModal } from '../../../components/modals/QuickClientModal';
import { useCutStudio } from '../../../hooks/useCutStudio';
import { useSlabDrag } from '../../../hooks/useSlabDrag';
import { CutActionDock } from './CutActionDock/CutActionDock';
import { CutModeBar } from './CutModeBar/CutModeBar';
import { CutPresetChips } from './CutPresetChips/CutPresetChips';
import { CutSplitCards } from './CutSplitCards/CutSplitCards';
import { SlabStage } from './SlabStage/SlabStage';
import styles from './CutStudioModal.module.css';
interface CutStudioModalProps {
  board: BoardWithStock | null; piece: BoardPiece | null; clients: Client[]; readOnly: boolean;
  onClose: () => void; onSaved: (msg: string) => void; onError: (msg: string) => void; onClientAdded: () => void;
}
function CutStudioBody(p: Omit<CutStudioModalProps, 'board'> & { board: BoardWithStock }) {
  const s = useCutStudio(p.board, p.piece);
  const [busy, setBusy] = useState(false);
  const [cliModal, setCliModal] = useState<string | null>(null);
  const svgH = Math.max(140, Math.min(270, (s.sourceW / Math.max(1, s.sourceL)) * 540 * 1.15));
  const drag = useSlabDrag({ sourceL: s.sourceL, sourceW: s.sourceW, svgW: 540, svgH, cutMode: s.cutMode, onChange: s.setCutDimensions });
  const confirm = async () => {
    setBusy(true);
    try {
      await window.sdnApi.movements.recordStockOut({
        movementDate: new Date().toISOString().slice(0, 10), invoiceOrWoNumber: s.invoiceNo, boardId: p.board.id, clientId: s.clientId ? Number(s.clientId) : null, outType: s.outType, cutMode: s.cutMode, wholeQtyToSell: s.wholeNum, sourcePieceId: p.piece?.id ?? null,
        cutLengthCm: s.cutMode === 'whole' ? undefined : s.cutLengthNum, cutWidthCm: s.cutMode === 'whole' ? undefined : s.cutWidthNum, cutDirection: s.cutDirection, markRemainderScrap: s.markScrap, manualPiecePrice: s.manualNum, notes: s.notes,
      });
      p.onSaved(s.cutMode === 'whole' ? 'تم صرف اللوح الكامل بنجاح' : 'تم تسجيل عملية القص وتحديث المخزون'); p.onClose();
    } catch (err) { p.onError(err instanceof Error ? err.message : 'فشل العملية'); } finally { setBusy(false); }
  };
  return (
    <div className={styles.grid}>
      <div className={styles.left}>
        <CutModeBar mode={s.cutMode} direction={s.cutDirection} allowWhole={!p.piece} onMode={s.setCutMode} onDirection={s.setCutDirection} />
        <SlabStage sourceL={s.sourceL} sourceW={s.sourceW} cutL={s.cutLengthNum} cutW={s.cutWidthNum} cutMode={s.cutMode} color={p.board.color} remainders={s.remainders} dragging={drag.dragging} svgRef={drag.svgRef} onStartDrag={drag.startDrag} onMove={drag.onPointerMoveExact(s.cutLengthNum, s.cutWidthNum)} onEnd={drag.endDrag} />
        <CutPresetChips sourceL={s.sourceL} sourceW={s.sourceW} cutL={s.cutLengthNum} cutW={s.cutWidthNum} cutMode={s.cutMode} onPreset={(l, w) => drag.animateToPreset(s.cutLengthNum, s.cutWidthNum, l, w)} onStepL={(d) => drag.animateToPreset(s.cutLengthNum, s.cutWidthNum, s.cutLengthNum + d)} />
      </div>
      <div className={styles.right}>
        <CutSplitCards cutMode={s.cutMode} cutL={s.cutLengthNum} cutW={s.cutWidthNum} wholeQty={s.wholeNum} remainders={s.remainders} markScrap={s.markScrap} onToggleScrap={() => s.setMarkScrap((m) => !m)} />
        <CutActionDock cutMode={s.cutMode} pricing={s.pricing} manualPrice={s.manualPrice} onManualPrice={s.setManualPrice} clients={p.clients} clientId={s.clientId} onClient={s.setClientId} onNewClient={(t) => setCliModal(t)} outType={s.outType} onOutType={s.setOutType} wholeQty={s.wholeQty} onWholeQty={s.setWholeQty} invoiceNo={s.invoiceNo} onInvoice={s.setInvoiceNo} notes={s.notes} onNotes={s.setNotes} isRemnant={Boolean(p.piece)} busy={busy} disabled={s.pricing.requiresManual && s.manualNum === undefined} readOnly={p.readOnly} onSubmit={confirm} />
      </div>
      <QuickClientModal open={cliModal !== null} initialName={cliModal ?? ''} onClose={() => setCliModal(null)} onCreated={(c) => { s.setClientId(String(c.id)); p.onClientAdded(); }} onError={p.onError} />
    </div>
  );
}
export function CutStudioModal(props: CutStudioModalProps) {
  return <Modal open={Boolean(props.board)} title={props.board ? `${props.board.name} — ${props.piece ? `باقي ${props.piece.pieceCode}` : 'لوح كامل'}` : ''} wide onClose={props.onClose}>{props.board && <CutStudioBody {...props} board={props.board} />}</Modal>;
}