import type { StaffRole } from '../../../shared/types/auth';
import { canAccessPage, type AppPageId } from '../../utils/rolePermissions';

export type TourChapterId = 'intro' | AppPageId;

export interface TourChapter {
  id: TourChapterId;
  label: string;
  page?: AppPageId;
  shortDesc: string;
}

export interface TourStep {
  id: string;
  phase: 'intro' | 'tab';
  chapterId: TourChapterId;
  chapterLabel: string;
  page?: AppPageId;
  selector: string;
  title: string;
  desc: string;
  howTo: string[];
  tip?: string;
}

export const ALL_TOUR_CHAPTERS: TourChapter[] = [
  { id: 'intro', label: 'جولة التطبيق والأقسام', shortDesc: 'نظرة عامة على القائمة والشريط العلوي' },
  { id: 'dashboard', label: 'لوحة التحكم', page: 'dashboard', shortDesc: 'المؤشرات المالية والتدفق والبحث الذكي' },
  { id: 'explorer', label: 'المخطط والقص المرئي', page: 'explorer', shortDesc: 'معاينة الألواح والبواقي واستوديو القص' },
  { id: 'stock_in', label: 'حركة الوارد', page: 'stock_in', shortDesc: 'استلام الشحنات وإنشاء الأصناف الجديدة' },
  { id: 'stock_out', label: 'حركة المنصرف', page: 'stock_out', shortDesc: 'صرف الألواح الكاملة ومتابعة الفواتير' },
  { id: 'catalog', label: 'الأصناف والألوان', page: 'catalog', shortDesc: 'الدليل واستوديو الألوان والأنماط' },
  { id: 'clients', label: 'العملاء والمشاريع', page: 'clients', shortDesc: 'تحليلات العملاء وكشوف الحساب' },
  { id: 'suppliers', label: 'الموردون', page: 'suppliers', shortDesc: 'تحليلات الموردين وتكلفة التوريد' },
  { id: 'reports', label: 'التقارير والتصدير', page: 'reports', shortDesc: 'فلاتر ذكية وتصدير Excel و PDF' },
  { id: 'backups', label: 'النسخ الاحتياطي', page: 'backups', shortDesc: 'إنشاء ومعاينة النسخ المفلترة' },
  { id: 'staff', label: 'الموظفون والصلاحيات', page: 'staff', shortDesc: 'الحسابات وكلمات المرور والأدوار' },
  { id: 'devtools', label: 'أدوات المطور', page: 'devtools', shortDesc: 'الأخطاء وسجل التدقيق وصيانة القاعدة' },
];

const ALL_STEPS: TourStep[] = [
  // Phase 1: Full App & Tabs Introduction
  {
    id: 'intro-sidebar', phase: 'intro', chapterId: 'intro', chapterLabel: 'جولة التطبيق والأقسام',
    selector: '[data-tour="sidebar"]', title: 'القائمة الجانبية الرئيسية',
    desc: 'من هنا تتنقل بين كل أقسام نظام سدن لإدارة ألواح الرخام والخشب.',
    howTo: [
      'اضغط أي قسم لفتحه فوراً مع حفظ سياق عملك.',
      'استخدم زر الطي بأعلى القائمة لتصغيرها لشريط أيقونات وتوسيع مساحة الشاشة.',
      'يمكنك طي أي مجموعة أو فتحها بالضغط على عنوانها.',
    ],
    tip: 'تظهر لك الأقسام المسموحة لدورك الوظيفي فقط ليبقى النظام منظماً.',
  },
  {
    id: 'intro-ops', phase: 'intro', chapterId: 'intro', chapterLabel: 'جولة التطبيق والأقسام',
    selector: '[data-tour="nav-group-ops"]', title: 'مجموعة التشغيل والمخزون',
    desc: 'هذه هي أدوات العمل اليومي في المستودع والمعرض.',
    howTo: [
      'لوحة التحكم: متابعة القيمة والأرباح والبحث الذكي.',
      'المخطط والقص المرئي: معاينة الألواح وقصها 1D أو 2D.',
      'حركة الوارد والمنصرف: تسجيل كل شحنة أو فاتورة بيع.',
    ],
  },
  {
    id: 'intro-dir', phase: 'intro', chapterId: 'intro', chapterLabel: 'جولة التطبيق والأقسام',
    selector: '[data-tour="nav-group-directory"]', title: 'مجموعة الدليل والشركاء',
    desc: 'إدارة قاعدة الأصناف والألوان المخصصة والعملاء والموردين.',
    howTo: [
      'الأصناف والألوان: إضافة أو تعديل الخامات وتصميم الأنماط البصرية.',
      'العملاء والمشاريع: كشف حساب وفواتير وربحية كل عميل.',
      'الموردون: مقارنة التوريدات ومتوسط تكلفة اللوح.',
    ],
  },
  {
    id: 'intro-analytics', phase: 'intro', chapterId: 'intro', chapterLabel: 'جولة التطبيق والأقسام',
    selector: '[data-tour="nav-group-analytics"]', title: 'مجموعة التقارير والحماية',
    desc: 'تقارير تنفيذية جاهزة للتصدير ونسخ احتياطية آمنة ومستقلة.',
    howTo: [
      'التقارير والتصدير: ملفات Excel و PDF عربية RTL بتنسيق شرطي.',
      'النسخ الاحتياطي: حفظ نسخة كاملة أو مفلترة ومعاينتها لاحقاً للقراءة فقط.',
    ],
  },
  {
    id: 'intro-system', phase: 'intro', chapterId: 'intro', chapterLabel: 'جولة التطبيق والأقسام',
    selector: '[data-tour="nav-group-system"]', title: 'مجموعة الإدارة والنظام',
    desc: 'إدارة حسابات الموظفين وصلاحياتهم وأدوات المطور التقنية.',
    howTo: [
      'الموظفون والصلاحيات: إضافة مستخدمين وتعديل كلمات المرور والصور.',
      'أدوات المطور: مراقبة الأعطال وسجل التدقيق وفحص قاعدة البيانات.',
    ],
  },
  {
    id: 'intro-topbar', phase: 'intro', chapterId: 'intro', chapterLabel: 'جولة التطبيق والأقسام',
    selector: '[data-tour="topbar-actions"]', title: 'الشريط العلوي وحسابك الشخصي',
    desc: 'تحكم سريع بمظهر التطبيق ودليل الاستخدام وصورتك الشخصية.',
    howTo: [
      'اضغط "دليل الاستخدام" في أي وقت لإعادة هذه الجولة أو شرح التبويب الحالي.',
      'اضغط على صورتك الشخصية لمعاينتها أو رفع صورة جديدة محفوظة داخل التطبيق.',
      'بدّل بين الوضع الفاتح والداكن أو سجّل الخروج من الأيقونات الجانبية.',
    ],
  },

  // Phase 2: Per-Tab Interactive Guides
  {
    id: 'dash-search', phase: 'tab', chapterId: 'dashboard', chapterLabel: 'لوحة التحكم', page: 'dashboard',
    selector: '[data-dash-search]', title: 'البحث والاستعلام الذكي',
    desc: 'اكتب أي سؤال بالعربية عن المخزون ليحولك النظام مباشرة للنتائج.',
    howTo: [
      'مثال: "كالاكاتا" أو "أبيض أكبر من 2 متر" أو "منخفض".',
      'اختر من الاقتراحات الذكية لفتح الصنف أو تصفية المخطط فوراً.',
    ],
    tip: 'لا تشغل بالك بالهمزات أو التاء المربوطة — البحث يدعم العربية بمرونة.',
  },
  {
    id: 'dash-bento', phase: 'tab', chapterId: 'dashboard', chapterLabel: 'لوحة التحكم', page: 'dashboard',
    selector: '[data-dash-bento]', title: 'بطاقات تقييم المخزون الحية',
    desc: 'البطاقة الرئيسية تعرض تكلفة المخزون وقيمة البيع والربح المتوقع.',
    howTo: [
      'مرّر المؤشر فوق أيقونة (?) على أي بطاقة لقراءة شرح معناها.',
      'اضغط على أي بطاقة جانبية (الأصناف، الكاملة، البواقي، التنبيهات) للانتقال لتفاصيلها.',
    ],
  },
  {
    id: 'dash-fin', phase: 'tab', chapterId: 'dashboard', chapterLabel: 'لوحة التحكم', page: 'dashboard',
    selector: '[data-tour="dash-finance"]', title: 'الأداء المالي والتدفق النقدي',
    desc: 'قارن الإيرادات بالمشتريات وصافي الربح عبر أي فترة زمنية.',
    howTo: [
      'اختر التجميع (أيام / أسابيع / أشهر / سنوات) أو حدد فترة مخصصة.',
      'يمكنك أيضاً تغيير فترة كل رسم بياني بشكل مستقل.',
    ],
  },
  {
    id: 'dash-recent', phase: 'tab', chapterId: 'dashboard', chapterLabel: 'لوحة التحكم', page: 'dashboard',
    selector: '[data-tour="dash-recent"]', title: 'أحدث الحركات والمعاينة الفورية',
    desc: 'تابع آخر عمليات الوارد والمنصرف وعدّلها بصلاحية المدير.',
    howTo: [
      'اضغط على أي صف في جدول الوارد أو المنصرف لفتح نافذة التفاصيل.',
      'يرى المدير اسم منفّذ العملية ويمكنه تعديل الكميات أو الأسعار بأمان.',
    ],
  },
  {
    id: 'exp-filters', phase: 'tab', chapterId: 'explorer', chapterLabel: 'المخطط والقص المرئي', page: 'explorer',
    selector: '[data-tour="explorer-filters"]', title: 'تصفية الألواح حسب المقاس واللون',
    desc: 'اعثر بسرعة على اللوح أو الباقي المناسب لطلب العميل.',
    howTo: [
      'ابحث باللون أو اسم الصنف أو حدد أقل طول/عرض مطلوب بالسم.',
      'اختر عرض الكل أو الألواح الكاملة فقط أو البواقي المقصوصة فقط.',
    ],
  },
  {
    id: 'exp-grid', phase: 'tab', chapterId: 'explorer', chapterLabel: 'المخطط والقص المرئي', page: 'explorer',
    selector: '[data-tour="explorer-grid"]', title: 'افتح استوديو القص التفاعلي',
    desc: 'اضغط على أي لوح كامل أو باقي مقصوص للدخول إلى المخطط الهندسي.',
    howTo: [
      'اسحب خط القص مباشرة على اللوح في وضع 1D (طولي) أو 2D (مساحة).',
      'تُحسب القطعة المباعة والمتبقي والسعر تلقائياً ثم يُحفظ الباقي في المخزون تلقائياً.',
    ],
    tip: 'يمكنك تصدير مخطط القص كصورة PNG للورشة بضغطة واحدة.',
  },
  {
    id: 'in-form', phase: 'tab', chapterId: 'stock_in', chapterLabel: 'حركة الوارد', page: 'stock_in',
    selector: '[data-tour="stockin-form"]', title: 'تسجيل شحنة وارد أو صنف جديد',
    desc: 'اكتب اسم اللوح ليبحث النظام تلقائياً عن الأصناف المشابهة أو ينشئ صنفاً جديداً.',
    howTo: [
      'اختر صنفاً مسجلاً أو بدّل إلى "صنف جديد" وحدد المقاس واللون والنمط.',
      'أدخل أسعار المتر الطولي 1D والمربع 2D لتسهيل التسعير التلقائي عند القص.',
      'لو كان المورد أو الفئة جديدة اضغط "+ إضافة جديد" لإنشائها بنافذة سريعة.',
    ],
  },
  {
    id: 'in-hist', phase: 'tab', chapterId: 'stock_in', chapterLabel: 'حركة الوارد', page: 'stock_in',
    selector: '[data-tour="stockin-history"]', title: 'سجل عمليات الوارد',
    desc: 'كل شحنة واردة محفوظة بالكود والتاريخ والمورد والتكلفة.',
    howTo: [
      'اضغط على أي حركة لمشاهدة التفاصيل واسم الموظف الذي سجلها.',
      'المدير والمطور يمكنهما تعديل الشحنة وتحديث رصيد المخزون تلقائياً.',
    ],
  },
  {
    id: 'out-banner', phase: 'tab', chapterId: 'stock_out', chapterLabel: 'حركة المنصرف', page: 'stock_out',
    selector: '[data-tour="stockout-cut-banner"]', title: 'هل يحتاج العميل قص جزء من لوح؟',
    desc: 'استخدم استوديو القص المرئي لقص الألواح بدقة وحفظ البواقي تلقائياً.',
    howTo: ['اضغط "فتح استوديو القص المرئي" لاختيار اللوح وسحب مقاس القطعة.'],
  },
  {
    id: 'out-form', phase: 'tab', chapterId: 'stock_out', chapterLabel: 'حركة المنصرف', page: 'stock_out',
    selector: '[data-tour="stockout-form"]', title: 'صرف سريع للألواح الكاملة',
    desc: 'سجّل بيع لوح كامل أو صرف للورشة في ثوانٍ بدون فتح المخطط.',
    howTo: [
      'اختر الصنف والعميل (أو أنشئ عميلاً جديداً فورياً).',
      'حدد الكمية والسعر ورقم الفاتورة ثم اضغط تسجيل المنصرف.',
    ],
  },
  {
    id: 'cat-tabs', phase: 'tab', chapterId: 'catalog', chapterLabel: 'الأصناف والألوان', page: 'catalog',
    selector: '[data-tour="catalog-tabs"]', title: 'أقسام الدليل الرئيسية',
    desc: 'تنقّل بين جدول الأصناف، استوديو الألوان والأنماط، والموردين والعملاء.',
    howTo: ['اختر تبويباً لإدارة بياناته أو استيراد ملف Excel جاهز.'],
  },
  {
    id: 'cat-body', phase: 'tab', chapterId: 'catalog', chapterLabel: 'الأصناف والألوان', page: 'catalog',
    selector: '[data-tour="catalog-body"]', title: 'استوديو الألوان والأنماط المخصصة',
    desc: 'صمّم ألوان الرخام والخشب المزدوجة والمعرّقة لتظهر واقعياً في المخطط.',
    howTo: [
      'اختر اللون الأساسي والعروق ولمسة الإضاءة من لوحة الألوان السهلة.',
      'يمكنك إنشاء نمط هندسي جديد وتخصيص الزاوية والكثافة والحدة.',
    ],
  },
  {
    id: 'cli-hero', phase: 'tab', chapterId: 'clients', chapterLabel: 'العملاء والمشاريع', page: 'clients',
    selector: '[data-tour="partners-hero"]', title: 'ملخص وتحليلات العملاء',
    desc: 'تعرّف فوراً على إجمالي المبيعات، الأعلى إنفاقاً، وأكبر فاتورة وعدد عملاء VIP.',
    howTo: ['استخدم أزرار التصدير لاستخراج تقرير شامل لجميع العملاء بصيغة Excel أو PDF.'],
  },
  {
    id: 'cli-filters', phase: 'tab', chapterId: 'clients', chapterLabel: 'العملاء والمشاريع', page: 'clients',
    selector: '[data-tour="partners-filters"]', title: 'فلاتر ذكية وكشف حساب لكل عميل',
    desc: 'صفّ العملاء حسب الشريحة، نوع الحساب، أقل قيمة فاتورة، أو الفترة الزمنية.',
    howTo: [
      'اضغط "كشف الحساب والفواتير" داخل أي بطاقة عميل لفتح جدول حركاته التفصيلي.',
      'من داخل كشف الحساب يمكنك البحث، الفلترة، تصدير Excel/PDF، أو تعديل أي فاتورة.',
    ],
  },
  {
    id: 'sup-hero', phase: 'tab', chapterId: 'suppliers', chapterLabel: 'الموردون', page: 'suppliers',
    selector: '[data-tour="partners-hero"]', title: 'ملخص وتحليلات الموردين',
    desc: 'قارن قيمة التوريدات، أكبر الموردين، وأكبر شحنة واردة ومتوسط تكلفة اللوح.',
    howTo: ['أضف مورداً جديداً أو صدّر ملخص الموردين الكامل من الأزرار العلوية.'],
  },
  {
    id: 'sup-filters', phase: 'tab', chapterId: 'suppliers', chapterLabel: 'الموردين', page: 'suppliers',
    selector: '[data-tour="partners-filters"]', title: 'ترتيب الموردين وكشف التوريد',
    desc: 'فرز الموردين حسب الأقل تكلفة للوح أو متعددي الأصناف أو الشحنات الكبرى.',
    howTo: ['افتح كشف حساب أي مورد لمراجعة شحناته وتكلفة كل توريدة.'],
  },
  {
    id: 'rep-types', phase: 'tab', chapterId: 'reports', chapterLabel: 'التقارير والتصدير', page: 'reports',
    selector: '[data-tour="reports-types"]', title: 'اختر نوع التقرير المطلوب',
    desc: '8 تقارير احترافية تغطي المخزون، الوارد، المنصرف، البواقي، العملاء، والموردين.',
    howTo: ['اضغط على أي نوع لتتغيّر الفلاتر والمعاينة تلقائياً بما يناسبه.'],
  },
  {
    id: 'rep-filters', phase: 'tab', chapterId: 'reports', chapterLabel: 'التقارير والتصدير', page: 'reports',
    selector: '[data-tour="reports-filters"]', title: 'فلاتر متوافقة مع الكيان + تصدير RTL',
    desc: 'تظهر لك فقط الفلاتر الخاصة بالتقرير المختار مع بحث ذكي بالاقتراحات.',
    howTo: [
      'عدّل الفلاتر وشاهد المعاينة والـ KPIs تتحدث فوراً بالأسفل.',
      'صدّر PDF أو Excel عربي RTL بتنسيق شرطي ملون وافتح الملف مباشرة من الإشعار.',
    ],
  },
  {
    id: 'bak-hero', phase: 'tab', chapterId: 'backups', chapterLabel: 'النسخ الاحتياطي', page: 'backups',
    selector: '[data-tour="backups-hero"]', title: 'حماية البيانات والنسخ الفوري',
    desc: 'أنشئ نسخة كاملة بضغطة واحدة أو استورد مجلد نسخة قديمة لمعاينته.',
    howTo: ['عند فتح نسخة قديمة يعمل التطبيق بوضع "قراءة فقط" مع شريط تنبيه واضح للعودة.'],
  },
  {
    id: 'bak-ws', phase: 'tab', chapterId: 'backups', chapterLabel: 'النسخ الاحتياطي', page: 'backups',
    selector: '[data-tour="backups-workspace"]', title: 'نسخ مفلترة حسب التاريخ أو الأصناف',
    desc: 'اختر حفظ النسخة في مسار التطبيق الافتراضي (backups) أو حدد مجلداً خارجياً.',
    howTo: [
      'حدد نطاق النسخة (كاملة، فترة زمنية، أو أصناف محددة) واسم المجلد.',
      'اضغط "معاينة" على أي نسخة في القائمة لاستعراض بياناتها دون المساس بالبيانات الحالية.',
    ],
  },
  {
    id: 'stf-sum', phase: 'tab', chapterId: 'staff', chapterLabel: 'الموظفون والصلاحيات', page: 'staff',
    selector: '[data-tour="staff-summary"]', title: 'إدارة الفريق والأدوار',
    desc: 'أنشئ حسابات بـ 4 مستويات صلاحية: مطور، مدير، مدخل بيانات، ومشاهد.',
    howTo: ['اضغط "إضافة موظف" وارفع صورته الشخصية مباشرة داخل التطبيق.'],
  },
  {
    id: 'stf-grid', phase: 'tab', chapterId: 'staff', chapterLabel: 'الموظفون والصلاحيات', page: 'staff',
    selector: '[data-tour="staff-grid"]', title: 'البطاقات وكلمات المرور',
    desc: 'استعرض بيانات الدخول (حسب صلاحيتك) أو عدّل الاسم والصورة والدور أو عطّل الحساب.',
    howTo: ['المطور يرى الجميع، والمدير يرى كل الحسابات باستثناء المطور.'],
  },
  {
    id: 'dev-health', phase: 'tab', chapterId: 'devtools', chapterLabel: 'أدوات المطور', page: 'devtools',
    selector: '[data-tour="dev-health"]', title: 'مؤشر صحة النظام والتشخيص',
    desc: 'راقب سلامة قاعدة البيانات والذاكرة والأعطال المفتوحة في الوقت الحقيقي.',
    howTo: ['اضغط "تصدير حزمة التشخيص" لحفظ ملف JSON شامل للمراجعة التقنية.'],
  },
  {
    id: 'dev-tabs', phase: 'tab', chapterId: 'devtools', chapterLabel: 'أدوات المطور', page: 'devtools',
    selector: '[data-tour="dev-tabs"]', title: 'تبويبات الصيانة والتدقيق',
    desc: 'تنقّل بين سجل الأخطاء والانهيارات، سجل التدقيق، صيانة SQLite، ومواصفات التشغيل.',
    howTo: ['نفّذ فحص سلامة integrity_check أو VACUUM أو أعد استيراد بيانات الاختبار.'],
  },
];

export function getTourChaptersForRole(role: StaffRole): TourChapter[] {
  return ALL_TOUR_CHAPTERS.filter((ch) => !ch.page || canAccessPage(role, ch.page));
}

export function getTourStepsForRole(role: StaffRole): TourStep[] {
  const canDir = canAccessPage(role, 'catalog') || canAccessPage(role, 'clients') || canAccessPage(role, 'suppliers');
  const canAna = canAccessPage(role, 'reports') || canAccessPage(role, 'backups');
  const canSys = canAccessPage(role, 'staff') || canAccessPage(role, 'devtools');
  return ALL_STEPS.filter((s) => {
    if (s.phase === 'tab' && s.page) return canAccessPage(role, s.page);
    if (s.id === 'intro-dir') return canDir;
    if (s.id === 'intro-analytics') return canAna;
    if (s.id === 'intro-system') return canSys;
    return true;
  });
}

export function getStepsForChapter(role: StaffRole, chapterId: TourChapterId): TourStep[] {
  return getTourStepsForRole(role).filter((s) => s.chapterId === chapterId);
}
