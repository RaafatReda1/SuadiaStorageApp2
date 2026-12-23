import { Award, Building2, FileSpreadsheet, FileText, Plus, TrendingUp, UserCheck, Wallet } from 'lucide-react';
import { Button } from '../../../components/common/Button/Button';
import { InfoTooltip } from '../../../components/common/InfoTooltip/InfoTooltip';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import styles from './PartnerHeroHeader.module.css';

interface PartnerHeroHeaderProps {
  kind: 'client' | 'supplier'; count: number; totalValue: number;
  topName: string; bigInvoice: number; bigInvoiceName: string; vipCount: number;
  readOnly: boolean; busyExport: boolean;
  onAdd: () => void; onExportExcel: () => void; onExportPdf: () => void;
}

export function PartnerHeroHeader(p: PartnerHeroHeaderProps) {
  const isCli = p.kind === 'client';
  const Icon = isCli ? UserCheck : Building2;
  const kpis = [
    { label: isCli ? 'إجمالي المبيعات للعملاء' : 'إجمالي قيمة التوريدات', val: formatCompactCurrency(p.totalValue), sub: `${p.count} ${isCli ? 'عميل مطابق' : 'مورد مطابق'}`, tone: 'lime', Ic: Wallet },
    { label: isCli ? 'الأعلى مبيعاً' : 'الأكبر توريداً', val: p.topName || '—', sub: isCli ? 'أعلى عميل بالإنفاق' : 'أكبر مورد بالقيمة', tone: 'ok', Ic: Award },
    { label: isCli ? 'أكبر فاتورة مسجلة' : 'أكبر شحنة مسجلة', val: formatCompactCurrency(p.bigInvoice), sub: p.bigInvoiceName || '—', tone: 'warn', Ic: TrendingUp },
    { label: isCli ? 'عملاء VIP المميزون' : 'الموردون الرئيسيون', val: String(p.vipCount), sub: isCli ? 'أولوية قصوى للمتابعة' : 'مصادر التوريد الأساسية', tone: 'info', Ic: Icon },
  ];
  return (
    <section className={styles.wrap}>
      <div className={styles.top}>
        <div className={styles.tBlock}>
          <div className={styles.tRow}>
            <span className={styles.hIc}><Icon size={20} /></span>
            <h2 className={styles.title}>{isCli ? 'إدارة وتحليل العملاء والمشاريع' : 'إدارة وتحليل الموردين'}</h2>
            <InfoTooltip title={isCli ? 'تحليلات العملاء' : 'تحليلات الموردين'} body={isCli ? 'استعرض أكثر العملاء شراءً، أصحاب الفواتير الكبرى، عملاء القص، والربحية المقدرة لكل عميل مع تصدير تقارير Excel و PDF.' : 'استعرض أكبر الموردين توريداً، أصحاب الشحنات الكبرى، متوسط تكلفة اللوح، وعدد الأصناف المرتبطة بكل مورد مع تصدير التقارير.'} />
          </div>
          <p className={styles.sub}>{isCli ? 'فلاتر ذكية لفرز كبار العملاء والفواتير الضخمة وتصدير كشف حساب لكل عميل' : 'فلاتر ذكية لفرز كبار الموردين وتكلفة التوريد وتصدير كشف حساب لكل مورد'}</p>
        </div>
        <div className={styles.acts}>{!p.readOnly && <Button size="sm" onClick={p.onAdd}><Plus size={15} /><span>{isCli ? 'إضافة عميل' : 'إضافة مورد'}</span></Button>}<Button variant="secondary" size="sm" disabled={p.busyExport} onClick={p.onExportExcel}><FileSpreadsheet size={15} /><span>تصدير Excel</span></Button><Button variant="secondary" size="sm" disabled={p.busyExport} onClick={p.onExportPdf}><FileText size={15} /><span>تصدير PDF</span></Button></div>
      </div>
      <div className={styles.kpis}>
        {kpis.map(({ label, val, sub, tone, Ic }) => (
          <div key={label} className={`${styles.tile} ${styles[tone]}`}>
            <span className={styles.ic}><Ic size={17} /></span>
            <div className={styles.meta}><span className={styles.lbl}>{label}</span><strong className={styles.val}>{val}</strong><span className={styles.hint}>{sub}</span></div>
          </div>
        ))}
      </div>
    </section>
  );
}
