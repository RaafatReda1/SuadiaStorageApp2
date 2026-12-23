import { Compass, Layers, Play, Sparkles } from 'lucide-react';
import type { AppPageId } from '../../utils/rolePermissions';
import { Button } from '../common/Button/Button';
import { Modal } from '../common/Modal/Modal';
import type { TourChapter, TourChapterId } from './tourSteps';
import styles from './TourLauncherModal.module.css';

interface TourLauncherModalProps {
  open: boolean; activePage: AppPageId; chapters: TourChapter[];
  onClose: () => void; onStartFull: () => void; onStartChapter: (id: TourChapterId) => void;
}

export function TourLauncherModal({ open, activePage, chapters, onClose, onStartFull, onStartChapter }: TourLauncherModalProps) {
  const curChap = chapters.find((c) => c.page === activePage);
  const tabChapters = chapters.filter((c) => c.id !== 'intro');
  return (
    <Modal open={open} title="دليل سدن التفاعلي" wide onClose={onClose}>
      <div className={styles.wrap}>
        <div className={styles.hero}>
          <div className={styles.heroIc}><Sparkles size={24} /></div>
          <div className={styles.heroText}>
            <h3>جولة مباشرة مع تظليل وتمييز كل جزء على الشاشة</h3>
            <p>نبدأ بتعريفك على النظام وكل التبويبات، ثم ننتقل داخل كل تبويب لشرح طريقة استخدامه خطوة بخطوة.</p>
          </div>
        </div>
        <div className={styles.ctas}>
          <Button size="md" onClick={onStartFull}><Play size={16} /><span>ابدأ الجولة الشاملة (التطبيق + التبويبات)</span></Button>
          {curChap && <Button variant="secondary" size="md" onClick={() => onStartChapter(curChap.id)}><Compass size={16} /><span>اشرح تبويب «{curChap.label}» فقط</span></Button>}
        </div>
        <div className={styles.secHead}><Layers size={14} /><span>أو اختر دليلاً تفاعلياً لتبويب محدد:</span></div>
        <div className={styles.grid}>
          {tabChapters.map((ch) => (
            <button key={ch.id} type="button" className={`${styles.tile} ${ch.page === activePage ? styles.cur : ''}`} onClick={() => onStartChapter(ch.id)}>
              <strong>{ch.label}</strong>
              <small>{ch.shortDesc}</small>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );
}
