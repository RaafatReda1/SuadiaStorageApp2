import { buildRulerTicks } from '../../../../utils/buildRulerTicks';
import styles from './SlabStage.module.css';

interface SlabRulersProps {
  sourceL: number;
  sourceW: number;
  svgW: number;
  svgH: number;
}

export function SlabRulers({ sourceL, sourceW, svgW, svgH }: SlabRulersProps) {
  const xTicks = buildRulerTicks(sourceL, sourceL > 260 ? 50 : 40);
  const yTicks = buildRulerTicks(sourceW, 40);
  return (
    <g className={styles.rulerGroup}>
      <line x1={0} y1={-10} x2={svgW} y2={-10} className={styles.rLine} />
      {xTicks.map((t) => {
        const x = (t.value / Math.max(1, sourceL)) * svgW;
        return (
          <g key={`x-${t.value}`}>
            <line x1={x} y1={-14} x2={x} y2={-6} className={styles.rLine} />
            <text x={x} y={-18} textAnchor="middle" className={styles.rText}>{t.label}</text>
          </g>
        );
      })}
      <line x1={-10} y1={0} x2={-10} y2={svgH} className={styles.rLine} />
      {yTicks.map((t) => {
        const y = (t.value / Math.max(1, sourceW)) * svgH;
        return (
          <g key={`y-${t.value}`}>
            <line x1={-14} y1={y} x2={-6} y2={y} className={styles.rLine} />
            <text x={-18} y={y} textAnchor="end" dominantBaseline="middle" className={styles.rText}>{t.label}</text>
          </g>
        );
      })}
    </g>
  );
}
