import { useState } from 'react';
import { motion } from 'framer-motion';
import { PanelRightClose, PanelRightOpen } from 'lucide-react';
import type { StaffUser } from '../../../../shared/types/auth';
import { canAccessPage, type AppPageId } from '../../../utils/rolePermissions';
import { motionTokens } from '../../../utils/motionTokens';
import { SdnLogo } from '../../common/SdnLogo/SdnLogo';
import { NAV_GROUPS } from './navConfig';
import { SidebarFooter } from './SidebarFooter';
import { SidebarGroup } from './SidebarGroup';
import styles from './Sidebar.module.css';

interface SidebarProps {
  user: StaffUser; active: AppPageId; collapsed: boolean;
  onSelect: (id: AppPageId) => void; onToggleCollapse: () => void; onPickAvatar?: () => void;
}

export function Sidebar({ user, active, collapsed, onSelect, onToggleCollapse, onPickAvatar }: SidebarProps) {
  const [closed, setClosed] = useState<Record<string, boolean>>({});
  const groups = NAV_GROUPS
    .map((g) => ({ ...g, items: g.items.filter((i) => canAccessPage(user.role, i.id)) }))
    .filter((g) => g.items.length > 0);
  const toggleGroup = (id: string) => setClosed((c) => ({ ...c, [id]: !c[id] }));

  return (
    <motion.aside data-tour="sidebar" className={styles.sidebar} animate={{ width: collapsed ? 78 : 262 }} transition={motionTokens.spring.snappy}>
      <div className={`${styles.brand} ${collapsed ? styles.brandC : ''}`}>
        <div className={styles.logoBlock}>
          <SdnLogo onDark compact={collapsed} />
          {!collapsed && <span className={styles.tag}>نظام إدارة المخزون</span>}
        </div>
        <button type="button" className={styles.toggle} onClick={onToggleCollapse} title={collapsed ? 'توسيع القائمة' : 'طي القائمة'}>
          {collapsed ? <PanelRightOpen size={15} /> : <PanelRightClose size={15} />}
        </button>
      </div>
      <nav className={styles.nav} aria-label="التنقل الرئيسي">
        {groups.map((g, idx) => (
          <SidebarGroup
            key={g.id} groupId={g.id} label={g.label} items={g.items} active={active}
            collapsed={collapsed} open={!closed[g.id]} showDivider={idx > 0}
            onToggle={() => toggleGroup(g.id)} onSelect={onSelect}
          />
        ))}
      </nav>
      <SidebarFooter user={user} collapsed={collapsed} onPickAvatar={onPickAvatar} />
    </motion.aside>
  );
}
