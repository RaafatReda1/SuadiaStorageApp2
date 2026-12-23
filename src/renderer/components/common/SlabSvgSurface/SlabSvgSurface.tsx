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
      viewBox="0 0 360 110"
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <SlabDefs id={patId} color={color} />
        <linearGradient id={glossId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.2" />
          <stop offset="48%" stopColor="#ffffff" stopOpacity="0.02" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.14" />
        </linearGradient>
      </defs>
      <rect width="360" height="110" fill={`url(#${patId})`} />
      <rect width="360" height="110" fill={`url(#${glossId})`} />
    </svg>
  );
}
