import { ShieldCheck, UserCheck, UserPlus, Users, ClipboardList } from 'lucide-react';
import type { StaffUser } from '../../../../shared/types/auth';
import { Button } from '../../../components/common/Button/Button';
import styles from './StaffSummaryStrip.module.css';

interface StaffSummaryStripProps {
  users: StaffUser[];
  onAddClick: () => void;
}

export function StaffSummaryStrip({ users, onAddClick }: StaffSummaryStripProps) {
  const total = users.length;
  const active = users.filter((u) => u.isActive).length;
  const admins = users.filter((u) => u.role === 'developer' || u.role === 'admin').length;
  const ops = users.filter((u) => u.role === 'data_entry' || u.role === 'viewer').length;
  const items = [
    { key: 'total', label: 'إجمالي الحسابات', value: total, tone: 'neutral', Icon: Users },
    { key: 'active', label: 'الحسابات النشطة', value: active, tone: 'ok', Icon: UserCheck },
    { key: 'admins', label: 'فريق الإدارة', value: admins, tone: 'info', Icon: ShieldCheck },
    { key: 'ops', label: 'الإدخال والمشاهدة', value: ops, tone: 'warn', Icon: ClipboardList },
  ];
  return (
    <div className={styles.wrap}>
      <div className={styles.stats}>
        {items.map(({ key, label, value, tone, Icon }) => (
          <div key={key} className={`${styles.tile} ${styles[tone]}`}>
            <span className={styles.iconBox}><Icon size={18} /></span>
            <div className={styles.meta}>
              <span className={styles.label}>{label}</span>
              <strong className={`${styles.value} num`}>{value}</strong>
            </div>
          </div>
        ))}
      </div>
      <Button size="lg" className={styles.cta} onClick={onAddClick}>
        <UserPlus size={18} /><span>إضافة موظف جديد</span>
      </Button>
    </div>
  );
}
