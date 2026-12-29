export interface BootStepEntry {
  id: string;
  labelAr: string;
  status: 'pending' | 'running' | 'done' | 'error';
  ms?: number;
  error?: string;
}

export interface BootStatusSnapshot {
  progress: number;
  currentAr: string;
  error: string | null;
  steps: BootStepEntry[];
}

const state: BootStatusSnapshot = {
  progress: 10,
  currentAr: 'بدء تشغيل النظام...',
  error: null,
  steps: [
    { id: 'db', labelAr: 'تهيئة قاعدة البيانات المحلية', status: 'pending' },
    { id: 'seed', labelAr: 'التحقق من الحسابات والبيانات', status: 'pending' },
    { id: 'ipc', labelAr: 'تشغيل قنوات الاتصال', status: 'pending' },
    { id: 'ui', labelAr: 'تحميل الواجهة التفاعلية', status: 'pending' },
  ],
};

export function markBootStep(
  id: string,
  status: BootStepEntry['status'],
  progress: number,
  currentAr: string,
  extra?: { ms?: number; error?: string },
): void {
  state.progress = progress;
  state.currentAr = currentAr;
  if (extra?.error) state.error = extra.error;
  state.steps = state.steps.map((s) =>
    s.id === id ? { ...s, status, ms: extra?.ms ?? s.ms, error: extra?.error } : s,
  );
}

export function getBootStatusSnapshot(): BootStatusSnapshot {
  return { ...state, steps: state.steps.map((s) => ({ ...s })) };
}
