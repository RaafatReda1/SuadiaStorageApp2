import { useCallback, useRef, useState } from 'react';
import gsap from 'gsap';
import type { CutMode } from '../../shared/types/movements';

export type DragAxis = 'x' | 'y' | 'xy' | null;

interface UseSlabDragOptions {
  sourceL: number;
  sourceW: number;
  svgW: number;
  svgH: number;
  cutMode: CutMode;
  onChange: (lengthCm: number, widthCm?: number) => void;
}

export function useSlabDrag(opts: UseSlabDragOptions) {
  const { sourceL, sourceW, svgW, svgH, cutMode, onChange } = opts;
  const svgRef = useRef<SVGSVGElement | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const [dragging, setDragging] = useState<DragAxis>(null);

  const clientToCm = useCallback(
    (clientX: number, clientY: number, fineSnap: boolean) => {
      const svg = svgRef.current;
      if (!svg) return null;
      const ctm = svg.getScreenCTM();
      if (!ctm) return null;
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const local = pt.matrixTransform(ctm.inverse());
      const snap = fineSnap ? 1 : 5;
      const rawL = (local.x / Math.max(1, svgW)) * sourceL;
      const rawW = (local.y / Math.max(1, svgH)) * sourceW;
      const l = Math.min(sourceL, Math.max(10, Math.round(rawL / snap) * snap));
      const w = Math.min(sourceW, Math.max(10, Math.round(rawW / snap) * snap));
      return { l, w };
    },
    [sourceL, sourceW, svgW, svgH],
  );

  const startDrag = useCallback(
    (axis: Exclude<DragAxis, null>) => (e: React.PointerEvent) => {
      if (cutMode === 'whole') return;
      e.preventDefault();
      e.stopPropagation();
      tweenRef.current?.kill();
      (e.currentTarget as Element).setPointerCapture(e.pointerId);
      setDragging(axis);
    },
    [cutMode],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent) => {
      if (!dragging) return;
      const res = clientToCm(e.clientX, e.clientY, e.shiftKey);
      if (!res) return;
      if (dragging === 'x') onChange(res.l);
      else if (dragging === 'y') onChange(Math.max(10, Math.round(sourceL)), res.w);
      else onChange(res.l, res.w);
    },
    [dragging, clientToCm, onChange, sourceL],
  );

  const onPointerMoveExact = useCallback(
    (currentL: number, currentW: number) => (e: React.PointerEvent) => {
      if (!dragging) return;
      const res = clientToCm(e.clientX, e.clientY, e.shiftKey);
      if (!res) return;
      if (dragging === 'x') onChange(res.l, currentW);
      else if (dragging === 'y') onChange(currentL, res.w);
      else onChange(res.l, res.w);
    },
    [dragging, clientToCm, onChange],
  );

  const endDrag = useCallback(() => setDragging(null), []);

  const animateToPreset = useCallback(
    (fromL: number, fromW: number, targetL: number, targetW?: number) => {
      tweenRef.current?.kill();
      const clampedL = Math.min(sourceL, Math.max(10, Math.round(targetL)));
      const clampedW =
        targetW !== undefined
          ? Math.min(sourceW, Math.max(10, Math.round(targetW)))
          : fromW;
      const state = { l: fromL, w: fromW };
      tweenRef.current = gsap.to(state, {
        l: clampedL,
        w: clampedW,
        duration: 0.36,
        ease: 'power3.out',
        onUpdate: () => {
          onChange(Math.round(state.l), targetW !== undefined ? Math.round(state.w) : undefined);
        },
      });
    },
    [sourceL, sourceW, onChange],
  );

  return {
    svgRef,
    dragging,
    startDrag,
    onPointerMove,
    onPointerMoveExact,
    endDrag,
    animateToPreset,
  };
}
