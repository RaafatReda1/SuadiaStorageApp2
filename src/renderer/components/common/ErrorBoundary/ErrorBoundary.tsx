import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCw } from 'lucide-react';
import styles from './ErrorBoundary.module.css';

interface ErrorBoundaryProps { children: ReactNode; }
interface ErrorBoundaryState { hasError: boolean; message: string; code: string; }

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '', code: '' };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, message: error.message || 'خطأ غير متوقع في الواجهة', code: error.name || 'RenderError' };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    try {
      void window.sdnApi?.dev?.reportClientError({
        severity: 'crash', source: 'react', code: error.name || 'ReactError',
        message: error.message || 'React render crash', stack: error.stack,
        context: { componentStack: info.componentStack },
      })?.catch(() => {});
    } catch { /* ignore telemetry errors */ }
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className={styles.wrap}>
        <div className={styles.card}>
          <div className={styles.icon}><AlertTriangle size={28} /></div>
          <h2 className={styles.title}>حدث خطأ غير متوقع في الواجهة</h2>
          <p className={styles.desc}>تم تسجيل تفاصيل الانهيار تلقائياً في أدوات المطور لتسهيل المراجعة والإصلاح.</p>
          <code className={styles.code} dir="ltr">{this.state.code}: {this.state.message}</code>
          <button type="button" className={styles.btn} onClick={() => window.location.reload()}>
            <RotateCw size={16} /><span>إعادة تحميل التطبيق</span>
          </button>
        </div>
      </div>
    );
  }
}
