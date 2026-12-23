import { useState } from 'react';
import type { Category, Client, Supplier } from '../../../../shared/types/inventory';
import { Button } from '../../../components/common/Button/Button';
import { Input } from '../../../components/common/Input/Input';
import styles from './PartiesTab.module.css';

interface PartiesTabProps {
  suppliers: Supplier[]; clients: Client[]; categories: Category[]; readOnly: boolean;
  onChanged: () => void; onToast: (msg: string, tone: 'ok' | 'err') => void;
}

export function PartiesTab({ suppliers, clients, categories, readOnly, onChanged, onToast }: PartiesTabProps) {
  const [supName, setSupName] = useState('');
  const [cliName, setCliName] = useState('');
  const [catName, setCatName] = useState('');

  const run = async (fn: () => Promise<unknown>, clear: () => void, okMsg: string) => {
    try { await fn(); clear(); onChanged(); onToast(okMsg, 'ok'); }
    catch (err) { onToast(err instanceof Error ? err.message : 'خطأ', 'err'); }
  };

  return (
    <div className={styles.grid}>
      <div className={styles.col}>
        <h4>الموردون ({suppliers.length})</h4>
        {!readOnly && <div className={styles.add}><Input value={supName} onChange={(e) => setSupName(e.target.value)} placeholder="مورد جديد" /><Button size="sm" onClick={() => run(() => window.sdnApi.inventory.createSupplier({ name: supName }), () => setSupName(''), 'تمت إضافة المورد')}>إضافة</Button></div>}
        {suppliers.map((s) => <div key={s.id} className={styles.row}>{s.name}</div>)}
      </div>
      <div className={styles.col}>
        <h4>العملاء والمشاريع ({clients.length})</h4>
        {!readOnly && <div className={styles.add}><Input value={cliName} onChange={(e) => setCliName(e.target.value)} placeholder="عميل / مشروع" /><Button size="sm" onClick={() => run(() => window.sdnApi.inventory.createClient({ name: cliName, clientType: 'client' }), () => setCliName(''), 'تمت إضافة العميل')}>إضافة</Button></div>}
        {clients.map((c) => <div key={c.id} className={styles.row}>{c.name}</div>)}
      </div>
      <div className={styles.col}>
        <h4>الفئات ({categories.length})</h4>
        {!readOnly && <div className={styles.add}><Input value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="فئة جديدة" /><Button size="sm" onClick={() => run(() => window.sdnApi.inventory.createCategory(catName, 'marble'), () => setCatName(''), 'تمت إضافة الفئة')}>إضافة</Button></div>}
        {categories.map((c) => <div key={c.id} className={styles.row}>{c.name}</div>)}
      </div>
    </div>
  );
}
