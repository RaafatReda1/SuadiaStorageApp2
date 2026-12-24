import type { SmartFieldKey, SmartSheetPreview } from '../../../../shared/types/backup';
import { FIELD_OPTIONS } from '../../../utils/smartImportLabels';
import styles from './SmartSheetMapper.module.css';

interface SmartPreviewTableProps {
  preview: SmartSheetPreview;
  columnMap: Record<number, SmartFieldKey | ''>;
}

const fieldLabel = (id: SmartFieldKey | '') => FIELD_OPTIONS.find((f) => f.id === id)?.label ?? '';

export function SmartPreviewTable({ preview, columnMap }: SmartPreviewTableProps) {
  const cols = preview.headers
    .map((h, i) => ({ h: h.trim(), i, mapped: columnMap[i] ?? '' }))
    .filter((c) => c.mapped !== '');

  if (cols.length === 0) {
    return <div className={styles.emptyBox}>لم يتم العثور على أعمدة قابلة للاستيراد في هذه الورقة.</div>;
  }
  return (
    <div className={styles.scroll}>
      <table className={styles.table}>
        <thead>
          <tr>{cols.map((c) => <th key={c.i}>{fieldLabel(c.mapped)}</th>)}</tr>
        </thead>
        <tbody>{preview.sampleRows.slice(0, 3).map((row, ri) => <tr key={ri}>{cols.map((c) => <td key={c.i}>{row[c.i] || '—'}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
