import { useState } from 'react';
import { Calculator } from 'lucide-react';
import type { BoardWithStock } from '../../../../shared/types/inventory';
import { calcFitCount } from '../../../utils/calcBoardRemaining';
import { toLatinDigits } from '../../../utils/toLatinDigits';
import styles from './PieceFitEstimator.module.css';

export function PieceFitEstimator({ board }: { board: BoardWithStock }) {
  const [mode, setMode] = useState<'1d' | '2d'>('1d');
  const [len, setLen] = useState('120');
  const [wid, setWid] = useState('60');
  const lNum = Number(toLatinDigits(len)) || 0;
  const wNum = Number(toLatinDigits(wid)) || 0;
  const fit = calcFitCount(board, lNum, wNum, mode);

  return (
    <div className={styles.box}>
      <div className={styles.head}>
        <span className={styles.title}><Calculator size={14} /><strong>كم قطعة يمكنك قصها من المتبقي؟</strong></span>
        <div className={styles.seg}>
          <button type="button" className={mode === '1d' ? styles.on : ''} onClick={() => setMode('1d')}>طولي 1D</button>
          <button type="button" className={mode === '2d' ? styles.on : ''} onClick={() => setMode('2d')}>مساحة 2D</button>
        </div>
      </div>
      <div className={styles.inputs}>
        <label><span>الطول المطلوب (سم)</span><input value={len} onChange={(e) => setLen(e.target.value)} placeholder="120" /></label>
        {mode === '2d' && <label><span>العرض المطلوب (سم)</span><input value={wid} onChange={(e) => setWid(e.target.value)} placeholder="60" /></label>}
        <div className={styles.result}>
          <span>الممكن قصه</span>
          <strong><span className="num">{fit.totalFits}</span> قطعة</strong>
          <small><span className="num">{fit.fromWhole}</span> من الكامل • <span className="num">{fit.fromRemnants}</span> من البواقي</small>
        </div>
      </div>
      {fit.totalFits > 0 && <div className={styles.after}>المساحة التقريبية المتبقية بعد قص هذه القطع: <strong><span className="num">{fit.remainingAfterSqm}</span> م²</strong></div>}
    </div>
  );
}
