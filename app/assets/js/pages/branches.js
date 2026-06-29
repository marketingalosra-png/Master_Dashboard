/* ============================================================
   pages/branches.js — Branch Analytics
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.branches = function (container) {
  const U = CIP.utils;
  const S = CIP.store.state;
  const I = CIP.components.ICONS;
  const P = U.PALETTE;
  const branches = S.branches;

  if (!branches) { container.innerHTML = CIP.components.emptyState('Loading…'); return; }

  const totalSales = branches.reduce((s, b) => s + b.sales, 0);

  container.innerHTML = `
    <div class="page">
      <div class="section">
        <div class="kpi-grid">
          ${CIP.components.kpiCard({ label: 'Branches', value: branches.length, type: 'num', icon: 'branch' })}
          ${CIP.components.kpiCard({ label: 'Total Sales', value: totalSales, type: 'money', icon: 'dollar', variant: 'success' })}
          ${CIP.components.kpiCard({ label: 'Total Invoices', value: branches.reduce((s,b)=>s+b.invoices,0), type: 'num', icon: 'receipt' })}
          ${CIP.components.kpiCard({ label: 'Total Customers', value: branches.reduce((s,b)=>s+b.customers,0), type: 'num', icon: 'users' })}
        </div>
      </div>

      <!-- Comparison charts -->
      <div class="section">
        <div class="grid grid-12">
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.branch} Sales by Branch</div></div>
              <div class="chart-box"><canvas id="brSalesChart" style="height:280px"></canvas></div>
            </div>
          </div>
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.users} Customers by Branch</div></div>
              <div class="chart-box"><canvas id="brCustChart" style="height:280px"></canvas></div>
            </div>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="grid grid-12">
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.chart} Avg Invoice by Branch</div></div>
              <div class="chart-box"><canvas id="brAvgChart" style="height:240px"></canvas></div>
            </div>
          </div>
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.award} CLV by Branch</div></div>
              <div class="chart-box"><canvas id="brClvChart" style="height:240px"></canvas></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Monthly trend comparison -->
      <div class="section">
        <div class="glass-card">
          <div class="card-header"><div class="card-title">${I.trending} Monthly Revenue Trend — All Branches</div></div>
          <div class="chart-box"><canvas id="brTrendChart" style="height:320px"></canvas></div>
        </div>
      </div>

      <!-- Comparison table -->
      <div class="section">
        <div class="glass-card" style="padding:0;overflow:hidden">
          <div class="card-header" style="padding:16px 20px"><div class="card-title">${I.chart} Branch Comparison Table</div></div>
          <div id="brTable"></div>
        </div>
      </div>

      <!-- Per-branch sellers -->
      <div class="section">
        <div class="glass-card">
          <div class="card-header"><div class="card-title">${I.users} Top Pharmacists per Branch</div></div>
          <div class="grid grid-12" id="brSellers"></div>
        </div>
      </div>
    </div>
  `;

  const labels = branches.map(b => b.branch);
  const salesData = branches.map((b, i) => ({ label: b.branch, value: b.sales, color: P[i] }));
  CIP.charts.bar(container.querySelector('#brSalesChart'), salesData, { rotateLabels: true });
  CIP.charts.bar(container.querySelector('#brCustChart'), branches.map((b, i) => ({ label: b.branch, value: b.customers, color: P[i] })), { rotateLabels: true });
  CIP.charts.bar(container.querySelector('#brAvgChart'), branches.map((b, i) => ({ label: b.branch, value: b.avg_invoice, color: P[i] })), { rotateLabels: true });
  CIP.charts.bar(container.querySelector('#brClvChart'), branches.map((b, i) => ({ label: b.branch, value: b.clv, color: P[i] })), { rotateLabels: true });

  // Monthly trend multiline
  const allMonths = [...new Set(branches.flatMap(b => b.monthly_trend.map(m => m.month)))].sort();
  const series = branches.map((b, i) => ({
    name: b.branch, color: P[i],
    data: allMonths.map(m => {
      const found = b.monthly_trend.find(x => x.month === m);
      return { label: m, value: found ? found.sales : 0 };
    })
  }));
  CIP.charts.multiline(container.querySelector('#brTrendChart'), series, { labels: allMonths, area: false });

  // Comparison table
  const columns = [
    { key: 'branch', label: 'Branch', render: v => `<span class="ar-text font-bold">${U.escapeHtml(v)}</span>` },
    { key: 'sales', label: 'Sales', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
    { key: 'invoices', label: 'Invoices', type: 'numeric', align: 'right', render: v => U.fmtNum(v) },
    { key: 'customers', label: 'Customers', type: 'numeric', align: 'right', render: v => U.fmtNum(v) },
    { key: 'avg_invoice', label: 'Avg Invoice', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
    { key: 'repeat', label: 'Repeat', type: 'numeric', align: 'right', render: v => U.fmtNum(v) },
    { key: 'vip', label: 'VIP', type: 'numeric', align: 'right', render: v => U.fmtNum(v) },
    { key: 'one_time', label: 'One-Time', type: 'numeric', align: 'right', render: v => U.fmtNum(v) },
    { key: 'inactive', label: 'Inactive', type: 'numeric', align: 'right', render: v => `<span class="text-danger">${U.fmtNum(v)}</span>` },
    { key: 'clv', label: 'CLV', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
    { key: 'discount', label: 'Discount', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
  ];
  const tbl = CIP.table.create(container.querySelector('#brTable'), {
    columns, data: branches, pageSize: 50, defaultSort: 'sales', defaultDir: 'desc', exportName: 'branch-analytics',
  });
  tbl.render();

  // Top sellers per branch
  const sellersEl = container.querySelector('#brSellers');
  sellersEl.innerHTML = branches.map((b, i) => `
    <div class="col-4 mb-3">
      <div class="glass-card" style="padding:14px">
        <div class="font-bold mb-2 ar-text">${b.branch}</div>
        ${b.top_sellers.slice(0, 5).map(s => CIP.components.statRow(s.name, s.count + ' sales', { bar: s.count / b.top_sellers[0].count * 100 })).join('') || '<p class="text-muted">No data</p>'}
      </div>
    </div>
  `).join('');
};
