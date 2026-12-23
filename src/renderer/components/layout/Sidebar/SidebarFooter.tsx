import type { StaffUser } from '../../../../shared/types/auth';
import { ROLE_LABELS_AR } from '../../../utils/rolePermissions';
import { UserAvatar } from '../../common/UserAvatar/UserAvatar';
import styles from './SidebarFooter.module.css';

interface SidebarFooterProps {
  user: StaffUser;
  collapsed: boolean;
  onPickAvatar?: () => void;
}

export function SidebarFooter({ user, collapsed, onPickAvatar }: SidebarFooterProps) {
  return (
    <div className={`${styles.foot} ${collapsed ? styles.footC : ''}`}>
      <UserAvatar
        name={user.fullName}
        role={user.role}
        avatarData={user.avatarData}
        size="sm"
        editable={Boolean(onPickAvatar)}
        onClick={onPickAvatar}
        title="معاينة أو تغيير صورتك الشخصية"
      />
      {!collapsed && (
        <div className={styles.meta}>
          <strong className={styles.name}>{user.fullName}</strong>
          <div className={styles.sub}>
            <span className={styles.role}>{ROLE_LABELS_AR[user.role]}</span>
            <span className={styles.live}><i />محلي</span>
          </div>
        </div>
      )}
    </div>
  );
}
