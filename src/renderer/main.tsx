import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { ErrorBoundary } from './components/common/ErrorBoundary/ErrorBoundary';
import './styles/index.css';
import { App } from './App';

const InstallerApp = lazy(() => import('./installer/InstallerApp').then((m) => ({ default: m.InstallerApp })));

let reporting = false;
function safeReport(payload: { severity: 'crash' | 'error'; source: 'renderer'; code: string; message: string; stack?: string; context?: unknown }) {
  if (reporting) return;
  reporting = true;
  try { void window.sdnApi?.dev?.reportClientError(payload)?.catch(() => {}).finally(() => { reporting = false; }); }
  catch { reporting = false; }
}

window.addEventListener('error', (ev) => safeReport({
  severity: 'error', source: 'renderer', code: ev.error?.name || 'WindowError',
  message: ev.message || 'خطأ غير معالج في الواجهة', stack: ev.error?.stack,
  context: { filename: ev.filename, lineno: ev.lineno, colno: ev.colno },
}));
window.addEventListener('unhandledrejection', (ev) => {
  const err = ev.reason instanceof Error ? ev.reason : new Error(String(ev.reason));
  safeReport({ severity: 'error', source: 'renderer', code: err.name || 'UnhandledRejection', message: err.message || 'وعد مرفوض غير معالج', stack: err.stack });
});

declare global {
  interface Window { __sdnReactMounted?: boolean; __sdnBoot?: (pct: number, msg: string) => void; }
}

const rootEl = document.getElementById('root');
if (rootEl) {
  window.__sdnBoot?.(78, 'جاري تشغيل واجهة التطبيق...');
  window.__sdnReactMounted = true;
  try { sessionStorage.removeItem('sdn_boot_retry'); } catch { /* ignore */ }
  const mode = new URLSearchParams(window.location.search).get('mode');
  const setupMode = mode === 'installer' || mode === 'uninstall' ? mode : null;
  createRoot(rootEl).render(
    <StrictMode>
      <ErrorBoundary>
        {setupMode ? <Suspense fallback={null}><InstallerApp initialMode={setupMode} /></Suspense> : <App />}
      </ErrorBoundary>
    </StrictMode>,
  );
}
