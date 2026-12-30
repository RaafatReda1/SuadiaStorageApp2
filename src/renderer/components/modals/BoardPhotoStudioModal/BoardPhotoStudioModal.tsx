import { Check, FolderCheck } from 'lucide-react';
import { Button } from '../../common/Button/Button';
import { Modal } from '../../common/Modal/Modal';
import { PhotoEnhanceStage } from './PhotoEnhanceStage';
import { PhotoSourceStage } from './PhotoSourceStage';
import { type BoardPhotoStudioResult, useBoardPhotoStudio } from './useBoardPhotoStudio';
import styles from './BoardPhotoStudioModal.module.css';

export type { BoardPhotoStudioResult };

interface BoardPhotoStudioModalProps {
  open: boolean; initialName?: string; showNameInput?: boolean;
  onClose: () => void; onConfirm: (result: BoardPhotoStudioResult) => void | Promise<void>;
}

export function BoardPhotoStudioModal({
  open, initialName = '', showNameInput = true, onClose, onConfirm,
}: BoardPhotoStudioModalProps) {
  const s = useBoardPhotoStudio(open, initialName, onConfirm, onClose);
  return (
    <Modal open={open} title="استوديو رفع ومعالجة صورة اللوح" wide onClose={onClose}>
      <div className={styles.wrap}>
        <input ref={s.fileInputRef} type="file" accept="image/*" hidden onChange={(e) => { s.onFileSelected(e.target.files?.[0]); e.target.value = ''; }} />
        {!s.sourceImg ? (
          <PhotoSourceStage dragging={s.dragging} onDragState={s.setDragging} onDropFile={s.onFileSelected} onPickFile={() => s.fileInputRef.current?.click()} />
        ) : (
          <PhotoEnhanceStage processed={s.processed} rawPreviewUrl={s.rawPreviewUrl} rotatedPreviewUrl={s.rotatedPreviewUrl} showOriginal={s.showOriginal} setShowOriginal={s.setShowOriginal} options={s.options} onOption={s.updateOption} onRotate={s.rotate90} onResetCrop={s.resetCrop} onReset={s.resetAdjustments} onRetake={s.changePhoto} colorName={s.colorName} setColorName={s.setColorName} showNameInput={showNameInput} />
        )}
        {s.error && <div className={styles.err}>{s.error}</div>}
        <div className={styles.foot}>
          <span className={styles.storageHint}><FolderCheck size={13} /><span>تُحفظ الصور المعالجة في مجلد خارجي منفصل للحفاظ على خفة التطبيق</span></span>
          <div className={styles.btns}>
            <Button type="button" variant="ghost" onClick={onClose}>إلغاء</Button>
            {s.sourceImg && <Button type="button" disabled={!s.processed || s.saving} onClick={() => void s.confirm()}><Check size={15} /><span>{s.saving ? 'جاري الحفظ...' : 'اعتماد مظهر اللوح'}</span></Button>}
          </div>
        </div>
      </div>
    </Modal>
  );
}
