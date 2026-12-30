import { BookOpen, LogOut, Moon, Settings, Sun, Wrench } from 'lucide-react';
import type { StaffUser } from '../../../../shared/types/auth';
import { ROLE_LABELS_AR } from '../../../utils/rolePermissions';
import { Badge } from '../../common/Badge/Badge';
import { UserAvatar } from '../../common/UserAvatar/UserAvatar';
import styles from './TopBar.module.css';

interface TopBarProps {
  title: string; user: StaffUser; theme: 'light' | 'dark';
  onToggleTheme: () => void; onLogout: () => void; onOpenGuide: () => void; onPickAvatar?: () => void; onQuickRepair?: () => void; onOpenPrefs?: () => void;
}

export function TopBar({ title, user, theme, onToggleTheme, onLogout, onOpenGuide, onPickAvatar, onQuickRepair, onOpenPrefs }: TopBarProps) {
  return (
    <header className={styles.bar}>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.actions} data-tour="topbar-actions">
        {onQuickRepair && (
          <button type="button" className={styles.guideBtn} onClick={onQuickRepair} title="فحص وإصلاح سريع للتطبيق عند حدوث أي خطأ">
            <Wrench size={14} /><span>إصلاح سريع</span>
          </button>
        )}
        <button className={styles.guideBtn} onClick={onOpenGuide} title="دليل الاستخدام">
          <BookOpen size={15} />
          <span>دليل الاستخدام</span>
        </button>
        <div className={styles.user}>
          <UserAvatar name={user.fullName} role={user.role} avatarData={user.avatarData} size="sm" editable={Boolean(onPickAvatar)} onClick={onPickAvatar} title="معاينة أو تغيير صورتك الشخصية" />
          <span className={styles.name}>{user.fullName}</span>
          <Badge tone="lime">{ROLE_LABELS_AR[user.role]}</Badge>
        </div>
        {onOpenPrefs && <button className={styles.iconBtn} onClick={onOpenPrefs} title="تفضيلات النظام"><Settings size={17} /></button>}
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
