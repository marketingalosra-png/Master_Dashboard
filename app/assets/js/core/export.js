/* ============================================================
   export.js — CSV / Print / PDF export
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});

CIP.export = (function () {
  'use strict';
  const U = CIP.utils;

  function csv(rows, columns, filename) {
    const header = columns.map(c => '"' + (c.exportLabel || c.label).replace(/"/g, '""') + '"');
    const lines = [header.join(',')];
    rows.forEach(row => {
      const cells = columns.map(c => {
        let v = c.exportValue ? c.exportValue(row[c.key], row) : row[c.key];
        if (v == null) v = '';
        v = String(v).replace(/"/g, '""');
        return '"' + v + '"';
      });
      lines.push(cells.join(','));
    });
    // BOM for Excel Arabic support
    const content = '\uFEFF' + lines.join('\n');
    U.download(filename + '.csv', content, 'text/csv');
    CIP.components.toast('Exported ' + rows.length + ' rows to CSV', 'success');
  }

  function csvFromObjects(rows, filename) {
    if (!rows.length) return;
    const keys = Object.keys(rows[0]);
    const lines = [keys.join(',')];
    rows.forEach(r => {
      lines.push(keys.map(k => {
        let v = r[k];
        if (v == null) v = '';
        if (typeof v === 'object') v = JSON.stringify(v);
        return '"' + String(v).replace(/"/g, '""') + '"';
      }).join(','));
    });
    U.download(filename + '.csv', '\uFEFF' + lines.join('\n'), 'text/csv');
    CIP.components.toast('Exported ' + rows.length + ' rows', 'success');
  }

  function printReport(title, htmlContent) {
    const w = window.open('', '_blank');
    if (!w) { CIP.components.toast('Please allow popups to print', 'error'); return; }
    w.document.write(`<!DOCTYPE html><html><head><meta charset="UTF-8"><title>${U.escapeHtml(title)}</title>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Cairo:wght@400;600;700&display=swap');
      *{box-sizing:border-box;margin:0;padding:0}
      body{font-family:Inter,Cairo,sans-serif;color:#0f172a;padding:32px;background:#fff;font-size:13px}
      .report-header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #0d9488;padding-bottom:16px;margin-bottom:24px}
      .report-title{font-size:22px;font-weight:800;color:#0f766e}
      .report-sub{font-size:12px;color:#64748b;margin-top:4px}
      .report-meta{text-align:right;font-size:11px;color:#64748b}
      h2{font-size:16px;color:#0f766e;margin:20px 0 10px;border-left:4px solid #14b8a6;padding-left:10px}
      table{width:100%;border-collapse:collapse;margin:10px 0;font-size:11px}
      th{background:#f1f5f9;padding:8px 10px;text-align:left;font-weight:700;border-bottom:2px solid #cbd5e1;font-size:10px;text-transform:uppercase}
      td{padding:7px 10px;border-bottom:1px solid #e2e8f0}
      tr:nth-child(even){background:#f8fafc}
      .kpi-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin:16px 0}
      .kpi{background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px}
      .kpi-label{font-size:10px;color:#64748b;text-transform:uppercase}
      .kpi-value{font-size:18px;font-weight:800;color:#0f766e;margin-top:2px}
      .badge{display:inline-block;padding:2px 8px;border-radius:99px;font-size:10px;font-weight:600;background:#e0f2fe;color:#0369a1}
      .note{background:#fef3c7;border:1px solid #fde68a;border-radius:8px;padding:10px;margin:12px 0;font-size:11px}
      .ar{font-family:Cairo,sans-serif}
      @media print{body{padding:16px}.no-print{display:none}}
    </style></head><body>
    <div class="report-header">
      <div><div class="report-title">${U.escapeHtml(title)}</div><div class="report-sub">Customer Intelligence Platform · Pharmacy Chain Analytics</div></div>
      <div class="report-meta">Generated: ${new Date().toLocaleString('en-GB')}</div>
    </div>
    ${htmlContent}
    <script>window.onload=function(){setTimeout(function(){window.print()},300)}<\/script>
    </body></html>`);
    w.document.close();
  }

  function buildReportTable(title, columns, rows, opts) {
    opts = opts || {};
    let html = `<h2>${U.escapeHtml(title)}</h2>`;
    if (rows.length === 0) { html += '<p>No data</p>'; return html; }
    html += '<table><thead><tr>';
    columns.forEach(c => html += '<th>' + U.escapeHtml(c.label) + '</th>');
    html += '</tr></thead><tbody>';
    const limit = opts.limit || 50;
    rows.slice(0, limit).forEach(r => {
      html += '<tr>';
      columns.forEach(c => {
        let v = c.render ? c.render(r[c.key], r) : r[c.key];
        if (v == null) v = '';
        html += '<td>' + v + '</td>';
      });
      html += '</tr>';
    });
    html += '</tbody></table>';
    if (rows.length > limit) html += `<p style="color:#64748b;font-size:11px;margin-top:6px">Showing ${limit} of ${rows.length} records</p>`;
    return html;
  }

  function buildKpiRow(kpis) {
    return '<div class="kpi-grid">' + kpis.map(k => `<div class="kpi"><div class="kpi-label">${U.escapeHtml(k.label)}</div><div class="kpi-value">${k.value}</div></div>`).join('') + '</div>';
  }

  return {
    csv: csv,
    csvFromObjects: csvFromObjects,
    printReport: printReport,
    buildReportTable: buildReportTable,
    buildKpiRow: buildKpiRow,
  };
})();
