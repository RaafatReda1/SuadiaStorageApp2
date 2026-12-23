import { Layers, Palette, Users } from 'lucide-react';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import styles from './CatalogHeroHeader.module.css';

export type CatalogTabId = 'boards' | 'colors' | 'parties';

interface CatalogHeroHeaderProps {
  tab: CatalogTabId;
  onTabChange: (t: CatalogTabId) => void;
  boardCount: number;
  colorCount: number;
  partyCount: number;
}

export function CatalogHeroHeader({ tab, onTabChange, boardCount, colorCount, partyCount }: CatalogHeroHeaderProps) {
  const tabs: Array<{ id: CatalogTabId; title: string; desc: string; count: number; Icon: typeof Layers }> = [
    { id: 'boards', title: 'الأصناف والألواح', desc: 'قائمة الألواح والمقاسات والأسعار والأرصدة', count: boardCount, Icon: Layers },
    { id: 'colors', title: 'مكتبة الألوان والأنماط', desc: 'تصميم الألوان والعروق وإضافة أنماط جديدة', count: colorCount, Icon: Palette },
    { id: 'parties', title: 'الموردون والعملاء والفئات', desc: 'الشركاء وتصنيفات الخامات المستخدمة في الفواتير', count: partyCount, Icon: Users },
  ];
  return (
    <section className={styles.wrap}>
      <div className={styles.head}>
        <div className={styles.titleRow}>
          <h2 className={styles.title}>الدليل الرئيسي: الأصناف والألوان والشركاء</h2>
          <InfoTooltip title="فائدة الدليل الرئيسي" body="هنا تدير كل القوائم الأساسية التي تظهر في الوارد والمنصرف والتقارير: أنواع الألواح، وصفات الألوان والأنماط البصرية، وأسماء الموردين والعملاء والفئات." />
        </div>
        <p className={styles.sub}>كل ما تضيفه هنا يصبح متاحاً تلقائياً عند تسجيل الوارد والمنصرف والمخطط المرئي</p>
      </div>
      <div className={styles.tabs} role="tablist">
        {tabs.map(({ id, title, desc, count, Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={`${styles.tab} ${tab === id ? styles.active : ''}`} onClick={() => onTabChange(id)}>
            <span className={styles.ic}><Icon size={18} /></span>
            <div className={styles.texts}><div className={styles.tRow}><strong>{title}</strong><span className={`${styles.badge} num`}>{count}</span></div><span className={styles.desc}>{desc}</span></div>
          </button>
        ))}
      </div>
    </section>
  );
}
