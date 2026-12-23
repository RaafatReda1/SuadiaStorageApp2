import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { StaffRole } from '../../../shared/types/auth';
import type { AppPageId } from '../../utils/rolePermissions';
import { TourLauncherModal } from './TourLauncherModal';
import { TourSpotlightCard } from './TourSpotlightCard';
import { getStepsForChapter, getTourChaptersForRole, getTourStepsForRole, type TourChapterId, type TourStep } from './tourSteps';
import { computePopoverStyle, useSpotlightRect } from './useSpotlightRect';
import styles from './OnboardingGuideModal.module.css';

interface OnboardingGuideModalProps {
  open: boolean; role: StaffRole; activePage: AppPageId; onClose: () => void; onJump: (p: AppPageId) => void;
}

export function OnboardingGuideModal({ open, role, activePage, onClose, onJump }: OnboardingGuideModalProps) {
  const [mode, setMode] = useState<'launcher' | 'tour'>('launcher');
  const [steps, setSteps] = useState<TourStep[]>([]);
  const [idx, setIdx] = useState(0);
  const chapters = useMemo(() => getTourChaptersForRole(role), [role]);
  const step = mode === 'tour' ? steps[idx] ?? null : null;
  const rect = useSpotlightRect(step?.selector ?? null, open && mode === 'tour', step?.id ?? '');

  useEffect(() => { if (!open) { setMode('launcher'); setIdx(0); } }, [open]);
  useEffect(() => { if (open && mode === 'tour' && step?.page && step.page !== activePage) onJump(step.page); }, [open, mode, step, activePage, onJump]);

  useEffect(() => {
    if (!open || mode !== 'tour') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') setIdx((i) => Math.min(steps.length - 1, i + 1));
      else if (e.key === 'ArrowRight') setIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, mode, steps.length, onClose]);

  const startFull = () => { const all = getTourStepsForRole(role); if (!all.length) return; setSteps(all); setIdx(0); setMode('tour'); };
  const startChapter = (chId: TourChapterId) => {
    const chSteps = getStepsForChapter(role, chId);
    if (!chSteps.length) return;
    setSteps(chSteps); setIdx(0); setMode('tour');
  };
  if (!open) return null;
  if (mode === 'launcher' || !step) return <TourLauncherModal open={open} activePage={activePage} chapters={chapters} onClose={onClose} onStartFull={startFull} onStartChapter={startChapter} />;

  return createPortal(
    <>
      <div className={styles.blocker} onClick={(e) => e.stopPropagation()} aria-hidden="true" />
      {rect ? <div className={styles.spotlight} style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }} /> : <div className={styles.dimFallback} />}
      <TourSpotlightCard step={step} index={idx} total={steps.length} style={computePopoverStyle(rect)} chapters={chapters} onSelectChapter={startChapter} onPrev={() => setIdx((i) => Math.max(0, i - 1))} onNext={() => (idx < steps.length - 1 ? setIdx((i) => i + 1) : onClose())} onMenu={() => setMode('launcher')} onClose={onClose} />
    </>,
    document.body,
  );
}
