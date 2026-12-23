import { useState } from 'react';
import type { SmartFieldKey, SmartSheetEntity, SmartSheetImportConfig, SmartSheetPreview } from '../../../../shared/types/backup';
import { ENTITY_OPTIONS, FIELD_OPTIONS } from '../../../utils/smartImportLabels';
import styles from './SmartSheetMapper.module.css';

interface SmartSheetMapperProps {
  previews: SmartSheetPreview[];
  configs: SmartSheetImportConfig[];
  onChange: (next: SmartSheetImportConfig[]) => void;
}

export function SmartSheetMapper({ previews, configs, onChange }: SmartSheetMapperProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const curPrev = previews[activeIdx];
  const curCfg = configs[activeIdx];
  if (!curPrev || !curCfg) return null;

  const setEntity = (entity: SmartSheetEntity) => onChange(configs.map((c, i) => (i === activeIdx ? { ...c, entity } : c)));
  const setCol = (colIdx: number, field: SmartFieldKey | '') => onChange(configs.map((c, i) => (i === activeIdx ? { ...c, columnMap: { ...c.columnMap, [colIdx]: field } } : c)));

  return (
    <div className={styles.wrap}>
      <div className={styles.tabs}>
        {previews.map((sh, i) => (
          <button key={sh.name} type="button" className={`${styles.tab} ${i === activeIdx ? styles.tAct : ''} ${configs[i]?.entity === 'ignore' ? styles.tOff : ''}`} onClick={() => setActiveIdx(i)}>
            <span>{sh.name}</span><small className="num">{sh.rowCount}</small>
          </button>
        ))}
      </div>
      <div className={styles.ctrlRow}>
        <label className={styles.entLbl}>نوع بيانات الورقة «{curPrev.name}»:</label>
        <select className={styles.sel} value={curCfg.entity} onChange={(e) => setEntity(e.target.value as SmartSheetEntity)}>
          {ENTITY_OPTIONS.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}
        </select>
        <span className={styles.meta}>تم اكتشاف صف العناوين: صف <span className="num">{curPrev.headerRowIndex + 1}</span> • <span className="num">{curPrev.rowCount}</span> صف بيانات</span>
      </div>
      {curCfg.entity !== 'ignore' && (
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead><tr>
              {curPrev.headers.map((h, ci) => (
                <th key={ci}><div className={styles.thBox}><span className={styles.orig}>{h || `عمود ${ci + 1}`}</span><select className={styles.mapSel} value={curCfg.columnMap[ci] ?? ''} onChange={(e) => setCol(ci, e.target.value as SmartFieldKey | '')}>{FIELD_OPTIONS.map((fo) => <option key={fo.id || 'none'} value={fo.id}>{fo.label}</option>)}</select></div></th>
              ))}
            </tr></thead>
            <tbody>{curPrev.sampleRows.map((row, ri) => <tr key={ri}>{curPrev.headers.map((_, ci) => <td key={ci}>{row[ci] || '—'}</td>)}</tr>)}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}
