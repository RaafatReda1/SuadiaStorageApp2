import fs from 'node:fs';
import path from 'node:path';
import { BrowserWindow, dialog } from 'electron';
import { buildReportData, generateExcelBuffer } from './reportBuilder';
import type { ExportResult, ReportFilter, ReportPayload } from '../../shared/types/reports';

export { buildReportData, generateExcelBuffer };

function formatSarText(n: number): string {
  return new Intl.NumberFormat('ar-SA-u-nu-latn', {
    style: 'currency',
    currency: 'SAR',
    minimumFractionDigits: 2,
  }).format(n);
}

function statusPillHtml(text: string): string {
  if (text.includes('نفذ')) return `<span class="pill err">${text}</span>`;
  if (text.includes('منخفض') || text.includes('ورشة')) return `<span class="pill warn">${text}</span>`;
  if (text.includes('قص') || text.includes('بالمتر')) return `<span class="pill info">${text}</span>`;
  return `<span class="pill ok">${text}</span>`;
}

export async function exportExcelReport(filter: ReportFilter): Promise<ExportResult> {
  const report = buildReportData(filter);
  const safeName = `${report.titleAr.replace(/[\\/:*?"<>|]/g, '-')}-${new Date().toISOString().slice(0, 10)}.xlsx`;
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'حفظ تقرير Excel (عربي)',
    defaultPath: safeName,
    filters: [{ name: 'Excel Workbook', extensions: ['xlsx'] }],
  });
  if (canceled || !filePath) return { saved: false };
  const buffer = await generateExcelBuffer(report);
  fs.writeFileSync(filePath, buffer);
  return { saved: true, filePath };
}

function getPdfLogoDataUri(): string {
  const candidates = [
    path.join(process.cwd(), 'src', 'renderer', 'assets', 'sdn-logo-light.png'),
    path.join(process.cwd(), 'IdentityPicture.png'),
    path.join(process.resourcesPath ?? '', 'sdn-logo-light.png'),
  ];
  for (const p of candidates) {
    if (p && fs.existsSync(p)) {
      return `data:image/png;base64,${fs.readFileSync(p).toString('base64')}`;
    }
  }
  return '';
}

function buildPdfHtml(report: ReportPayload): string {
  const logoUri = getPdfLogoDataUri();
  const logoHtml = logoUri
    ? `<img src="${logoUri}" alt="سدن Sdn" style="height:36px;width:auto;display:block;object-fit:contain;" />`
    : `<div style="direction:ltr;font-weight:800;font-size:20px;color:#111312;"><span style="color:#9DC209;">سدن</span> Sdn</div>`;
  const kpisHtml = report.kpis
    .map(
      (k) =>
        `<div class="kpi ${k.tone ?? 'neutral'}"><span class="klabel">${k.labelAr}</span><strong class="kval">${k.valueAr}</strong></div>`,
    )
    .join('');

  const ths = report.columns.map((c) => `<th>${c.labelAr}</th>`).join('');
  const trs = report.rows
    .map((r, idx) => {
      const rowTone = report.rowMeta?.[idx]?.tone;
      const cls = rowTone === 'err' ? ' class="row-err"' : rowTone === 'warn' ? ' class="row-warn"' : '';
      const tds = report.columns
        .map((c) => {
          const val = r[c.key] ?? '';
          if (c.type === 'status') return `<td>${statusPillHtml(String(val))}</td>`;
          const formatted =
            c.type === 'currency' && typeof val === 'number'
              ? formatSarText(val)
              : String(val);
          return `<td class="${c.type === 'currency' || c.type === 'number' ? 'num' : ''}">${formatted}</td>`;
        })
        .join('');
      return `<tr${cls}>${tds}</tr>`;
    })
    .join('');

  const totalsRow = report.totals
    ? `<tr class="totals">${report.columns
        .map((c) => {
          const val = report.totals?.[c.key] ?? '';
          const formatted =
            c.type === 'currency' && typeof val === 'number'
              ? formatSarText(val)
              : String(val);
          return `<td class="${c.type === 'currency' || c.type === 'number' ? 'num' : ''}">${formatted}</td>`;
        })
        .join('')}</tr>`
    : '';

  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<style>
  @page { size: A4 landscape; margin: 12mm; }
  * { box-sizing: border-box; }
  body { font-family: 'IBM Plex Sans Arabic', 'Segoe UI', Tahoma, sans-serif; direction: rtl; color: #111312; margin: 0; padding: 8px; line-height: 1.5; background: #fff; }
  .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #9DC209; padding-bottom: 10px; margin-bottom: 12px; }
  h1 { font-size: 18px; margin: 0 0 2px 0; color: #111312; }
  .sub { font-size: 11px; color: #525B54; margin: 0; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 12px; }
  .kpi { border: 1px solid #E2E4DD; border-radius: 8px; padding: 8px 12px; background: #F8F9F6; }
  .kpi.lime { border-inline-start: 4px solid #9DC209; background: #F3F7DF; }
  .kpi.ok { border-inline-start: 4px solid #1B6B2F; }
  .kpi.warn { border-inline-start: 4px solid #C27400; background: #FFF8EB; }
  .kpi.err { border-inline-start: 4px solid #A52424; background: #FDF0F0; }
  .klabel { display: block; font-size: 10px; color: #5E665F; }
  .kval { font-size: 15px; font-weight: 700; color: #111312; }
  table { width: 100%; border-collapse: collapse; font-size: 9.5px; table-layout: auto; }
  th { background: #111312; color: #fff; padding: 7px 5px; text-align: center; font-weight: 600; }
  td { border-bottom: 1px solid #E5E7E1; padding: 6px 5px; text-align: center; vertical-align: middle; }
  .num { direction: ltr; unicode-bidi: isolate; white-space: nowrap; }
  tr:nth-child(even) td { background: #F8F9F7; }
  tr.row-warn td { background: #FFF9ED !important; }
  tr.row-err td { background: #FDF2F2 !important; }
  .pill { display: inline-block; padding: 2px 8px; border-radius: 99px; font-size: 9px; font-weight: 700; white-space: nowrap; }
  .pill.ok { background: #E8F5E9; color: #1B6B2F; }
  .pill.warn { background: #FFF3DB; color: #945700; }
  .pill.err { background: #FDEAEA; color: #A52424; }
  .pill.info { background: #E6F0FB; color: #1E5292; }
  tr.totals td { background: #EDF4CC !important; font-weight: 700; border-top: 2px solid #9DC209; font-size: 10px; }
  .foot { margin-top: 10px; display: flex; justify-content: space-between; font-size: 9px; color: #768078; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <h1>${report.titleAr}</h1>
      <p class="sub">${report.subtitleAr}</p>
    </div>
    ${logoHtml}
  </div>
  <div class="kpis">${kpisHtml}</div>
  <table>
    <thead><tr>${ths}</tr></thead>
    <tbody>${trs}${totalsRow}</tbody>
  </table>
  <div class="foot">
    <span>نظام سدن لإدارة مخزون الألواح — تقرير مُصدّر محلياً</span>
    <span>تاريخ الطباعة: ${new Date().toISOString().slice(0, 16).replace('T', ' ')}</span>
  </div>
</body>
</html>`;
}

export async function exportPdfReport(filter: ReportFilter): Promise<ExportResult> {
  const report = buildReportData(filter);
  const safeName = `${report.titleAr.replace(/[\\/:*?"<>|]/g, '-')}-${new Date().toISOString().slice(0, 10)}.pdf`;
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'حفظ تقرير PDF (عربي)',
    defaultPath: safeName,
    filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
  });
  if (canceled || !filePath) return { saved: false };

  const win = new BrowserWindow({ show: false, webPreferences: { offscreen: true } });
  const dataUrl = `data:text/html;charset=utf-8,${encodeURIComponent(buildPdfHtml(report))}`;
  await win.loadURL(dataUrl);
  const pdfBuf = await win.webContents.printToPDF({ printBackground: true, pageSize: 'A4', landscape: true });
  win.destroy();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, pdfBuf);
  return { saved: true, filePath };
}
