import { useCallback, useEffect, useRef, useState } from 'react';
import type Konva from 'konva';

export type SnapStep = 1 | 5 | 10;

export function useCadViewport(defaultHeight = 356) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<Konva.Stage | null>(null);
  const [size, setSize] = useState({ width: 660, height: defaultHeight });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [snapStep, setSnapStep] = useState<SnapStep>(5);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => {
      const w = Math.max(320, Math.floor(el.clientWidth));
      setSize({ width: w, height: defaultHeight });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [defaultHeight]);

  const zoomTo = useCallback((nextZoom: number) => {
    const clamped = Math.max(0.75, Math.min(2.4, Number(nextZoom.toFixed(2))));
    setZoom(clamped);
    if (clamped === 1) setPan({ x: 0, y: 0 });
  }, []);

  const zoomIn = useCallback(() => zoomTo(zoom + 0.2), [zoom, zoomTo]);
  const zoomOut = useCallback(() => zoomTo(zoom - 0.2), [zoom, zoomTo]);
  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  const onWheel = useCallback((e: Konva.KonvaEventObject<WheelEvent>) => {
    if (!e.evt.ctrlKey && !e.evt.metaKey) return;
    e.evt.preventDefault();
    const stage = stageRef.current;
    if (!stage) return;
    const ptr = stage.getPointerPosition();
    if (!ptr) return;
    const oldScale = zoom;
    const nextScale = Math.max(0.75, Math.min(2.4, e.evt.deltaY < 0 ? oldScale * 1.12 : oldScale / 1.12));
    const mousePointTo = { x: (ptr.x - pan.x) / oldScale, y: (ptr.y - pan.y) / oldScale };
    setZoom(Number(nextScale.toFixed(2)));
    setPan({ x: ptr.x - mousePointTo.x * nextScale, y: ptr.y - mousePointTo.y * nextScale });
  }, [zoom, pan]);

  const exportBlueprintPng = useCallback((filename: string) => {
    const stage = stageRef.current;
    if (!stage) return false;
    const uri = stage.toDataURL({ pixelRatio: 2, mimeType: 'image/png' });
    const a = document.createElement('a');
    a.href = uri;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  }, []);

  return {
    containerRef, stageRef, size, zoom, pan, setPan,
    snapStep, setSnapStep, zoomIn, zoomOut, resetView, onWheel, exportBlueprintPng,
  };
}
