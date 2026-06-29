/* ============================================================
   pages/customers.js — All Customers
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.customers = function (container) {
  const U = CIP.utils;
  const S = CIP.store.state;
  const I = CIP.components.ICONS;
  const P = U.PALETTE;

  if (!S.loaded) { container.innerHTML = CIP.components.emptyState('Loading…'); return; }

  container.innerHTML = `
    <div class="page">
      <div class="section">
        <div class="kpi-grid">
          ${CIP.components.kpiCard({ label: 'Total Customers', value: S.customers.length, type: 'num', icon: 'users' })}
          ${CIP.components.kpiCard({ label: 'Total Sales', value: S.summary.total_sales, type: 'money', icon: 'dollar', variant: 'success' })}
          ${CIP.components.kpiCard({ label: 'Repeat', value: S.summary.repeat_customers, type: 'num', icon: 'refresh', variant: 'success' })}
          ${CIP.components.kpiCard({ label: 'VIP', value: S.summary.vip_customers, type: 'num', icon: 'vip', variant: 'accent' })}
        </div>
      </div>

      <div class="section">
        <div class="filter-bar" id="custFilters">
          <select class="select" id="fBranch">
            <option value="">All Branches</option>
            ${S.branches.map(b => `<option value="${b.branch}">${b.branch}</option>`).join('')}
          </select>
          <select class="select" id="fSegment">
            <option value="">All Segments</option>
            ${S.summary.segments.map(s => `<option value="${s.segment}">${s.segment}</option>`).join('')}
          </select>
          <select class="select" id="fType">
            <option value="">All Types</option>
            <option value="vip">VIP</option>
            <option value="repeat">Repeat</option>
            <option value="oneTime">One-Time</option>
            <option value="inactive">Inactive</option>
            <option value="highRisk">Churn Risk (≥21 days)</option>
          </select>
          <select class="select" id="fPhone">
            <option value="">All Phones</option>
            <option value="has">Has Phone</option>
            <option value="missing">Missing Phone</option>
          </select>
          <select class="select" id="fMinInvoices">
            <option value="">Min Invoices</option>
            <option value="2">2+</option>
            <option value="5">5+</option>
            <option value="10">10+</option>
            <option value="20">20+</option>
          </select>
          <input type="number" class="select" id="fMinSales" placeholder="Min Sales" style="width:110px">
          <input type="number" class="select" id="fMaxSales" placeholder="Max Sales" style="width:110px">
          <button class="btn btn-sm" id="fReset">Reset</button>
          <div class="filter-spacer"></div>
          <select class="select" id="fSort" style="width:180px">
            <option value="salesDesc">Sort: Highest Sales</option>
            <option value="salesAsc">Sort: Lowest Sales</option>
            <option value="invoicesDesc">Sort: Highest Invoice Count</option>
            <option value="invoicesAsc">Sort: Lowest Invoice Count</option>
            <option value="avgDesc">Sort: Highest Avg Invoice</option>
            <option value="avgAsc">Sort: Lowest Avg Invoice</option>
            <option value="valueDesc">Sort: Highest Customer Value</option>
            <option value="valueAsc">Sort: Lowest Customer Value</option>
            <option value="latestPurchase">Sort: Latest Purchase</option>
            <option value="oldestPurchase">Sort: Oldest Purchase</option>
            <option value="newestCustomer">Sort: Newest Customer</option>
            <option value="oldestCustomer">Sort: Oldest Customer</option>
            <option value="nameAsc">Sort: Name A-Z</option>
            <option value="nameDesc">Sort: Name Z-A</option>
            <option value="scoreDesc">Sort: Highest Score</option>
            <option value="churnDesc">Sort: Highest Churn</option>
          </select>
        </div>
        <div id="custTable"></div>
      </div>
    </div>
  `;

  const columns = [
    { key: 'name', label: 'Customer', clickable: true, render: (v, r) => `<span class="ar-text clickable">${U.escapeHtml(v)}</span>` },
    { key: 'phone', label: 'Phone', render: v => v ? `<span class="font-mono">${v}</span>` : '<span class="text-muted">—</span>' },
    { key: 'branches', label: 'Branch', render: v => v.map(b => `<span class="badge badge-muted">${b}</span>`).join(' ') },
    { key: 'invoice_count', label: 'Invoices', type: 'numeric', align: 'right', render: v => U.fmtNum(v) },
    { key: 'total_sales', label: 'Total Sales', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
    { key: 'total_paid', label: 'Paid', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
    { key: 'total_discount', label: 'Discount', type: 'numeric', align: 'right', render: v => v > 0 ? `<span class="text-accent">${U.fmtMoney(v)}</span>` : '—' },
    { key: 'avg_invoice', label: 'Avg Invoice', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
    { key: 'clv', label: 'CLV', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
    { key: 'segment', label: 'Segment', render: v => U.segmentBadge(v) },
    { key: 'customer_score', label: 'Score', type: 'numeric', align: 'center', render: v => `<span class="badge" style="background:${U.scoreColor(v)}22;color:${U.scoreColor(v)}">${v}</span>` },
    { key: 'churn_score', label: 'Churn', type: 'numeric', align: 'center', render: v => `<span class="badge" style="background:${U.churnColor(v)}22;color:${U.churnColor(v)}">${v}</span>` },
    { key: 'last_purchase', label: 'Last Purchase', type: 'date', render: v => `<span class="text-muted">${U.fmtDate(v)}</span>` },
    { key: 'days_since_last', label: 'Days Ago', type: 'numeric', align: 'right', render: v => v != null ? U.relativeDays(v) : '—' },
  ];

  // Table with all customers — sorting handled internally by table component
  const tbl = CIP.table.create(document.getElementById('custTable'), {
    columns: columns,
    data: S.customers,
    pageSize: 50,
    defaultSort: 'total_sales',
    defaultDir: 'desc',
    exportName: 'customers',
    rowClick: function (id) { CIP.router.navigate('/customer', { id: id }); },
    onCellClick: function (key, row) {
      if (key === 'name') CIP.router.navigate('/customer', { id: row.id });
    },
  });
  tbl.render();

  // Filter handlers
  const fBranch = document.getElementById('fBranch');
  const fSegment = document.getElementById('fSegment');
  const fType = document.getElementById('fType');
  const fPhone = document.getElementById('fPhone');
  const fMinInvoices = document.getElementById('fMinInvoices');
  const fMinSales = document.getElementById('fMinSales');
  const fMaxSales = document.getElementById('fMaxSales');
  const fSort = document.getElementById('fSort');

  // Filter only — sorting is handled by the table's internal state via setSort()
  function applyFilters() {
    let data = S.customers.slice();
    if (fBranch.value) data = data.filter(c => c.branches.indexOf(fBranch.value) !== -1);
    if (fSegment.value) data = data.filter(c => c.segment === fSegment.value);
    if (fType.value === 'vip') data = data.filter(c => c.is_vip);
    if (fType.value === 'repeat') data = data.filter(c => c.is_repeat);
    if (fType.value === 'oneTime') data = data.filter(c => c.is_one_time);
    if (fType.value === 'inactive') data = data.filter(c => c.is_inactive);
    if (fType.value === 'highRisk') data = data.filter(c => c.is_churn_risk);
    if (fPhone.value === 'has') data = data.filter(c => c.has_phone);
    if (fPhone.value === 'missing') data = data.filter(c => !c.has_phone);
    if (fMinInvoices.value) data = data.filter(c => c.invoice_count >= +fMinInvoices.value);
    if (fMinSales.value) data = data.filter(c => c.total_sales >= +fMinSales.value);
    if (fMaxSales.value) data = data.filter(c => c.total_sales <= +fMaxSales.value);
    tbl.setData(data);
  }

  // Sort dropdown handler — maps dropdown value to table column key + direction
  function applySort() {
    const m = CIP.store.parseSortKey(fSort.value || 'salesDesc');
    tbl.setSort(m.key, m.dir);
  }

  // Filters change → re-filter (sorting preserved by table state)
  [fBranch, fSegment, fType, fPhone, fMinInvoices, fMinSales, fMaxSales].forEach(el => {
    el.addEventListener('change', applyFilters);
  });
  // Sort dropdown change → update table sort directly
  fSort.addEventListener('change', applySort);
  document.getElementById('fReset').addEventListener('click', function () {
    [fBranch, fSegment, fType, fPhone, fMinInvoices].forEach(el => el.value = '');
    fMinSales.value = ''; fMaxSales.value = '';
    fSort.value = 'salesDesc';
    applyFilters();
    applySort();
  });
};
