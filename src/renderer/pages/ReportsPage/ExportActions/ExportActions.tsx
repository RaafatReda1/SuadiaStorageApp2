import { FileDown, FileSpreadsheet } from 'lucide-react';
import { Button } from '../../../components/common/Button/Button';
import styles from './ExportActions.module.css';

interface ExportActionsProps {
  busy: boolean;
  onExcel: () => void;
  onPdf: () => void;
}

export function ExportActions({ busy, onExcel, onPdf }: ExportActionsProps) {
  return (
    <div className={styles.row}>
      <Button onClick={onExcel} disabled={busy}>
        <FileSpreadsheet size={16} /> تصدير Excel (RTL)
      </Button>
      <Button variant="secondary" onClick={onPdf} disabled={busy}>
        <FileDown size={16} /> تصدير PDF عربي
      </Button>
    </div>
  );
}
