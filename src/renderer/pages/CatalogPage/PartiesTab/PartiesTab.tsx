import { useMemo, useState } from 'react';
import { Building2, Search, Tags, Users, X } from 'lucide-react';
import type { BoardWithStock, Category, Client, Supplier } from '../../../../shared/types/inventory';
import { QuickCategoryModal } from '../../../components/modals/QuickCategoryModal';
import { QuickClientModal } from '../../../components/modals/QuickClientModal';
import { QuickSupplierModal } from '../../../components/modals/QuickSupplierModal';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import { CLIENT_TYPE_AR } from '../../../utils/partnerFilterUtils';
import { PartyColumn } from './PartyColumn';
import styles from './PartiesTab.module.css';

interface PartiesTabProps {
  boards: BoardWithStock[]; suppliers: Supplier[]; clients: Client[]; categories: Category[]; readOnly: boolean;
  onChanged: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void;
}

const MAT_AR = { marble: 'رخام / كوارتز', wood: 'خشب', other: 'أخرى' };

export function PartiesTab({ boards, suppliers, clients, categories, readOnly, onChanged, onToast }: PartiesTabProps) {
  const [query, setQuery] = useState('');
  const [supOpen, setSupOpen] = useState(false);
  const [cliOpen, setCliOpen] = useState(false);
  const [catOpen, setCatOpen] = useState(false);

  const supCounts = useMemo(() => boards.reduce<Record<number, number>>((m, b) => { if (b.primarySupplierId) m[b.primarySupplierId] = (m[b.primarySupplierId] ?? 0) + 1; return m; }, {}), [boards]);
  const catCounts = useMemo(() => boards.reduce<Record<number, number>>((m, b) => { if (b.categoryId) m[b.categoryId] = (m[b.categoryId] ?? 0) + 1; return m; }, {}), [boards]);

  const supItems = suppliers.filter((s) => fuzzyMatchArabic(query, `${s.name} ${s.phone ?? ''}`)).map((s) => ({ id: s.id, name: s.name, phone: s.phone, linkedCount: supCounts[s.id] ?? 0 }));
  const cliItems = clients.filter((c) => fuzzyMatchArabic(query, `${c.name} ${c.phone ?? ''}`)).map((c) => ({ id: c.id, name: c.name, phone: c.phone, tag: CLIENT_TYPE_AR[c.clientType], tagTone: c.clientType === 'workshop' ? 'warn' as const : c.clientType === 'project' ? 'info' as const : 'lime' as const }));
  const catItems = categories.filter((c) => fuzzyMatchArabic(query, `${c.name} ${MAT_AR[c.materialType]}`)).map((c) => ({ id: c.id, name: c.name, tag: MAT_AR[c.materialType], tagTone: c.materialType === 'wood' ? 'warn' as const : 'info' as const, linkedCount: catCounts[c.id] ?? 0 }));

  return (
    <div className={styles.wrap}>
      <div className={styles.searchWrap}>
        <Search size={14} className={styles.sIc} />
        <input className={styles.search} value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث في الموردين، العملاء، أو الفئات..." />
        {query && <button type="button" className={styles.clr} onClick={() => setQuery('')} aria-label="مسح"><X size={13} /></button>}
      </div>
      <div className={styles.grid}>
        <PartyColumn title="الموردون" subtitle="شركات ومصانع التوريد" Icon={Building2} accent="lime" items={supItems} readOnly={readOnly} addLabel="إضافة مورد جديد" onAdd={() => setSupOpen(true)} />
        <PartyColumn title="العملاء والمشاريع" subtitle="العملاء والورش والمشاريع" Icon={Users} accent="info" items={cliItems} readOnly={readOnly} addLabel="إضافة عميل / مشروع" onAdd={() => setCliOpen(true)} />
        <PartyColumn title="الفئات والتصنيفات" subtitle="تصنيفات الخامات والألواح" Icon={Tags} accent="warn" items={catItems} readOnly={readOnly} addLabel="إضافة فئة جديدة" onAdd={() => setCatOpen(true)} />
      </div>
      <QuickSupplierModal open={supOpen} initialName="" onClose={() => setSupOpen(false)} onCreated={(s) => { onChanged(); onToast(`تمت إضافة المورد: ${s.name}`, 'ok'); }} onError={(m) => onToast(m, 'err')} />
      <QuickClientModal open={cliOpen} initialName="" onClose={() => setCliOpen(false)} onCreated={(c) => { onChanged(); onToast(`تمت إضافة العميل: ${c.name}`, 'ok'); }} onError={(m) => onToast(m, 'err')} />
      <QuickCategoryModal open={catOpen} initialName="" onClose={() => setCatOpen(false)} onCreated={(c) => { onChanged(); onToast(`تمت إضافة الفئة: ${c.name}`, 'ok'); }} onError={(m) => onToast(m, 'err')} />
    </div>
  );
}
