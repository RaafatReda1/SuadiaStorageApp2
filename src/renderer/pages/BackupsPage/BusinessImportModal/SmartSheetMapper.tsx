import { useEffect, useState } from 'react';
import { CheckSquare, Eye, Square } from 'lucide-react';
import type { SmartSheetEntity, SmartSheetImportConfig, SmartSheetPreview } from '../../../../shared/types/backup';
import { ENTITY_OPTIONS } from '../../../utils/smartImportLabels';
import { SmartPreviewTable } from './SmartPreviewTable';
import styles from './SmartSheetMapper.module.css';

interface SmartSheetMapperProps { previews: SmartSheetPreview[]; configs: SmartSheetImportConfig[]; onChange: (next: SmartSheetImportConfig[]) => void; }
const entLabel = (id: SmartSheetEntity) => ENTITY_OPTIONS.find((e) => e.id === id)?.label ?? id;

export function SmartSheetMapper({ previews, configs, onChange }: SmartSheetMapperProps) {
  const [previewIdx, setPreviewIdx] = useState<number | null>(null);
  useEffect(() => {
    const first = configs.findIndex((c) => c.entity !== 'ignore');
    setPreviewIdx(first >= 0 ? first : null);
  }, [previews]);

  const toggleSheet = (idx: number) => {
    const cur = configs[idx];
    const orig = previews[idx]?.detectedEntity ?? 'boards';
    const nextEnt: SmartSheetEntity = cur.entity === 'ignore' ? (orig === 'ignore' ? 'boards' : orig) : 'ignore';
    onChange(configs.map((c, i) => (i === idx ? { ...c, entity: nextEnt } : c)));
  };
  const setEntity = (idx: number, entity: SmartSheetEntity) => onChange(configs.map((c, i) => (i === idx ? { ...c, entity } : c)));
  const activeCount = configs.filter((c) => c.entity !== 'ignore').length;
  const pPrev = previewIdx !== null ? previews[previewIdx] : null, pCfg = previewIdx !== null ? configs[previewIdx] : null;

  return (
    <div className={styles.wrap}>
      <div className={styles.headRow}><span>تم فحص الملف — اختر الأوراق التي تريد استيرادها:</span><strong className={styles.cnt}><span className="num">{activeCount}</span> من <span className="num">{previews.length}</span> أوراق محددة</strong></div>
      <div className={styles.grid}>
        {previews.map((sh, i) => {
          const ent = configs[i]?.entity ?? 'ignore', on = ent !== 'ignore';
          return (
            <div key={sh.name} className={`${styles.card} ${on ? styles.cardOn : styles.cardOff}`}>
              <button type="button" className={styles.chk} onClick={() => toggleSheet(i)}>{on ? <CheckSquare size={17} /> : <Square size={17} />}</button>
              <div className={styles.cInfo} onClick={() => toggleSheet(i)}>
                <strong>{sh.name}</strong>
                <span>{on ? `${sh.rowCount} سجل • ${entLabel(ent)}` : 'ملخص / قوائم (سيتم تخطيها)'}</span>
              </div>
              {on && (
                <div className={styles.cActs}>
                  <select className={styles.sel} value={ent} onChange={(e) => setEntity(i, e.target.value as SmartSheetEntity)} title="تغيير نوع البيانات">{ENTITY_OPTIONS.filter((o) => o.id !== 'ignore').map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select>
                  <button type="button" className={`${styles.eyeBtn} ${previewIdx === i ? styles.eyeAct : ''}`} onClick={() => setPreviewIdx(previewIdx === i ? null : i)} title="معاينة البيانات"><Eye size={14} /></button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {pPrev && pCfg && pCfg.entity !== 'ignore' && <SmartPreviewTable preview={pPrev} columnMap={pCfg.columnMap} />}
    </div>
  );
}
