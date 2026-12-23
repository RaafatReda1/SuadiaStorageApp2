import type { StaffRole } from '../../shared/types/auth';

export type RoleTone = 'lime' | 'info' | 'warn' | 'neutral';

export interface RoleMeta {
  labelAr: string;
  shortAr: string;
  descAr: string;
  badgeTone: RoleTone;
  accent: string;
  avatarBg: string;
  avatarFg: string;
}

export const ROLE_META: Record<StaffRole, RoleMeta> = {
  developer: {
    labelAr: 'مطور النظام',
    shortAr: 'مطور',
    descAr: 'صلاحيات كاملة تشمل أدوات المطور وإدارة جميع الحسابات',
    badgeTone: 'lime',
    accent: 'var(--sdn-lime)',
    avatarBg: 'var(--sdn-lime-soft)',
    avatarFg: 'var(--sdn-lime-text)',
  },
  admin: {
    labelAr: 'مدير المخزون',
    shortAr: 'مدير',
    descAr: 'إدارة المخزون والتقارير والنسخ الاحتياطي وحسابات الموظفين',
    badgeTone: 'info',
    accent: 'var(--status-info-text)',
    avatarBg: 'var(--status-info-bg)',
    avatarFg: 'var(--status-info-text)',
  },
  data_entry: {
    labelAr: 'مدخل بيانات',
    shortAr: 'إدخال',
    descAr: 'تسجيل حركات الوارد والمنصرف والقص المرئي فقط',
    badgeTone: 'warn',
    accent: 'var(--status-warn-text)',
    avatarBg: 'var(--status-warn-bg)',
    avatarFg: 'var(--status-warn-text)',
  },
  viewer: {
    labelAr: 'مشاهد تقارير',
    shortAr: 'مشاهد',
    descAr: 'استعراض لوحة التحكم والأصناف والتقارير بدون تعديل',
    badgeTone: 'neutral',
    accent: 'var(--text-muted)',
    avatarBg: 'var(--bg-surface-hover)',
    avatarFg: 'var(--text-secondary)',
  },
};

export function getVisibleRoles(isDev: boolean): StaffRole[] {
  return isDev
    ? ['developer', 'admin', 'data_entry', 'viewer']
    : ['admin', 'data_entry', 'viewer'];
}

export function getUserInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '؟';
  if (parts.length === 1) return parts[0].slice(0, 2);
  return `${parts[0][0]}${parts[1][0]}`;
}
