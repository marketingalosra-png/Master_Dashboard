/* ============================================================
   pages/one-time.js — One-Time Customers
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.oneTime = function (container) {
  const U = CIP.utils;
  const S = CIP.store.state;
  const I = CIP.components.ICONS;
  const P = U.PALETTE;

  if (!S.loaded) { container.innerHTML = CIP.components.emptyState('Loading…'); return; }

  const data = S.customers.filter(c => c.is_one_time);
  const totalSales = data.reduce((s, c) => s + c.total_sales, 0);
  const avgSale = totalSales / data.length || 0;
  const withPhone = data.filter(c => c.has_phone).length;
  const recentOnes = data.filter(c => c.days_since_last != null && c.days_since_last <= 14).length;

  container.innerHTML = `
    <div class="page">
      <div class="section">
        <div class="kpi-grid">
          ${CIP.components.kpiCard({ label: 'One-Time Customers', value: data.length, type: 'num', icon: 'oneTime', meta: U.fmtPct(data.length / S.customers.length * 100) + ' of all' })}
          ${CIP.components.kpiCard({ label: 'Revenue from One-Time', value: totalSales, type: 'money', icon: 'dollar', variant: 'success' })}
          ${CIP.components.kpiCard({ label: 'Avg Sale Value', value: avgSale, type: 'money', icon: 'receipt', variant: 'accent' })}
          ${CIP.components.kpiCard({ label: 'With Phone', value: withPhone, type: 'num', icon: 'phone', meta: U.fmtPct(withPhone / data.length * 100) + ' contactable' })}
          ${CIP.components.kpiCard({ label: 'Recent (≤14 days)', value: recentOnes, type: 'num', icon: 'clock', variant: 'success', meta: 'retargeting opportunity' })}
        </div>
      </div>

      <div class="section">
        <div class="grid grid-12">
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.branch} Distribution by Branch</div></div>
              <div class="chart-box"><canvas id="otBranchChart" style="height:240px"></canvas></div>
            </div>
          </div>
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.chart} Sale Value Distribution</div></div>
              <div class="chart-box"><canvas id="otValueChart" style="height:240px"></canvas></div>
            </div>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="filter-bar">
          <div class="input-group" style="min-width:260px">
            ${I.customers.replace('svg', 'svg style="position:absolute;left:10px;top:50%;transform:translateY(-50%);width:15px;height:15px;color:var(--text-dim)"')}
            <input type="text" class="input" id="otSearch" placeholder="Search by name or phone…" style="padding-left:32px">
          </div>
          <select class="select" id="otBranch">
            <option value="">All Branches</option>
            ${S.branches.map(b => `<option value="${b.branch}">${b.branch}</option>`).join('')}
          </select>
          <select class="select" id="otSort">
            <option value="salesDesc">Sort: Highest Sales</option>
            <option value="salesAsc">Sort: Lowest Sales</option>
            <option value="latestPurchase">Sort: Latest Purchase</option>
            <option value="oldestPurchase">Sort: Oldest Purchase</option>
            <option value="nameAsc">Sort: Name A-Z</option>
            <option value="nameDesc">Sort: Name Z-A</option>
          </select>
        </div>
        <div id="otTable"></div>
      </div>

      <div class="glass-card" style="border-left:3px solid var(--accent)">
        <div class="card-title">${I.lightbulb} <span style="font-size:0.85rem">Retention Opportunity</span></div>
        <p class="text-muted" style="font-size:0.82rem;margin-top:8px">${data.length} customers made a single purchase. ${withPhone} are contactable via phone — a targeted follow-up campaign could convert a significant portion into repeat customers, directly improving retention rate.</p>
      </div>
    </div>
  `;

  // Branch distribution
  const branchCounts = {};
  data.forEach(c => c.branches.forEach(b => branchCounts[b] = (branchCounts[b] || 0) + 1));
  const bData = Object.entries(branchCounts).map(([b, v], i) => ({ label: b, value: v, color: P[i] }));
  CIP.charts.bar(container.querySelector('#otBranchChart'), bData, { rotateLabels: true });

  // Value distribution buckets
  const buckets = { '<50': 0, '50-100': 0, '100-300': 0, '300-500': 0, '500+': 0 };
  data.forEach(c => {
    const v = c.total_sales;
    if (v < 50) buckets['<50']++;
    else if (v < 100) buckets['50-100']++;
    else if (v < 300) buckets['100-300']++;
    else if (v < 500) buckets['300-500']++;
    else buckets['500+']++;
  });
  const vData = Object.entries(buckets).map(([b, v], i) => ({ label: b, value: v, color: P[i] }));
  CIP.charts.bar(container.querySelector('#otValueChart'), vData);

  // Table
  const columns = [
    { key: 'name', label: 'Customer', clickable: true, render: v => `<span class="ar-text clickable">${U.escapeHtml(v)}</span>` },
    { key: 'phone', label: 'Phone', render: v => v ? `<span class="font-mono">${v}</span>` : '<span class="text-muted">—</span>' },
    { key: 'branches', label: 'Branch', render: v => v.map(b => `<span class="badge badge-muted">${b}</span>`).join(' ') },
    { key: 'total_sales', label: 'Sale Value', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
    { key: 'last_purchase', label: 'Purchase Date', type: 'date', render: v => U.fmtDate(v) },
    { key: 'days_since_last', label: 'Days Ago', type: 'numeric', align: 'right', render: v => U.relativeDays(v) },
    { key: 'segment', label: 'Segment', render: v => U.segmentBadge(v) },
  ];
  const tbl = CIP.table.create(container.querySelector('#otTable'), {
    columns, data: data, pageSize: 50,
    defaultSort: 'total_sales', defaultDir: 'desc', exportName: 'one-time-customers',
    rowClick: id => CIP.router.navigate('/customer', { id }),
    onCellClick: (key, row) => { if (key === 'name') CIP.router.navigate('/customer', { id: row.id }); },
  });
  tbl.render();

  const search = document.getElementById('otSearch');
  const branchF = document.getElementById('otBranch');
  const sortF = document.getElementById('otSort');
  function refilter() {
    let d = data.slice();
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
  branchF.addEventListener('change', refilter);
  sortF.addEventListener('change', applySort);
};
