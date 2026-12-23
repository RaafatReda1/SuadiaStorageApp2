import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import type { AppPageId } from '../../../utils/rolePermissions';
import { motionTokens } from '../../../utils/motionTokens';
import type { NavItem } from './navConfig';
import styles from './SidebarGroup.module.css';

interface SidebarGroupProps {
  groupId: string; label: string; items: NavItem[]; active: AppPageId;
  collapsed: boolean; open: boolean; showDivider: boolean;
  onToggle: () => void; onSelect: (id: AppPageId) => void;
}

export function SidebarGroup({ groupId, label, items, active, collapsed, open, showDivider, onToggle, onSelect }: SidebarGroupProps) {
  const expanded = open || collapsed;
  return (
    <div className={styles.group} data-tour={`nav-group-${groupId}`}>
      {collapsed ? (
        showDivider && <span className={styles.divider} aria-hidden="true" />
      ) : (
        <button type="button" className={styles.header} onClick={onToggle} aria-expanded={open}>
          <span className={styles.gLabel}>{label}</span>
          <span className={styles.rule} aria-hidden="true" />
          <ChevronDown size={13} className={`${styles.chev} ${open ? '' : styles.chevClosed}`} />
        </button>
      )}
      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            className={styles.list}
            initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
          >
            {items.map(({ id, label: text, icon: Icon }) => {
              const isAct = active === id;
              return (
                <button key={id} type="button" title={text} className={`${styles.item} ${isAct ? styles.active : ''} ${collapsed ? styles.itemC : ''}`} onClick={() => onSelect(id)}>
                  {isAct && <motion.span layoutId="nav-active-card" className={styles.activeBg} transition={motionTokens.spring.snappy} />}
                  <span className={styles.iconBox}><Icon size={16} strokeWidth={isAct ? 2.2 : 1.9} /></span>
                  {!collapsed && <span className={styles.txt}>{text}</span>}
                </button>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
