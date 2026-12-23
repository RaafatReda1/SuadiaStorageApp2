import { Bug, Cpu, Database, ScrollText } from 'lucide-react';
import styles from './DevTabBar.module.css';

export type DevTabId = 'errors' | 'audit' | 'database' | 'runtime';

interface DevTabBarProps {
  active: DevTabId;
  onChange: (tab: DevTabId) => void;
  openErrorCount: number;
  auditCount: number;
}

export function DevTabBar({ active, onChange, openErrorCount, auditCount }: DevTabBarProps) {
  const tabs: Array<{ id: DevTabId; label: string; Icon: typeof Bug; badge?: number; danger?: boolean }> = [
    { id: 'errors', label: 'الأخطاء والانهيارات', Icon: Bug, badge: openErrorCount, danger: openErrorCount > 0 },
    { id: 'audit', label: 'سجل الأحداث', Icon: ScrollText, badge: auditCount },
    { id: 'database', label: 'قاعدة البيانات', Icon: Database },
    { id: 'runtime', label: 'معلومات البيئة', Icon: Cpu },
  ];
  return (
    <div className={styles.bar} role="tablist" aria-label="أقسام أدوات المطور">
      {tabs.map(({ id, label, Icon, badge, danger }) => (
        <button
          key={id} type="button" role="tab" aria-selected={active === id}
          className={`${styles.tab} ${active === id ? styles.active : ''}`}
          onClick={() => onChange(id)}
        >
          <Icon size={16} />
          <span>{label}</span>
          {badge !== undefined && badge > 0 && (
            <span className={`${styles.badge} ${danger ? styles.danger : ''} num`}>{badge}</span>
          )}
        </button>
      ))}
    </div>
  );
}
