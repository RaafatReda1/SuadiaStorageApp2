import { Search, X } from 'lucide-react';
import type { StaffRole, StaffUser } from '../../../../shared/types/auth';
import { getVisibleRoles, ROLE_META } from '../../../utils/roleMeta';
import styles from './StaffToolbar.module.css';

interface StaffToolbarProps {
  query: string;
  onQueryChange: (val: string) => void;
  roleFilter: StaffRole | 'all';
  onRoleFilterChange: (role: StaffRole | 'all') => void;
  isDev: boolean;
  users: StaffUser[];
}

export function StaffToolbar({ query, onQueryChange, roleFilter, onRoleFilterChange, isDev, users }: StaffToolbarProps) {
  const roles = getVisibleRoles(isDev);
  const countFor = (r: StaffRole | 'all') => (r === 'all' ? users.length : users.filter((u) => u.role === r).length);
  return (
    <div className={styles.bar}>
      <div className={styles.searchWrap}>
        <Search size={16} className={styles.searchIcon} />
        <input
          className={styles.search}
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="ابحث بالاسم الكامل أو اسم المستخدم..."
        />
        {query && (
          <button type="button" className={styles.clear} onClick={() => onQueryChange('')} aria-label="مسح البحث">
            <X size={14} />
          </button>
        )}
      </div>
      <div className={styles.pills} role="tablist" aria-label="تصفية حسب الصلاحية">
        <button type="button" role="tab" aria-selected={roleFilter === 'all'}
          className={`${styles.pill} ${roleFilter === 'all' ? styles.active : ''}`} onClick={() => onRoleFilterChange('all')}>
          <span>الكل</span><span className={`${styles.count} num`}>{countFor('all')}</span>
        </button>
        {roles.map((r) => (
          <button key={r} type="button" role="tab" aria-selected={roleFilter === r}
            className={`${styles.pill} ${roleFilter === r ? styles.active : ''}`} onClick={() => onRoleFilterChange(r)}>
            <span>{ROLE_META[r].shortAr}</span><span className={`${styles.count} num`}>{countFor(r)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
