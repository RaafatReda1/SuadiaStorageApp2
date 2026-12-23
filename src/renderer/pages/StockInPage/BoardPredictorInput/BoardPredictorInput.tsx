import { useMemo, useState } from 'react';
import { Plus, Search, Sparkles } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import { Badge } from '../../../components/common/Badge/Badge';
import { Button } from '../../../components/common/Button/Button';
import { SlabSvgSurface } from '../../../components/common/SlabSvgSurface/SlabSvgSurface';
import { rankBoardMatches } from '../../../utils/rankBoardMatches';
import styles from './BoardPredictorInput.module.css';

interface BoardPredictorInputProps {
  boards: BoardWithStock[]; selectedId: string;
  onSelect: (board: BoardWithStock) => void; onClear: () => void; onCreateNew: (typed: string) => void;
}
export function BoardPredictorInput({ boards, selectedId, onSelect, onClear, onCreateNew }: BoardPredictorInputProps) {
  const [query, setQuery] = useState('');
  const [focused, setFocused] = useState(false);
  const selected = boards.find((b) => String(b.id) === selectedId);
  const matches = useMemo(() => rankBoardMatches(boards, query), [boards, query]);
  if (selected) {
    return (
      <div className={styles.selected}>
        <div className={styles.thumb}><SlabSvgSurface color={selected.color} height={44} /></div>
        <div className={styles.sInfo}><strong>{selected.name}</strong><span className={styles.meta}>{selected.skuCode} • {selected.lengthCm}×{selected.widthCm} سم • متوفر {selected.wholeQty}</span></div>
        <Button variant="secondary" size="sm" onClick={() => { onClear(); setQuery(''); setFocused(true); }}>تغيير الصنف</Button>
      </div>
    );
  }
  return (
    <div className={styles.wrap}>
      <span className={styles.label}><Sparkles size={14} className={styles.sp} /> اكتب اسم اللوح أو اللون أو الكود للتنبؤ الذكي *</span>
      <div className={styles.inputBox}>
        <Search size={17} className={styles.ic} />
        <input className={styles.input} value={query} onFocus={() => setFocused(true)} onChange={(e) => { setQuery(e.target.value); setFocused(true); }} placeholder="مثال: احمر، كالاكاتا، بلوط، MR-201..." />
        <Button variant="secondary" size="sm" onClick={() => onCreateNew(query.trim())}><Plus size={14} /> صنف جديد</Button>
      </div>
      {(focused || query.trim()) && (
        <div className={styles.panel}>
          <div className={styles.grid}>{matches.map(({ board, reasonAr }) => (
            <button key={board.id} type="button" className={styles.card} onClick={() => { onSelect(board); setFocused(false); setQuery(''); }}>
              <div className={styles.cThumb}><SlabSvgSurface color={board.color} height={38} /></div>
              <div className={styles.cInfo}><strong>{board.name}</strong><span className={styles.meta}>{board.skuCode} • متوفر {board.wholeQty}</span></div>
              <Badge tone={board.status === 'متوفر' ? 'lime' : 'warn'}>{reasonAr}</Badge>
            </button>
          ))}</div>
          <button type="button" className={styles.createBtn} onClick={() => onCreateNew(query.trim())}><Plus size={15} /> {query.trim() ? `إضافة "${query.trim()}" كصنف جديد في النظام` : 'إنشاء صنف ولون جديد في النظام'}</button>
        </div>
      )}
    </div>
  );
}