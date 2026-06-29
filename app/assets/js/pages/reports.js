/* ============================================================
   pages/reports.js — Reports & Export Center
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.reports = function (container) {
  const U = CIP.utils;
  const S = CIP.store.state;
  const I = CIP.components.ICONS;
  const E = CIP.export;
  const s = S.summary;

  if (!s) { container.innerHTML = CIP.components.emptyState('Loading…'); return; }

  const reports = [
    { id: 'executive', title: 'Executive Report', desc: 'Complete executive summary with KPIs, trends, and top customers', icon: 'overview', color: 'var(--primary)' },
    { id: 'customer', title: 'Customer Report', desc: 'Full customer master data with all metrics', icon: 'customers', color: 'var(--chart-3)' },
    { id: 'vip', title: 'VIP Report', desc: 'High-value customers with scores and recommendations', icon: 'vip', color: 'var(--accent)' },
    { id: 'inactive', title: 'Inactive Report', desc: 'At-risk customers with churn analysis', icon: 'inactive', color: 'var(--danger)' },
    { id: 'oneTime', title: 'One-Time Customer Report', desc: 'Single-purchase customers for re-engagement', icon: 'oneTime', color: 'var(--chart-6)' },
    { id: 'branch', title: 'Branch Report', desc: 'Cross-branch comparison and performance', icon: 'branch', color: 'var(--chart-5)' },
  ];

  container.innerHTML = `
    <div class="page">
      <div class="section">
        <div class="glass-card">
          <div class="card-title">${I.reports} Report Center</div>
          <p class="text-muted mt-2" style="font-size:0.85rem">Generate professional PDF reports (print-ready) or export raw data to CSV. PDF reports open in a new window with print dialog.</p>
        </div>
      </div>

      <div class="section">
        <div class="grid grid-3" id="reportCards">
          ${reports.map(r => `
            <div class="glass-card hoverable" style="cursor:default">
              <div class="flex items-center gap-3 mb-3">
                <div class="kpi-icon" style="background:${r.color}22;color:${r.color}">${I[r.icon]}</div>
                <div class="font-bold" style="font-size:1rem">${r.title}</div>
              </div>
              <p class="text-muted mb-3" style="font-size:0.8rem;min-height:36px">${r.desc}</p>
              <div class="flex gap-2">
                <button class="btn btn-primary btn-sm" data-pdf="${r.id}" style="flex:1">${I.print} PDF</button>
                <button class="btn btn-sm" data-csv="${r.id}" style="flex:1">${I.download} CSV</button>
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <div class="section">
        <div class="glass-card">
          <div class="card-title mb-3">${I.download} Bulk Data Export</div>
          <p class="text-muted mb-3" style="font-size:0.82rem">Export complete datasets as CSV (UTF-8 with BOM for Arabic support in Excel).</p>
          <div class="flex flex-wrap gap-2">
            <button class="btn" data-bulk="customers">All Customers (${U.fmtNum(S.customers.length)})</button>
            <button class="btn" data-bulk="invoices">All Invoices (${U.fmtNum(S.invoices.length)})</button>
            <button class="btn" data-bulk="branches">Branch Summary</button>
            <button class="btn" data-bulk="summary">Executive Summary</button>
            <button class="btn" data-bulk="quality">Data Quality</button>
          </div>
        </div>
      </div>
    </div>
  `;

  container.addEventListener('click', function (e) {
    const pdfBtn = e.target.closest('[data-pdf]');
    const csvBtn = e.target.closest('[data-csv]');
    const bulkBtn = e.target.closest('[data-bulk]');
    if (pdfBtn) generatePDF(pdfBtn.dataset.pdf);
    else if (csvBtn) generateCSV(csvBtn.dataset.csv);
    else if (bulkBtn) bulkExport(bulkBtn.dataset.bulk);
  });

  function generatePDF(type) {
    let title = '', html = '';
    if (type === 'executive') {
      title = 'Executive Report';
      html = E.buildKpiRow([
        { label: 'Total Sales', value: U.fmtMoneyFull(s.total_sales) },
        { label: 'Customers', value: U.fmtNum(s.total_customers) },
        { label: 'Invoices', value: U.fmtNum(s.total_invoices) },
        { label: 'Avg Invoice', value: U.fmtMoneyFull(s.avg_invoice) },
        { label: 'Retention', value: U.fmtPct(s.retention_rate) },
        { label: 'Churn', value: U.fmtPct(s.churn_rate) },
        { label: 'VIP Customers', value: U.fmtNum(s.vip_customers) },
        { label: 'Total CLV', value: U.fmtMoneyFull(s.total_clv) },
      ]);
      html += `<h2>Branch Performance</h2>`;
      html += E.buildReportTable('Sales by Branch', [
        { label: 'Branch', key: 'branch' }, { label: 'Sales', key: 'sales', render: v => U.fmtMoneyFull(v) },
        { label: 'Invoices', key: 'invoices' }, { label: 'Customers', key: 'customers' }, { label: 'Avg Invoice', key: 'avg_invoice', render: v => U.fmtMoneyFull(v) },
      ], s.branches);
      html += `<h2>Top 20 Customers</h2>`;
      html += E.buildReportTable('Top Customers by Revenue', [
        { label: 'Customer', key: 'name' }, { label: 'Sales', key: 'sales', render: v => U.fmtMoneyFull(v) },
        { label: 'Invoices', key: 'invoices' }, { label: 'Segment', key: 'segment' },
      ], s.top_customers, { limit: 20 });
      html += `<h2>Customer Segments</h2>`;
      html += E.buildReportTable('RFM Segment Distribution', [
        { label: 'Segment', key: 'segment' }, { label: 'Customers', key: 'count' }, { label: 'Revenue', key: 'sales', render: v => U.fmtMoneyFull(v) },
      ], s.segments);
      html += `<div class="note"><strong>Note:</strong> ${U.escapeHtml(s.data_note)}</div>`;
    } else if (type === 'customer') {
      title = 'Customer Master Report';
      html = E.buildKpiRow([
        { label: 'Total Customers', value: U.fmtNum(s.total_customers) },
        { label: 'Total Sales', value: U.fmtMoneyFull(s.total_sales) },
        { label: 'Repeat', value: U.fmtNum(s.repeat_customers) },
        { label: 'One-Time', value: U.fmtNum(s.one_time_customers) },
      ]);
      const top = CIP.store.sortCustomers(S.customers, 'salesDesc').slice(0, 100);
      html += E.buildReportTable('Top 100 Customers', [
        { label: 'ID', key: 'id' }, { label: 'Name', key: 'name' }, { label: 'Phone', key: 'phone' },
        { label: 'Branch', key: 'branches', render: v => v.join(', ') },
        { label: 'Invoices', key: 'invoice_count' }, { label: 'Sales', key: 'total_sales', render: v => U.fmtMoneyFull(v) },
        { label: 'Avg', key: 'avg_invoice', render: v => U.fmtMoneyFull(v) }, { label: 'Segment', key: 'segment' },
        { label: 'Score', key: 'customer_score' },
      ], top, { limit: 100 });
    } else if (type === 'vip') {
      title = 'VIP Customers Report';
      const vips = CIP.store.sortCustomers(S.customers.filter(c => c.is_vip), 'salesDesc');
      html = E.buildKpiRow([
        { label: 'VIP Count', value: U.fmtNum(vips.length) },
        { label: 'VIP Revenue', value: U.fmtMoneyFull(vips.reduce((s, c) => s + c.total_sales, 0)) },
        { label: 'Avg Score', value: Math.round(vips.reduce((s, c) => s + c.customer_score, 0) / vips.length || 0) },
        { label: '% of Revenue', value: U.fmtPct(vips.reduce((s, c) => s + c.total_sales, 0) / s.total_sales * 100) },
      ]);
      html += E.buildReportTable('VIP Customers', [
        { label: 'Name', key: 'name' }, { label: 'Phone', key: 'phone' }, { label: 'Branch', key: 'branches', render: v => v.join(', ') },
        { label: 'Invoices', key: 'invoice_count' }, { label: 'Sales', key: 'total_sales', render: v => U.fmtMoneyFull(v) },
        { label: 'CLV', key: 'clv', render: v => U.fmtMoneyFull(v) }, { label: 'Score', key: 'customer_score' },
        { label: 'Segment', key: 'segment' }, { label: 'Last Purchase', key: 'last_purchase' },
      ], vips, { limit: 100 });
    } else if (type === 'inactive') {
      title = 'Inactive Customers Report';
      const inact = CIP.store.sortCustomers(S.customers.filter(c => c.is_inactive), 'churnDesc');
      html = E.buildKpiRow([
        { label: 'Inactive', value: U.fmtNum(inact.length) },
        { label: 'Revenue at Risk', value: U.fmtMoneyFull(inact.reduce((s, c) => s + c.total_sales, 0)) },
        { label: 'High Risk', value: U.fmtNum(inact.filter(c => c.churn_score >= 70).length) },
        { label: 'Avg Churn', value: Math.round(inact.reduce((s, c) => s + c.churn_score, 0) / inact.length || 0) },
      ]);
      html += E.buildReportTable('Inactive Customers (sorted by churn risk)', [
        { label: 'Name', key: 'name' }, { label: 'Phone', key: 'phone' }, { label: 'Branch', key: 'branches', render: v => v.join(', ') },
        { label: 'Revenue at Risk', key: 'total_sales', render: v => U.fmtMoneyFull(v) },
        { label: 'Last Purchase', key: 'last_purchase' }, { label: 'Days Inactive', key: 'days_since_last' },
        { label: 'Churn', key: 'churn_score' }, { label: 'Segment', key: 'segment' },
      ], inact, { limit: 100 });
    } else if (type === 'oneTime') {
      title = 'One-Time Customers Report';
      const ot = CIP.store.sortCustomers(S.customers.filter(c => c.is_one_time), 'salesDesc');
      html = E.buildKpiRow([
        { label: 'One-Time', value: U.fmtNum(ot.length) },
        { label: 'Revenue', value: U.fmtMoneyFull(ot.reduce((s, c) => s + c.total_sales, 0)) },
        { label: 'Avg Sale', value: U.fmtMoneyFull(ot.reduce((s, c) => s + c.total_sales, 0) / ot.length || 0) },
        { label: 'With Phone', value: U.fmtNum(ot.filter(c => c.has_phone).length) },
      ]);
      html += E.buildReportTable('One-Time Customers', [
        { label: 'Name', key: 'name' }, { label: 'Phone', key: 'phone' }, { label: 'Branch', key: 'branches', render: v => v.join(', ') },
        { label: 'Sale Value', key: 'total_sales', render: v => U.fmtMoneyFull(v) },
        { label: 'Purchase Date', key: 'last_purchase' }, { label: 'Segment', key: 'segment' },
      ], ot, { limit: 100 });
    } else if (type === 'branch') {
      title = 'Branch Analytics Report';
      html = E.buildKpiRow(S.branches.map(b => ({ label: b.branch, value: U.fmtMoneyFull(b.sales) })));
      html += E.buildReportTable('Branch Comparison', [
        { label: 'Branch', key: 'branch' }, { label: 'Sales', key: 'sales', render: v => U.fmtMoneyFull(v) },
        { label: 'Invoices', key: 'invoices' }, { label: 'Customers', key: 'customers' },
        { label: 'Repeat', key: 'repeat' }, { label: 'VIP', key: 'vip' }, { label: 'Inactive', key: 'inactive' },
        { label: 'CLV', key: 'clv', render: v => U.fmtMoneyFull(v) }, { label: 'Discount', key: 'discount', render: v => U.fmtMoneyFull(v) },
      ], S.branches);
      S.branches.forEach(b => {
        html += E.buildReportTable('Top Pharmacists — ' + b.branch, [
          { label: 'Pharmacist', key: 'name' }, { label: 'Sales Count', key: 'count' },
        ], b.top_sellers, { limit: 10 });
      });
    }
    E.printReport(title, html);
    CIP.components.toast('Opening ' + title + ' for print…', 'info');
  }

  function generateCSV(type) {
    const cols = {
      customer: [
        { key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' },
        { key: 'branches', label: 'Branch', exportValue: v => v.join(', ') },
        { key: 'invoice_count', label: 'Invoices' }, { key: 'total_sales', label: 'Total Sales' },
        { key: 'avg_invoice', label: 'Avg Invoice' }, { key: 'clv', label: 'CLV' },
        { key: 'segment', label: 'Segment' }, { key: 'customer_score', label: 'Score' },
        { key: 'churn_score', label: 'Churn' }, { key: 'last_purchase', label: 'Last Purchase' },
      ],
      vip: [
        { key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' },
        { key: 'branches', label: 'Branch', exportValue: v => v.join(', ') },
        { key: 'invoice_count', label: 'Invoices' }, { key: 'total_sales', label: 'Total Sales' },
        { key: 'clv', label: 'CLV' }, { key: 'customer_score', label: 'Score' }, { key: 'segment', label: 'Segment' },
      ],
      inactive: [
        { key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' },
        { key: 'branches', label: 'Branch', exportValue: v => v.join(', ') },
        { key: 'total_sales', label: 'Revenue at Risk' }, { key: 'days_since_last', label: 'Days Inactive' },
        { key: 'churn_score', label: 'Churn Score' }, { key: 'segment', label: 'Segment' },
      ],
      oneTime: [
        { key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' },
        { key: 'branches', label: 'Branch', exportValue: v => v.join(', ') },
        { key: 'total_sales', label: 'Sale Value' }, { key: 'last_purchase', label: 'Purchase Date' },
      ],
      branch: [
        { key: 'branch', label: 'Branch' }, { key: 'sales', label: 'Sales' }, { key: 'invoices', label: 'Invoices' },
        { key: 'customers', label: 'Customers' }, { key: 'avg_invoice', label: 'Avg Invoice' },
        { key: 'repeat', label: 'Repeat' }, { key: 'vip', label: 'VIP' }, { key: 'inactive', label: 'Inactive' },
        { key: 'clv', label: 'CLV' }, { key: 'discount', label: 'Discount' },
      ],
    };
    if (type === 'customer') E.csv(CIP.store.sortCustomers(S.customers, 'salesDesc'), cols.customer, 'customer-report');
    else if (type === 'vip') E.csv(CIP.store.sortCustomers(S.customers.filter(c => c.is_vip), 'salesDesc'), cols.vip, 'vip-report');
    else if (type === 'inactive') E.csv(CIP.store.sortCustomers(S.customers.filter(c => c.is_inactive), 'churnDesc'), cols.inactive, 'inactive-report');
    else if (type === 'oneTime') E.csv(CIP.store.sortCustomers(S.customers.filter(c => c.is_one_time), 'salesDesc'), cols.oneTime, 'one-time-report');
    else if (type === 'branch') E.csv(S.branches, cols.branch, 'branch-report');
    else if (type === 'executive') E.csvFromObjects([s], 'executive-summary');
  }

  function bulkExport(type) {
    if (type === 'customers') {
      E.csv(S.customers, [
        { key: 'id', label: 'ID' }, { key: 'name', label: 'Name' }, { key: 'phone', label: 'Phone' },
        { key: 'branches', label: 'Branch', exportValue: v => v.join(', ') },
        { key: 'invoice_count', label: 'Invoices' }, { key: 'total_sales', label: 'Total Sales' },
        { key: 'total_paid', label: 'Paid' }, { key: 'total_discount', label: 'Discount' },
        { key: 'avg_invoice', label: 'Avg Invoice' }, { key: 'max_invoice', label: 'Max' }, { key: 'min_invoice', label: 'Min' },
        { key: 'first_purchase', label: 'First Purchase' }, { key: 'last_purchase', label: 'Last Purchase' },
        { key: 'days_since_last', label: 'Days Since Last' }, { key: 'avg_purchase_interval', label: 'Avg Interval' },
        { key: 'monthly_spending', label: 'Monthly Spending' }, { key: 'is_repeat', label: 'Repeat' },
        { key: 'is_vip', label: 'VIP' }, { key: 'is_one_time', label: 'One-Time' }, { key: 'is_inactive', label: 'Inactive' },
        { key: 'churn_score', label: 'Churn' }, { key: 'customer_score', label: 'Score' },
        { key: 'r_score', label: 'R' }, { key: 'f_score', label: 'F' }, { key: 'm_score', label: 'M' },
        { key: 'rfm_score', label: 'RFM' }, { key: 'segment', label: 'Segment' }, { key: 'clv', label: 'CLV' },
      ], 'all-customers');
    } else if (type === 'invoices') {
      E.csv(S.invoices, [
        { key: 'sale_code', label: 'Invoice #' }, { key: 'customer_id', label: 'Customer ID' },
        { key: 'customer_name', label: 'Customer' }, { key: 'phone', label: 'Phone' },
        { key: 'branch', label: 'Branch' }, { key: 'date', label: 'Date' },
        { key: 'total', label: 'Total' }, { key: 'discount', label: 'Discount' },
        { key: 'paid', label: 'Paid' }, { key: 'remaining', label: 'Remaining' },
        { key: 'vat', label: 'VAT' }, { key: 'seller', label: 'Pharmacist' },
      ], 'all-invoices');
    } else if (type === 'branches') E.csvFromObjects(S.branches, 'branch-summary');
    else if (type === 'summary') E.csvFromObjects([s], 'executive-summary');
    else if (type === 'quality') E.csvFromObjects([S.dataQuality], 'data-quality');
  }
};
