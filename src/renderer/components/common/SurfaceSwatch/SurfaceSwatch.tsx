import type { ColorSurface } from '../../../../shared/types/inventory';
import { buildSurfacePattern } from '../../../utils/buildSurfacePattern';
import styles from './SurfaceSwatch.module.css';

interface SurfaceSwatchProps {
  color: ColorSurface | null;
  width?: number;
  height?: number;
  label?: string;
}

export function SurfaceSwatch({
  color,
  width,
  height = 28,
  label,
}: SurfaceSwatchProps) {
  const style = {
    ...buildSurfacePattern(color),
    width: width ? `${width}px` : '100%',
    height: `${height}px`,
  };
  return (
    <div className={styles.swatch} style={style} title={color?.primaryName}>
      {label && <span className={styles.label}>{label}</span>}
    </div>
  );
}
