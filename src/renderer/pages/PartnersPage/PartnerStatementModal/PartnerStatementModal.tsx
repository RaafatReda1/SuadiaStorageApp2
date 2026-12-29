import { useEffect, useMemo, useState } from 'react';
import type { OperationTarget, StockInRecord, StockOutRecord } from '../../../../shared/types/movements';
import type { ClientAnalyticsRow, SupplierAnalyticsRow } from '../../../../shared/types/reports';
import { Modal } from '../../../components/common/Modal/Modal';
import { formatCompactCurrency } from '../../../utils/formatCompactCurrency';
import { fuzzyMatchArabic } from '../../../utils/normalizeArabic';
import { CLIENT_TYPE_AR, TIER_META } from '../../../utils/partnerFilterUtils';
import { StatementHeader } from './StatementHeader/StatementHeader';
import { StatementTable } from './StatementTable/StatementTable';
import { StatementToolbar } from './StatementToolbar/StatementToolbar';
import styles from './PartnerStatementModal.module.css';

interface PartnerStatementModalProps {
  open: boolean; kind: 'client' | 'supplier'; partnerId: number | null; partnerName: string; reloadKey?: number;
  client?: ClientAnalyticsRow | null; supplier?: SupplierAnalyticsRow | null;
  onClose: () => void; onExport: (id: number, fmt: 'excel' | 'pdf') => void; onInspectOp?: (op: OperationTarget) => void;
}

export function PartnerStatementModal(p: PartnerStatementModalProps) {
  const [ins, setIns] = useState<StockInRecord[]>([]);
  const [outs, setOuts] = useState<StockOutRecord[]>([]);
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState('all');
  const isCli = p.kind === 'client';

  useEffect(() => { setQuery(''); setMode('all'); }, [p.open, p.partnerId, p.kind]);
  useEffect(() => {
    if (!p.open || !p.partnerId) return;
    if (isCli) void window.sdnApi.movements.listStockOut().then((all) => setOuts(all.filter((r) => r.clientId === p.partnerId)));
    else void window.sdnApi.movements.listStockIn().then((all) => setIns(all.filter((r) => r.supplierId === p.partnerId)));
  }, [p.open, isCli, p.partnerId, p.reloadKey]);

  const fOuts = useMemo(() => outs.filter((r) => (mode === 'all' || (mode === 'cut' ? r.isPartial : mode === 'workshop' ? r.outType === 'workshop' : !r.isPartial && r.outType !== 'workshop')) && fuzzyMatchArabic(query, `${r.movementCode} ${r.boardName} ${r.boardSku} ${r.variantName ?? ''} ${r.invoiceOrWoNumber ?? ''} ${r.notes ?? ''}`)), [outs, mode, query]);
  const fIns = useMemo(() => ins.filter((r) => (mode === 'all' || r.qty >= 5) && fuzzyMatchArabic(query, `${r.movementCode} ${r.boardName} ${r.boardSku} ${r.variantName ?? ''} ${r.invoiceNumber ?? ''} ${r.batchNumber ?? ''} ${r.notes ?? ''}`)), [ins, mode, query]);
  const totalVal = isCli ? outs.reduce((s, r) => s + r.totalPrice, 0) : ins.reduce((s, r) => s + r.totalCost, 0);
  const maxVal = isCli ? Math.max(0, ...outs.map((r) => r.totalPrice)) : Math.max(0, ...ins.map((r) => r.totalCost));
  const totalQty = isCli ? outs.reduce((s, r) => s + r.qty, 0) : ins.reduce((s, r) => s + r.qty, 0);
  const count = isCli ? outs.length : ins.length;
  const tier = TIER_META[(isCli ? p.client?.tier : p.supplier?.tier) ?? 'normal'] ?? TIER_META.normal;
  return (
    <Modal open={p.open} title={`كشف حساب: ${p.partnerName}`} xl onClose={p.onClose}>
      <div className={styles.wrap}>
        <StatementHeader kind={p.kind} name={p.partnerName} subtitle={isCli && p.client ? CLIENT_TYPE_AR[p.client.clientType] : undefined} phone={isCli ? p.client?.phone : p.supplier?.phone} email={isCli ? p.client?.email : p.supplier?.email} tierLabel={tier.label} tierTone={tier.tone} totalValue={totalVal} count={count} totalQty={totalQty} maxValue={maxVal} avgValue={count > 0 ? totalVal / count : 0} extraLabel={isCli ? 'الربح التقديري' : 'متوسط سعر اللوح'} extraValue={formatCompactCurrency(isCli ? p.client?.estimatedProfit ?? 0 : p.supplier?.avgUnitCost ?? 0)} extraSub={isCli ? `هامش ${p.client?.profitMarginPct ?? 0}%` : `${p.supplier?.linkedSkuCount ?? 0} أصناف مرتبطة`} qtySub={isCli && (p.client?.cutOrdersCount ?? 0) > 0 ? `${p.client!.cutOrdersCount} عمليات قص` : undefined} onExport={(fmt) => p.partnerId && p.onExport(p.partnerId, fmt)} />
        <StatementToolbar kind={p.kind} query={query} onQuery={setQuery} mode={mode} onMode={setMode} shown={isCli ? fOuts.length : fIns.length} total={count} />
        <StatementTable kind={p.kind} ins={fIns} outs={fOuts} onInspectOp={p.onInspectOp} />
      </div>
    </Modal>
  );
}
