import { useId } from 'react';
import type { ColorSurface } from '../../../../shared/types/inventory';
import { SlabDefs } from './SlabDefs';
import styles from './SlabSvgSurface.module.css';

interface SlabSvgSurfaceProps {
  color: ColorSurface | null;
  height?: number;
  className?: string;
}

export function SlabSvgSurface({ color, height = 84, className = '' }: SlabSvgSurfaceProps) {
  const uid = useId().replace(/:/g, '');
  const patId = `slab-pat-${uid}`;
  const glossId = `slab-gloss-${uid}`;
  return (
    <svg
      className={`${styles.svg} ${className}`}
      style={{ height: `${height}px` }}
      viewBox="0 0 240 80"
      preserveAspectRatio="none"
    >
      <defs>
        <SlabDefs id={patId} color={color} />
        <linearGradient id={glossId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="45%" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
        </linearGradient>
      </defs>
      <rect width="240" height="80" fill={`url(#${patId})`} />
      <rect width="240" height="80" fill={`url(#${glossId})`} />
      <rect x="0.75" y="0.75" width="238.5" height="78.5" rx="4" fill="none" stroke="rgba(17,19,18,0.22)" strokeWidth="1.5" />
    </svg>
  );
}
