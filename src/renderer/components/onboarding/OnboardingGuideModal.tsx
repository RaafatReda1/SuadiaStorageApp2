import { useState } from 'react';
import { Archive, ArrowDownToLine, FileBarChart, LayoutDashboard, Scissors } from 'lucide-react';
import type { AppPageId } from '../../utils/rolePermissions';
import { Button } from '../common/Button/Button';
import { Modal } from '../common/Modal/Modal';
import styles from './OnboardingGuideModal.module.css';

const STEPS: { title: string; desc: string; tip: string; page: AppPageId; icon: typeof LayoutDashboard }[] = [
  { title: 'مرحباً بك في سدن | لوحة التحكم', desc: 'ابدأ من هنا لمتابعة قيمة المخزون، عدد الألواح الكاملة، البواقي المقصوصة، والتنبيهات الفورية.', tip: 'استخدم شريط البحث الذكي لكتابة أي سؤال مثل: "كالاكاتا أكبر من 2 متر".', page: 'dashboard', icon: LayoutDashboard },
  { title: 'استلام شحنة جديدة (حركة الوارد)', desc: 'اختر صنفاً مسجلاً بالبحث الذكي أو أنشئ صنفاً ولوناً جديداً في نفس الخطوة.', tip: 'إذا كان المورد أو الفئة جديدة اضغط "+ إضافة جديد" داخل القائمة لإنشائها فوراً بدون مغادرة النموذج.', page: 'stock_in', icon: ArrowDownToLine },
  { title: 'المخطط والقص المرئي (1D و 2D)', desc: 'اختر أي لوح كامل أو باقي مقصوص لمعاينته حقيقياً ورسم خط القص مباشرة.', tip: 'حدد سعر المتر الطولي 1D أو المربع 2D في الوارد ليُحسب السعر تلقائياً عند القص.', page: 'explorer', icon: Scissors },
  { title: 'التقارير الذكية والتصدير', desc: 'صفّ حسب التاريخ أو الحالة أو الفئة أو المورد، وصدّر PDF أو Excel عربي RTL بتنسيق شرطي ملون.', tip: 'بعد الحفظ سيظهر لك إشعار أنيق مع زر "فتح الملف" مباشرة.', page: 'reports', icon: FileBarChart },
  { title: 'النسخ الاحتياطي والصلاحيات', desc: 'أنشئ نسخاً احتياطية مفلترة في مجلد backups الافتراضي أو مسار خارجي، وعاين أي نسخة قديمة للقراءة فقط.', tip: 'المطور والمدير يمكنهما إدارة المستخدمين وكلمات المرور من صفحة الموظفين.', page: 'backups', icon: Archive },
];

export function OnboardingGuideModal({ open, onClose, onJump }: { open: boolean; onClose: () => void; onJump: (p: AppPageId) => void }) {
  const [step, setStep] = useState(0);
  const cur = STEPS[step];
  const Icon = cur.icon;
  return (
    <Modal open={open} title={`دليل استخدام سدن (${step + 1} / ${STEPS.length})`} onClose={onClose}>
      <div className={styles.wrap}>
        <div className={styles.progress}>{STEPS.map((_, i) => <span key={i} className={`${styles.dot} ${i <= step ? styles.on : ''}`} onClick={() => setStep(i)} />)}</div>
        <div className={styles.hero}><div className={styles.icBox}><Icon size={28} /></div><h3 className={styles.h}>{cur.title}</h3><p className={styles.p}>{cur.desc}</p><div className={styles.tip}>💡 {cur.tip}</div></div>
        <div className={styles.foot}>
          <Button variant="secondary" size="sm" onClick={() => { onJump(cur.page); onClose(); }}>انتقل للصفحة الآن</Button>
          <div className={styles.nav}>
            <Button variant="ghost" size="sm" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>السابق</Button>
            {step < STEPS.length - 1 ? <Button size="sm" onClick={() => setStep((s) => s + 1)}>التالي</Button> : <Button size="sm" onClick={onClose}>ابدأ الاستخدام</Button>}
          </div>
        </div>
      </div>
    </Modal>
  );
}
