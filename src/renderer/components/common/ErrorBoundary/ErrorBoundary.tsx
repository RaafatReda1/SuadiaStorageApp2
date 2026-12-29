import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RotateCw, Wrench } from 'lucide-react';
import styles from './ErrorBoundary.module.css';

interface ErrorBoundaryProps { children: ReactNode; }
interface ErrorBoundaryState { hasError: boolean; message: string; code: string; repairing: boolean; }

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false, message: '', code: '', repairing: false };
  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, message: error.message || 'خطأ غير متوقع في الواجهة', code: error.name || 'RenderError' };
  }
  componentDidCatch(error: Error, info: ErrorInfo): void {
    try { void window.sdnApi?.dev?.reportClientError({ severity: 'crash', source: 'react', code: error.name || 'ReactError', message: error.message || 'React render crash', stack: error.stack, context: { componentStack: info.componentStack } })?.catch(() => {}); }
    catch { /* ignore telemetry errors */ }
  }
  private repairAndRecover = async () => {
    this.setState({ repairing: true });
    try { await window.sdnApi?.system?.quickRepair?.(); } catch { /* ignore */ }
    this.setState({ hasError: false, message: '', code: '', repairing: false });
  };
  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className={styles.wrap}>
        <div className={styles.card}>
          <div className={styles.icon}><AlertTriangle size={28} /></div>
          <h2 className={styles.title}>حدث عارض غير متوقع في الواجهة</h2>
          <p className={styles.desc}>حدث توقف مؤقت أثناء عرض هذه الشاشة وتم حفظ التقرير تلقائياً. اضغط «إصلاح سريع والعودة» للمتابعة فوراً.</p>
          <code className={styles.code} dir="ltr">{this.state.code}: {this.state.message}</code>
          <div className={styles.actions}>
            <button type="button" className={styles.btn} disabled={this.state.repairing} onClick={() => void this.repairAndRecover()}><Wrench size={16} /><span>{this.state.repairing ? 'جاري الإصلاح...' : 'إصلاح سريع والعودة'}</span></button>
            <button type="button" className={styles.btnGhost} onClick={() => window.location.reload()}><RotateCw size={15} /><span>إعادة تحميل</span></button>
          </div>
        </div>
      </div>
    );
  }
}
