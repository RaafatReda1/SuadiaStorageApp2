import {
  Archive, ArrowDownToLine, ArrowUpFromLine, Building2, Code2,
  FileBarChart, Headset, Layers, LayoutDashboard, Scissors, UserCheck, Users,
} from 'lucide-react';
import type { AppPageId } from '../../../utils/rolePermissions';

export interface NavItem {
  id: AppPageId;
  label: string;
  icon: typeof LayoutDashboard;
}

export interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'ops',
    label: 'التشغيل والمخزون',
    items: [
      { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
      { id: 'explorer', label: 'المخطط والقص المرئي', icon: Scissors },
      { id: 'stock_in', label: 'حركة الوارد', icon: ArrowDownToLine },
      { id: 'stock_out', label: 'حركة المنصرف', icon: ArrowUpFromLine },
    ],
  },
  {
    id: 'directory',
    label: 'الدليل والشركاء',
    items: [
      { id: 'catalog', label: 'الأصناف والألوان', icon: Layers },
      { id: 'clients', label: 'العملاء والمشاريع', icon: UserCheck },
      { id: 'suppliers', label: 'الموردون', icon: Building2 },
    ],
  },
  {
    id: 'analytics',
    label: 'التقارير والحماية',
    items: [
      { id: 'reports', label: 'التقارير والتصدير', icon: FileBarChart },
      { id: 'backups', label: 'النسخ الاحتياطي', icon: Archive },
    ],
  },
  {
    id: 'system',
    label: 'الإدارة والدعم',
    items: [
      { id: 'staff', label: 'الموظفون والصلاحيات', icon: Users },
      { id: 'support', label: 'الدعم الفني والتواصل', icon: Headset },
      { id: 'devtools', label: 'أدوات المطور', icon: Code2 },
    ],
  },
];
