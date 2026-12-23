import { Code2, Eye, Keyboard, ShieldCheck } from 'lucide-react';
import type { StaffRole } from '../../../../shared/types/auth';
import { getVisibleRoles, ROLE_META } from '../../../utils/roleMeta';
import styles from './RoleCardPicker.module.css';

const ROLE_ICONS: Record<StaffRole, typeof ShieldCheck> = {
  developer: Code2,
  admin: ShieldCheck,
  data_entry: Keyboard,
  viewer: Eye,
};

interface RoleCardPickerProps {
  value: StaffRole;
  isDev: boolean;
  onChange: (role: StaffRole) => void;
}

export function RoleCardPicker({ value, isDev, onChange }: RoleCardPickerProps) {
  const roles = getVisibleRoles(isDev);
  return (
    <div className={styles.wrap}>
      <span className={styles.heading}>الصلاحية ومستوى الوصول *</span>
      <div className={styles.grid}>
        {roles.map((r) => {
          const meta = ROLE_META[r];
          const Icon = ROLE_ICONS[r];
          const selected = value === r;
          return (
            <button key={r} type="button" onClick={() => onChange(r)}
              className={`${styles.card} ${selected ? styles.selected : ''}`}>
              <div className={styles.top}>
                <span className={styles.icon} style={{ background: meta.avatarBg, color: meta.avatarFg }}>
                  <Icon size={16} />
                </span>
                <strong className={styles.name}>{meta.labelAr}</strong>
              </div>
              <p className={styles.desc}>{meta.descAr}</p>
            </button>
          );
        })}
      </div>
    </div>
  );
}
