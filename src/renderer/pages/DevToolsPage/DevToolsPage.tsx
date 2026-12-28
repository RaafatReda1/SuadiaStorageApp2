import { useState } from 'react';
import type { AppErrorRow, AuditLogRow } from '../../../shared/types/api';
import { useDevActions } from '../../hooks/useDevActions';
import { useDevTools } from '../../hooks/useDevTools';
import type { ToastItem } from '../../hooks/useToast';
import { AuditDetailModal } from './AuditDetailModal/AuditDetailModal';
import { AuditLogPanel } from './AuditLogPanel/AuditLogPanel';
import { DbOverviewPanel } from './DbOverviewPanel/DbOverviewPanel';
import { DevHealthHeader } from './DevHealthHeader/DevHealthHeader';
import { DevTabBar, type DevTabId } from './DevTabBar/DevTabBar';
import { ErrorDetailModal } from './ErrorDetailModal/ErrorDetailModal';
import { ErrorLogPanel } from './ErrorLogPanel/ErrorLogPanel';
import { RuntimeSpecsPanel } from './RuntimeSpecsPanel/RuntimeSpecsPanel';
import styles from './DevToolsPage.module.css';

interface DevToolsPageProps {
  reloadKey: number; onChanged: () => void;
  onToast: (msg: string, tone: ToastItem['tone'], opts?: Omit<ToastItem, 'id' | 'tone' | 'message'>) => void;
}

export function DevToolsPage({ reloadKey, onChanged, onToast }: DevToolsPageProps) {
  const { stats, logs, errors, loading, reload } = useDevTools(true, reloadKey);
  const act = useDevActions(onChanged, reload, onToast);
  const [tab, setTab] = useState<DevTabId>('errors');
  const [selErr, setSelErr] = useState<AppErrorRow | null>(null);
  const [selLog, setSelLog] = useState<AuditLogRow | null>(null);
  const openCount = errors.filter((e) => e.status === 'open').length;

  return (
    <div className={styles.page}>
      <div data-tour="dev-health"><DevHealthHeader stats={stats} loading={loading} onRefresh={() => void reload()} onExport={() => void act.exportDiagnostics()} onQuickRepair={() => void act.quickRepair()} onClearBusinessData={() => void act.clearBusinessData()} /></div>
      <div data-tour="dev-tabs"><DevTabBar active={tab} onChange={setTab} openErrorCount={openCount} auditCount={logs.length} /></div>
      {tab === 'errors' && <ErrorLogPanel errors={errors} onInspect={setSelErr} onResolve={(id) => void act.resolve(id)} onClearResolved={() => void act.clearResolved()} onSimulate={(s) => void act.simulate(s)} />}
      {tab === 'audit' && <AuditLogPanel logs={logs} onInspect={setSelLog} />}
      {tab === 'database' && <DbOverviewPanel stats={stats} busy={act.busy} onMaintenance={(a) => void act.runMaintenance(a)} onReimportTest={() => void act.runImport(true)} onImportCustom={() => void act.runImport(false)} onClearBusinessData={() => void act.clearBusinessData()} onCopy={act.copy} onShowFolder={(p) => void window.sdnApi.system.showInFolder(p)} />}
      {tab === 'runtime' && <RuntimeSpecsPanel stats={stats} />}
      <ErrorDetailModal error={selErr} onClose={() => setSelErr(null)} onCopy={(t) => act.copy(t, 'تقرير الخطأ')} onResolve={(id) => void act.resolve(id)} />
      <AuditDetailModal log={selLog} onClose={() => setSelLog(null)} onCopy={(t) => act.copy(t, 'بيانات JSON')} />
    </div>
  );
}
