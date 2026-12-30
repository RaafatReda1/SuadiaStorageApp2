import type { StaffRole } from '../../shared/types/auth';

export const ROLE_LABELS_AR: Record<StaffRole, string> = {
  developer: 'مطور النظام',
  admin: 'مدير المخزون',
  viewer: 'مشاهد تقارير',
  data_entry: 'مدخل بيانات',
};

export type AppPageId =
  | 'dashboard'
  | 'explorer'
  | 'stock_in'
  | 'stock_out'
  | 'catalog'
  | 'clients'
  | 'suppliers'
  | 'reports'
  | 'backups'
  | 'staff'
  | 'support'
  | 'devtools';

export function canAccessPage(role: StaffRole, page: AppPageId): boolean {
  if (page === 'support') return true;
  if (role === 'developer') return true;
  if (role === 'admin') return page !== 'devtools';
  if (role === 'viewer') {
    return ['dashboard', 'explorer', 'catalog', 'clients', 'suppliers', 'reports', 'backups'].includes(page);
  }
  // data_entry
  return ['explorer', 'stock_in', 'stock_out'].includes(page);
}

export function canWriteStock(role: StaffRole): boolean {
  return role === 'developer' || role === 'admin' || role === 'data_entry';
}

export function getDefaultPage(role: StaffRole): AppPageId {
  return role === 'data_entry' ? 'stock_in' : 'dashboard';
}
