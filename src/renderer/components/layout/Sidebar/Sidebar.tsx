import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { StaffRole } from '../../../../shared/types/auth';
import { canAccessPage, type AppPageId } from '../../../utils/rolePermissions';
import { motionTokens } from '../../../utils/motionTokens';
import { SdnLogo } from '../../common/SdnLogo/SdnLogo';
import { NAV_GROUPS } from './navConfig';
import styles from './Sidebar.module.css';

interface SidebarProps {
  role: StaffRole; active: AppPageId; collapsed: boolean;
  onSelect: (id: AppPageId) => void; onToggleCollapse: () => void;
}

export function Sidebar({ role, active, collapsed, onSelect, onToggleCollapse }: SidebarProps) {
  return (
    <motion.aside className={styles.sidebar} animate={{ width: collapsed ? 78 : 254 }} transition={motionTokens.spring.snappy}>
      <div className={`${styles.brand} ${collapsed ? styles.brandC : ''}`}>
        <SdnLogo onDark compact={collapsed} />
        <button className={styles.toggle} onClick={onToggleCollapse} title={collapsed ? 'توسيع القائمة' : 'طي القائمة'}>
          {collapsed ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
        </button>
      </div>
      <nav className={styles.nav}>
        {NAV_GROUPS.map((g) => {
          const vis = g.items.filter((i) => canAccessPage(role, i.id));
          if (vis.length === 0) return null;
          return <div key={g.label} className={styles.group}>
            {!collapsed && <span className={styles.gLabel}>{g.label}</span>}
            {vis.map(({ id, label, icon: Icon }) => (
              <button key={id} title={label} className={`${styles.item} ${active === id ? styles.active : ''} ${collapsed ? styles.itemC : ''}`} onClick={() => onSelect(id)}>
                {active === id && <motion.span layoutId="nav-pill" className={styles.pill} transition={motionTokens.spring.snappy} />}
                <Icon size={18} className={styles.icon} />
                {!collapsed && <span className={styles.txt}>{label}</span>}
              </button>
            ))}
          </div>;
        })}
      </nav>
    </motion.aside>
  );
}