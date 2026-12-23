import {
  Archive, ArrowDownToLine, ArrowUpFromLine, Code2,
  FileBarChart, Layers, LayoutDashboard, Scissors, Users,
} from 'lucide-react';
import type { AppPageId } from '../../../utils/rolePermissions';

export const NAV_GROUPS: { label: string; items: { id: AppPageId; label: string; icon: typeof LayoutDashboard }[] }[] = [
  {
    label: 'التشغيل',
    items: [
      { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
      { id: 'explorer', label: 'المخطط والقص المرئي', icon: Scissors },
      { id: 'stock_in', label: 'حركة الوارد', icon: ArrowDownToLine },
      { id: 'stock_out', label: 'حركة المنصرف', icon: ArrowUpFromLine },
    ],
  },
  {
    label: 'الإدارة والتحليل',
    items: [
      { id: 'catalog', label: 'الأصناف والألوان', icon: Layers },
      { id: 'reports', label: 'التقارير والتصدير', icon: FileBarChart },
      { id: 'backups', label: 'النسخ الاحتياطي', icon: Archive },
      { id: 'staff', label: 'الموظفون والصلاحيات', icon: Users },
      { id: 'devtools', label: 'أدوات المطور', icon: Code2 },
    ],
  },
];