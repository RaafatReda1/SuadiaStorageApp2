import { useEffect, useState } from 'react';
import type { BoardWithStock, Client, Supplier } from '../../../../shared/types/inventory';
import type { OperationTarget } from '../../../../shared/types/movements';
import { Modal } from '../../common/Modal/Modal';
import { OperationEditForm } from './OperationEditForm';
import { OperationPreviewBody } from './OperationPreviewBody';

interface OperationDetailModalProps {
  target: OperationTarget | null; canEdit: boolean; boards: BoardWithStock[];
  suppliers: Supplier[]; clients: Client[]; onClose: () => void; onSaved: () => void; onError: (msg: string) => void;
}

export function OperationDetailModal({ target, canEdit, boards, suppliers, clients, onClose, onSaved, onError }: OperationDetailModalProps) {
  const [editing, setEditing] = useState(false);
  const [confirmDel, setConfirmDel] = useState(false);
  const [busyDel, setBusyDel] = useState(false);
  useEffect(() => { setEditing(false); setConfirmDel(false); }, [target]);

  const isIn = target?.kind === 'in'; const r = target?.record;
  const grp = target?.kind === 'in' && target.groupRecords && target.groupRecords.length > 1 ? target.groupRecords : null;
  const rOut = target?.kind === 'out' ? target.record : null;
  const title = r ? `${isIn ? (grp ? `فاتورة وارد (${grp.length} ألوان)` : 'تفاصيل حركة وارد') : rOut?.isPartial ? 'تفاصيل عملية قص' : 'تفاصيل حركة منصرف'} — ${(isIn ? target.record.invoiceNumber : rOut?.invoiceOrWoNumber) || r.movementCode}` : '';
  const handleDelete = async () => {
    if (!target) return;
    setBusyDel(true);
    try {
      if (target.kind === 'in') {
        if (grp) await window.sdnApi.movements.deleteStockInGroup(grp.map((x) => x.id));
        else await window.sdnApi.movements.deleteStockIn?.(target.record.id);
      } else await window.sdnApi.movements.deleteStockOut?.(target.record.id);
      onSaved(); onClose();
    } catch (e) { onError(e instanceof Error ? e.message : 'تعذر حذف العملية'); } finally { setBusyDel(false); }
  };
  return (
    <Modal open={Boolean(target)} title={title} wide onClose={onClose}>
      {target && !editing && <OperationPreviewBody target={target} canEdit={canEdit} confirmDel={confirmDel} busyDel={busyDel} onAskDel={setConfirmDel} onDelete={() => void handleDelete()} onEdit={() => setEditing(true)} onClose={onClose} />}
      {target && editing && <OperationEditForm target={target} boards={boards} suppliers={suppliers} clients={clients} onCancel={() => setEditing(false)} onSaved={() => { onSaved(); onClose(); }} onError={onError} />}
    </Modal>
  );
}
