/* ============================================================
   pages/vip.js — VIP Customers
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.vip = function (container) {
  const U = CIP.utils;
  const S = CIP.store.state;
  const I = CIP.components.ICONS;
  const P = U.PALETTE;

  if (!S.loaded) { container.innerHTML = CIP.components.emptyState('Loading…'); return; }

  const data = S.customers.filter(c => c.is_vip);
  const totalSales = data.reduce((s, c) => s + c.total_sales, 0);
  const totalInvoices = data.reduce((s, c) => s + c.invoice_count, 0);
  const avgScore = data.length ? data.reduce((s, c) => s + c.customer_score, 0) / data.length : 0;
  const multiBranch = data.filter(c => c.branches.length > 1).length;

  container.innerHTML = `
    <div class="page">
      <div class="section">
        <div class="kpi-grid">
          ${CIP.components.kpiCard({ label: 'VIP Customers', value: data.length, type: 'num', icon: 'vip', variant: 'accent', meta: U.fmtPct(data.length / S.customers.length * 100) + ' of all' })}
          ${CIP.components.kpiCard({ label: 'VIP Revenue', value: totalSales, type: 'money', icon: 'dollar', variant: 'success', meta: U.fmtPct(totalSales / S.summary.total_sales * 100) + ' of total' })}
          ${CIP.components.kpiCard({ label: 'VIP Invoices', value: totalInvoices, type: 'num', icon: 'receipt' })}
          ${CIP.components.kpiCard({ label: 'Avg Customer Score', value: avgScore, type: 'num', icon: 'award', variant: 'success' })}
          ${CIP.components.kpiCard({ label: 'Multi-Branch VIPs', value: multiBranch, type: 'num', icon: 'branch', meta: 'cross-branch loyalty' })}
        </div>
      </div>

      <div class="section">
        <div class="grid grid-12">
          <div class="col-7">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.award} Top 15 VIP Customers</div></div>
              <div class="chart-box"><canvas id="vipTopChart" style="height:380px"></canvas></div>
            </div>
          </div>
          <div class="col-5">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.branch} VIP by Branch</div></div>
              <div class="chart-box"><canvas id="vipBranchChart" style="height:200px"></canvas></div>
            </div>
            <div class="glass-card mt-4">
              <div class="card-header"><div class="card-title">${I.target} VIP Segments</div></div>
              <div class="chart-box"><canvas id="vipSegChart" style="height:180px"></canvas></div>
            </div>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="filter-bar">
          <div class="input-group" style="min-width:260px">
            <input type="text" class="input" id="vipSearch" placeholder="Search VIP customers…" style="padding-left:32px">
          </div>
          <select class="select" id="vipBranch">
            <option value="">All Branches</option>
            ${S.branches.map(b => `<option value="${b.branch}">${b.branch}</option>`).join('')}
          </select>
          <select class="select" id="vipSort">
            <option value="salesDesc">Sort: Highest Sales</option>
            <option value="invoicesDesc">Sort: Highest Invoices</option>
            <option value="avgDesc">Sort: Highest Avg Invoice</option>
            <option value="valueDesc">Sort: Highest CLV</option>
            <option value="scoreDesc">Sort: Highest Score</option>
            <option value="latestPurchase">Sort: Latest Purchase</option>
            <option value="nameAsc">Sort: Name A-Z</option>
          </select>
        </div>
        <div id="vipTable"></div>
      </div>

      <div class="glass-card" style="border-left:3px solid var(--accent)">
        <div class="card-title">${I.lightbulb} <span style="font-size:0.85rem">VIP Strategy</span></div>
        <p class="text-muted" style="font-size:0.82rem;margin-top:8px">${data.length} VIP customers generate ${U.fmtPct(totalSales / S.summary.total_sales * 100)} of total revenue. These are your most valuable relationships — prioritize personalized service, exclusive offers, and proactive retention to protect this revenue stream.</p>
      </div>
    </div>
  `;

  // Top VIP chart
  const topData = data.slice(0, 15).map(c => ({ label: c.name, value: c.total_sales }));
  CIP.charts.hbar(container.querySelector('#vipTopChart'), topData, { labelWidth: 130 });

  // Branch distribution
  const bCounts = {};
  data.forEach(c => c.branches.forEach(b => bCounts[b] = (bCounts[b] || 0) + 1));
  CIP.charts.bar(container.querySelector('#vipBranchChart'), Object.entries(bCounts).map(([b, v], i) => ({ label: b, value: v, color: P[i] })), { rotateLabels: true });

  // Segments
  const segCounts = {};
  data.forEach(c => segCounts[c.segment] = (segCounts[c.segment] || 0) + 1);
  CIP.charts.donut(container.querySelector('#vipSegChart'), Object.entries(segCounts).map(([s, v], i) => ({ label: s, value: v, color: P[i] })), { centerLabel: data.length.toString(), centerSub: 'VIPs' });

  // Table
  const columns = [
    { key: 'rank', label: '#', align: 'center', sortable: false, render: (v, r) => {
      const idx = data.indexOf(r); return idx < 3 ? `<span class="badge badge-accent">${idx + 1}</span>` : (idx + 1);
    }},
    { key: 'name', label: 'Customer', clickable: true, render: v => `<span class="ar-text clickable">${U.escapeHtml(v)}</span>` },
    { key: 'phone', label: 'Phone', render: v => v ? `<span class="font-mono">${v}</span>` : '—' },
    { key: 'branches', label: 'Branch', render: v => v.map(b => `<span class="badge badge-muted">${b}</span>`).join(' ') },
    { key: 'invoice_count', label: 'Invoices', type: 'numeric', align: 'right', render: v => U.fmtNum(v) },
    { key: 'total_sales', label: 'Total Sales', type: 'numeric', align: 'right', render: v => `<span class="font-bold text-success">${U.fmtMoney(v)}</span>` },
    { key: 'avg_invoice', label: 'Avg Invoice', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
    { key: 'clv', label: 'CLV', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
    { key: 'customer_score', label: 'Score', type: 'numeric', align: 'center', render: v => `<span class="badge" style="background:${U.scoreColor(v)}22;color:${U.scoreColor(v)}">${v}</span>` },
    { key: 'segment', label: 'Segment', render: v => U.segmentBadge(v) },
    { key: 'last_purchase', label: 'Last Purchase', type: 'date', render: v => U.fmtDate(v) },
  ];
  const tbl = CIP.table.create(container.querySelector('#vipTable'), {
    columns, data, pageSize: 50, defaultSort: 'total_sales', defaultDir: 'desc', exportName: 'vip-customers',
    rowClick: id => CIP.router.navigate('/customer', { id }),
    onCellClick: (key, row) => { if (key === 'name') CIP.router.navigate('/customer', { id: row.id }); },
  });
  tbl.render();

  const search = document.getElementById('vipSearch');
  const branchF = document.getElementById('vipBranch');
  const sortF = document.getElementById('vipSort');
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
