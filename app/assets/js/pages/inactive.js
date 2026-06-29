/* ============================================================
   pages/inactive.js — Inactive / At-Risk Customers
   Shows customers with inactive_flag OR churn_risk_flag
   (matching reference DASHBOARD.zip concept)
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.inactive = function (container) {
  const U = CIP.utils;
  const S = CIP.store.state;
  const I = CIP.components.ICONS;
  const P = U.PALETTE;

  if (!S.loaded) { container.innerHTML = CIP.components.emptyState('Loading…'); return; }

  // Match reference: inactive_flag OR churn_risk_flag
  const all = S.customers.filter(c => c.is_inactive || c.is_churn_risk);
  const data = all;
  const inactiveOnly = data.filter(c => c.is_inactive);
  const churnOnly = data.filter(c => c.is_churn_risk && !c.is_inactive);
  const totalAtRisk = data.reduce((s, c) => s + c.total_sales, 0);
  const totalInvoices = data.reduce((s, c) => s + c.invoice_count, 0);
  const withPhone = data.filter(c => c.has_phone).length;
  const avgDays = data.length ? data.reduce((s, c) => s + (c.days_since_last || 0), 0) / data.length : 0;

  container.innerHTML = `
    <div class="page">
      <div class="section">
        <div class="glass-card" style="border-left:3px solid var(--danger);margin-bottom:16px">
          <p class="text-muted" style="font-size:0.82rem">هذه الصفحة تجمع العملاء غير النشطين (آخر شراء ≥ 30 يوم) + المعرضين لخطر الانقطاع (آخر شراء ≥ 21 يوم) — بناءً على recency / inactivity flags.</p>
        </div>
        <div class="kpi-grid">
          ${CIP.components.kpiCard({ label: 'Customers in section', value: data.length, type: 'num', icon: 'inactive', variant: 'danger', meta: 'inactive + churn risk' })}
          ${CIP.components.kpiCard({ label: 'Inactive (≥30 days)', value: inactiveOnly.length, type: 'num', icon: 'alert', variant: 'danger' })}
          ${CIP.components.kpiCard({ label: 'Churn Risk (≥21 days)', value: churnOnly.length, type: 'num', icon: 'alert', meta: 'not yet inactive' })}
          ${CIP.components.kpiCard({ label: 'Total Sales (at risk)', value: totalAtRisk, type: 'money', icon: 'dollar', variant: 'danger' })}
          ${CIP.components.kpiCard({ label: 'Total Invoices', value: totalInvoices, type: 'num', icon: 'receipt' })}
          ${CIP.components.kpiCard({ label: 'Avg Days Since Last', value: avgDays, type: 'num', icon: 'clock', meta: 'across all at-risk' })}
          ${CIP.components.kpiCard({ label: 'Contactable (has phone)', value: withPhone, type: 'num', icon: 'phone', variant: 'success', meta: U.fmtPct(withPhone / data.length * 100) + ' reachable' })}
          ${CIP.components.kpiCard({ label: 'Revenue at Risk', value: totalAtRisk, type: 'money', icon: 'alert', variant: 'danger', meta: 'historical value' })}
        </div>
      </div>

      <div class="section">
        <div class="grid grid-12">
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.alert} Risk Level Distribution</div></div>
              <div class="chart-box"><canvas id="inRiskChart" style="height:240px"></canvas></div>
            </div>
          </div>
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.trending} Revenue at Risk by Branch</div></div>
              <div class="chart-box"><canvas id="inBranchChart" style="height:240px"></canvas></div>
            </div>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="filter-bar">
          <div class="input-group" style="min-width:260px">
            <input type="text" class="input" id="inSearch" placeholder="Search by name or phone…" style="padding-left:32px">
          </div>
          <select class="select" id="inRisk">
            <option value="">All (inactive + churn risk)</option>
            <option value="inactive">Inactive only (≥30d)</option>
            <option value="churn">Churn risk only (21-29d)</option>
          </select>
          <select class="select" id="inBranch">
            <option value="">All Branches</option>
            ${S.branches.map(b => `<option value="${b.branch}">${b.branch}</option>`).join('')}
          </select>
          <select class="select" id="inSort">
            <option value="salesDesc">Sort: Highest Sales (at risk)</option>
            <option value="churnDesc">Sort: Highest Churn Score</option>
            <option value="oldestPurchase">Sort: Oldest Purchase</option>
            <option value="latestPurchase">Sort: Latest Purchase</option>
            <option value="invoicesDesc">Sort: Most Invoices</option>
            <option value="salesAsc">Sort: Lowest Sales</option>
            <option value="nameAsc">Sort: Name A-Z</option>
            <option value="nameDesc">Sort: Name Z-A</option>
          </select>
        </div>
        <div id="inTable"></div>
      </div>

      <div class="glass-card" style="border-left:3px solid var(--danger)">
        <div class="card-title">${I.alert} <span style="font-size:0.85rem">Churn Recovery Strategy</span></div>
        <p class="text-muted mt-2" style="font-size:0.82rem">${data.length} customers represent ${U.fmtMoney(totalAtRisk)} in historical revenue at risk. ${inactiveOnly.length} are fully inactive (≥30 days). Launch a re-engagement campaign — "We miss you" offers via SMS/WhatsApp to the ${withPhone} contactable customers. Prioritize high-value, high-churn customers first.</p>
      </div>
    </div>
  `;

  // Risk distribution
  const riskData = [
    { label: 'Inactive (≥30d)', value: inactiveOnly.length, color: P[7] },
    { label: 'Churn Risk (21-29d)', value: churnOnly.length, color: P[5] },
  ];
  CIP.charts.bar(container.querySelector('#inRiskChart'), riskData);

  // Revenue at risk by branch
  const bRev = {};
  data.forEach(c => c.branches.forEach(b => {
    bRev[b] = (bRev[b] || 0) + c.total_sales / c.branches.length;
  }));
  CIP.charts.bar(container.querySelector('#inBranchChart'), Object.entries(bRev).map(([b, v], i) => ({ label: b, value: v, color: P[i] })), { rotateLabels: true });

  // Table
  const columns = [
    { key: 'name', label: 'Customer', clickable: true, render: v => `<span class="ar-text clickable">${U.escapeHtml(v)}</span>` },
    { key: 'phone', label: 'Phone', render: v => v ? `<span class="font-mono">${v}</span>` : '<span class="text-muted">—</span>' },
    { key: 'branches', label: 'Branch', render: v => v.map(b => `<span class="badge badge-muted">${b}</span>`).join(' ') },
    { key: 'total_sales', label: 'Revenue at Risk', type: 'numeric', align: 'right', render: v => `<span class="text-danger">${U.fmtMoney(v)}</span>` },
    { key: 'invoice_count', label: 'Invoices', type: 'numeric', align: 'right', render: v => U.fmtNum(v) },
    { key: 'last_purchase', label: 'Last Purchase', type: 'date', render: v => U.fmtDate(v) },
    { key: 'days_since_last', label: 'Days Since Last', type: 'numeric', align: 'right', render: v => {
      if (v == null) return '—';
      const cls = v >= 30 ? 'text-danger' : 'text-accent';
      return `<span class="${cls}">${v} days</span>`;
    }},
    { key: 'is_inactive', label: 'Status', render: (v, r) => {
      if (r.is_inactive) return '<span class="badge badge-danger">Inactive</span>';
      return '<span class="badge badge-warning">Churn Risk</span>';
    }},
    { key: 'churn_score', label: 'Churn Score', type: 'numeric', align: 'center', render: v => `<span class="badge" style="background:${U.churnColor(v)}22;color:${U.churnColor(v)}">${v}</span>` },
    { key: 'segment', label: 'Segment', render: v => U.segmentBadge(v) },
  ];
  const tbl = CIP.table.create(container.querySelector('#inTable'), {
    columns, data, pageSize: 50, defaultSort: 'total_sales', defaultDir: 'desc', exportName: 'inactive-churn-customers',
    rowClick: id => CIP.router.navigate('/customer', { id }),
    onCellClick: (key, row) => { if (key === 'name') CIP.router.navigate('/customer', { id: row.id }); },
  });
  tbl.render();

  const search = document.getElementById('inSearch');
  const riskF = document.getElementById('inRisk');
  const branchF = document.getElementById('inBranch');
  const sortF = document.getElementById('inSort');
  function refilter() {
    let d = all.slice();
    if (riskF.value === 'inactive') d = d.filter(c => c.is_inactive);
    if (riskF.value === 'churn') d = d.filter(c => c.is_churn_risk && !c.is_inactive);
    if (branchF.value) d = d.filter(c => c.branches.indexOf(branchF.value) !== -1);
    if (search.value) {
      const q = search.value.toLowerCase();
      d = d.filter(c => c.name.toLowerCase().indexOf(q) !== -1 || c.phone.indexOf(q) !== -1);
    }
    tbl.setData(d);
  }
  function applySort() {
    const m = CIP.store.parseSortKey(sortF.value || 'salesDesc');
    tbl.setSort(m.key, m.dir);
  }
  search.addEventListener('input', U.debounce(refilter, 200));
  [riskF, branchF].forEach(el => el.addEventListener('change', refilter));
  sortF.addEventListener('change', applySort);
};
