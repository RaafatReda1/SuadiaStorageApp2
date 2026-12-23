import { BookOpen, LogOut, Moon, Sun } from 'lucide-react';
import type { StaffUser } from '../../../../shared/types/auth';
import { ROLE_LABELS_AR } from '../../../utils/rolePermissions';
import { Badge } from '../../common/Badge/Badge';
import { UserAvatar } from '../../common/UserAvatar/UserAvatar';
import styles from './TopBar.module.css';

interface TopBarProps {
  title: string; user: StaffUser; theme: 'light' | 'dark';
  onToggleTheme: () => void; onLogout: () => void; onOpenGuide: () => void; onPickAvatar?: () => void;
}

export function TopBar({ title, user, theme, onToggleTheme, onLogout, onOpenGuide, onPickAvatar }: TopBarProps) {
  return (
    <header className={styles.bar}>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.actions} data-tour="topbar-actions">
        <button className={styles.guideBtn} onClick={onOpenGuide} title="دليل الاستخدام">
          <BookOpen size={15} />
          <span>دليل الاستخدام</span>
        </button>
        <div className={styles.user}>
          <UserAvatar name={user.fullName} role={user.role} avatarData={user.avatarData} size="sm" editable={Boolean(onPickAvatar)} onClick={onPickAvatar} title="معاينة أو تغيير صورتك الشخصية" />
          <span className={styles.name}>{user.fullName}</span>
          <Badge tone="lime">{ROLE_LABELS_AR[user.role]}</Badge>
        </div>
        <button className={styles.iconBtn} onClick={onToggleTheme} title="تبديل المظهر">
          {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
        </button>
        <button className={styles.iconBtn} onClick={onLogout} title="تسجيل الخروج">
          <LogOut size={18} />
        </button>
      </div>
    </header>
  );
}
