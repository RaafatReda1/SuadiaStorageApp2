import { useMemo, useState } from 'react';
import { Users } from 'lucide-react';
import type { StaffRole, StaffUser } from '../../../shared/types/auth';
import { EmptyState } from '../../components/common/EmptyState/EmptyState';
import { useStaffManager } from '../../hooks/useStaffManager';
import { fuzzyMatchArabic } from '../../utils/normalizeArabic';
import { CreateStaffModal } from './CreateStaffModal/CreateStaffModal';
import { EditStaffModal } from './EditStaffModal/EditStaffModal';
import { StaffCard } from './StaffCard/StaffCard';
import { StaffSummaryStrip } from './StaffSummaryStrip/StaffSummaryStrip';
import { StaffToolbar } from './StaffToolbar/StaffToolbar';
import styles from './StaffPage.module.css';

interface StaffPageProps {
  currentUser: StaffUser; onToast: (msg: string, tone: 'ok' | 'err' | 'info') => void; onSelfUpdated?: (u: StaffUser) => void;
}

export function StaffPage({ currentUser, onToast, onSelfUpdated }: StaffPageProps) {
  const s = useStaffManager(true);
  const isDev = currentUser.role === 'developer';
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<StaffRole | 'all'>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [editing, setEditing] = useState<StaffUser | null>(null);

  const visible = useMemo(() => s.users.filter((u) => (roleFilter === 'all' || u.role === roleFilter) && fuzzyMatchArabic(query, `${u.fullName} ${u.username}`)), [s.users, query, roleFilter]);
  const copy = (text: string, label: string) => { void navigator.clipboard.writeText(text); onToast(`تم نسخ ${label}`, 'info'); };
  const toggle = async (u: StaffUser) => {
    try { await s.toggleActive(u); onToast(u.isActive ? 'تم تعطيل الحساب' : 'تم تفعيل الحساب', 'info'); }
    catch (err) { onToast(err instanceof Error ? err.message : 'فشل تحديث الحالة', 'err'); }
  };

  return (
    <div className={styles.page}>
      <div data-tour="staff-summary"><StaffSummaryStrip users={s.users} onAddClick={() => setCreateOpen(true)} /></div>
      <StaffToolbar query={query} onQueryChange={setQuery} roleFilter={roleFilter} onRoleFilterChange={setRoleFilter} isDev={isDev} users={s.users} />
      {visible.length > 0 ? (
        <div data-tour="staff-grid" className={styles.grid}>{visible.map((u) => <StaffCard key={u.id} user={u} isCurrent={u.id === currentUser.id} onEdit={setEditing} onToggleActive={(x) => void toggle(x)} onCopy={copy} />)}</div>
      ) : (
        <EmptyState icon={<Users size={28} />} title="لا توجد حسابات مطابقة" description="جرّب تعديل كلمة البحث أو اختيار صلاحية أخرى من الشريط بالأعلى" />
      )}
      <CreateStaffModal open={createOpen} isDev={isDev} onClose={() => setCreateOpen(false)} onCreated={() => { onToast('تم إنشاء الحساب بنجاح', 'ok'); void s.reload(); }} onError={(m) => onToast(m, 'err')} />
      <EditStaffModal user={editing} isDev={isDev} onClose={() => setEditing(null)} onSaved={(updated) => { if (updated.id === currentUser.id) onSelfUpdated?.(updated); onToast('تم تحديث بيانات الحساب', 'ok'); void s.reload(); }} onError={(m) => onToast(m, 'err')} />
    </div>
  );
}
