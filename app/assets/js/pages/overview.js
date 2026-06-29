/* ============================================================
   pages/overview.js — Executive Overview
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.overview = function (container) {
  const U = CIP.utils;
  const s = CIP.store.state.summary;
  const I = CIP.components.ICONS;
  const P = CIP.utils.PALETTE;

  if (!s) { container.innerHTML = CIP.components.emptyState('Loading…'); return; }

  container.innerHTML = `
    <div class="page">
      <!-- KPI Row 1 -->
      <div class="section">
        <div class="kpi-grid">
          ${CIP.components.kpiCard({ label: 'Total Sales', value: s.total_sales, type: 'money', icon: 'dollar', variant: 'success', meta: s.total_invoices.toLocaleString() + ' invoices' })}
          ${CIP.components.kpiCard({ label: 'Total Customers', value: s.total_customers, type: 'num', icon: 'users', meta: 'across 5 branches' })}
          ${CIP.components.kpiCard({ label: 'Active Customers', value: s.active_customers, type: 'num', icon: 'check', variant: 'success', meta: U.fmtPct(s.active_customers / s.total_customers * 100) + ' of total' })}
          ${CIP.components.kpiCard({ label: 'Avg Invoice', value: s.avg_invoice, type: 'money', icon: 'receipt', variant: 'accent', meta: 'per transaction' })}
          ${CIP.components.kpiCard({ label: 'Avg Customer Value', value: s.avg_customer_value, type: 'money', icon: 'trending', meta: 'per customer' })}
          ${CIP.components.kpiCard({ label: 'Customer Lifetime Value', value: s.total_clv, type: 'money', icon: 'award', variant: 'accent', meta: 'projected total' })}
          ${CIP.components.kpiCard({ label: 'Retention Rate', value: s.retention_rate, type: 'pct', icon: 'refresh', variant: 'success', meta: s.repeat_customers + ' repeat customers' })}
          ${CIP.components.kpiCard({ label: 'Churn Rate', value: s.churn_rate, type: 'pct', icon: 'alert', variant: 'danger', meta: s.inactive_customers + ' inactive' })}
        </div>
      </div>

      <!-- Customer Segments KPI Row 2 -->
      <div class="section">
        <div class="kpi-grid">
          ${CIP.components.kpiCard({ label: 'Repeat Customers', value: s.repeat_customers, type: 'num', icon: 'refresh', meta: U.fmtPct(s.retention_rate) })}
          ${CIP.components.kpiCard({ label: 'One-Time Customers', value: s.one_time_customers, type: 'num', icon: 'oneTime', meta: U.fmtPct(s.one_time_customers / s.total_customers * 100) })}
          ${CIP.components.kpiCard({ label: 'VIP Customers', value: s.vip_customers, type: 'num', icon: 'vip', variant: 'accent', meta: 'high value' })}
          ${CIP.components.kpiCard({ label: 'Inactive Customers', value: s.inactive_customers, type: 'num', icon: 'inactive', variant: 'danger' })}
        </div>
      </div>

      <!-- Revenue Trend -->
      <div class="section">
        <div class="grid grid-12">
          <div class="col-8">
            <div class="glass-card">
              <div class="card-header">
                <div class="card-title">${I.trending} Revenue Trend (Monthly)</div>
                <div class="card-subtitle">${s.monthly_trend.length} months</div>
              </div>
              <div class="chart-box"><canvas id="ovRevenueChart" style="height:280px"></canvas></div>
            </div>
          </div>
          <div class="col-4">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.chart} Revenue Distribution</div></div>
              <div class="chart-box"><canvas id="ovDonutChart" style="height:280px"></canvas></div>
              <div class="chart-legend" id="ovDonutLegend"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Trend tabs -->
      <div class="section">
        <div class="glass-card">
          <div class="card-header">
            <div class="card-title">${I.chart} Revenue Trends</div>
            <div class="tabs" style="border:none;margin:0" id="ovTrendTabs">
              <button class="tab active" data-trend="monthly">Monthly</button>
              <button class="tab" data-trend="weekly">Weekly</button>
              <button class="tab" data-trend="daily">Daily</button>
            </div>
          </div>
          <div class="chart-box"><canvas id="ovTrendChart" style="height:300px"></canvas></div>
        </div>
      </div>

      <!-- Branch + Segments -->
      <div class="section">
        <div class="grid grid-12">
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.branch} Branch Comparison</div></div>
              <div class="chart-box"><canvas id="ovBranchChart" style="height:280px"></canvas></div>
            </div>
          </div>
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.target} Customer Segments (RFM)</div></div>
              <div class="chart-box"><canvas id="ovSegmentChart" style="height:280px"></canvas></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Top Customers + Spending Buckets -->
      <div class="section">
        <div class="grid grid-12">
          <div class="col-7">
            <div class="glass-card">
              <div class="card-header">
                <div class="card-title">${I.award} Top 15 Customers</div>
                <button class="btn btn-sm" onclick="CIP.router.navigate('/customers')">View All</button>
              </div>
              <div class="chart-box"><canvas id="ovTopCustomers" style="height:380px"></canvas></div>
            </div>
          </div>
          <div class="col-5">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.chart} Spending Buckets</div></div>
              <div class="chart-box"><canvas id="ovBucketsChart" style="height:180px"></canvas></div>
              <div class="chart-legend" id="ovBucketsLegend"></div>
            </div>
            <div class="glass-card mt-4">
              <div class="card-header"><div class="card-title">${I.target} ABC Analysis</div></div>
              <div id="ovAbc"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Heatmaps -->
      <div class="section">
        <div class="grid grid-12">
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.calendar} Sales by Day of Week</div></div>
              <div class="chart-box"><canvas id="ovDowChart" style="height:240px"></canvas></div>
            </div>
          </div>
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.clock} Sales by Hour</div></div>
              <div class="chart-box"><canvas id="ovHourChart" style="height:240px"></canvas></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Data note -->
      <div class="glass-card" style="border-left:3px solid var(--accent)">
        <div class="card-title">${I.alert} <span style="font-size:0.85rem">Data Availability Note</span></div>
        <p class="text-muted" style="font-size:0.82rem;margin-top:8px">${U.escapeHtml(s.data_note)}</p>
      </div>
    </div>
  `;

  // Animate counters
  CIP.components.animateCounters(container);

  // Revenue trend (monthly) - main
  const monthlyData = s.monthly_trend.map(m => ({ label: m.month, value: m.sales }));
  CIP.charts.line(container.querySelector('#ovRevenueChart'), monthlyData, { color: P[0] });

  // Donut - revenue by branch
  const branchData = s.branches.map((b, i) => ({ label: b.branch, value: b.sales, color: P[i] }));
  CIP.charts.donut(container.querySelector('#ovDonutChart'), branchData, {
    centerLabel: U.fmtMoney(s.total_sales), centerSub: 'Total'
  });
  container.querySelector('#ovDonutLegend').innerHTML = branchData.map((b, i) =>
    `<div class="chart-legend-item"><span class="chart-legend-dot" style="background:${P[i]}"></span>${U.escapeHtml(b.label)} (${U.fmtMoney(b.value)})</div>`
  ).join('');

  // Trend tabs
  let currentTrend = 'monthly';
  function drawTrend() {
    const canvas = container.querySelector('#ovTrendChart');
    let data;
    if (currentTrend === 'monthly') data = s.monthly_trend.map(m => ({ label: m.month, value: m.sales }));
    else if (currentTrend === 'weekly') data = s.weekly_trend.map(w => ({ label: w.week, value: w.sales }));
    else data = s.daily_trend.map(d => ({ label: d.date.substring(5), value: d.sales }));
    CIP.charts.line(canvas, data, { color: P[0] });
  }
  drawTrend();
  container.querySelector('#ovTrendTabs').addEventListener('click', function (e) {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    container.querySelectorAll('#ovTrendTabs .tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    currentTrend = tab.dataset.trend;
    drawTrend();
  });

  // Branch comparison bar
  CIP.charts.bar(container.querySelector('#ovBranchChart'), branchData, { rotateLabels: true });

  // Segments donut
  const segData = s.segments.map((seg, i) => ({ label: seg.segment, value: seg.count, color: P[i] }));
  CIP.charts.donut(container.querySelector('#ovSegmentChart'), segData, {
    centerLabel: s.total_customers.toLocaleString(), centerSub: 'Customers'
  });

  // Top customers horizontal bar
  const topData = s.top_customers.map(c => ({ label: c.name, value: c.sales }));
  CIP.charts.hbar(container.querySelector('#ovTopCustomers'), topData, { labelWidth: 180 });

  // Spending buckets
  const bucketData = s.spending_buckets.map((b, i) => ({ label: b.bucket, value: b.count, color: P[i] }));
  CIP.charts.bar(container.querySelector('#ovBucketsChart'), bucketData);
  container.querySelector('#ovBucketsLegend').innerHTML = bucketData.map((b, i) =>
    `<div class="chart-legend-item"><span class="chart-legend-dot" style="background:${P[i]}"></span>${b.label}: ${b.value}</div>`
  ).join('');

  // ABC analysis
  const abcHtml = s.abc_summary.map(a => {
    const gradeColor = a.grade === 'A' ? 'var(--success)' : a.grade === 'B' ? 'var(--warning)' : 'var(--danger)';
    return `<div class="stat-row">
      <span class="stat-label">Grade ${a.grade}</span>
      <span class="badge" style="background:${gradeColor}22;color:${gradeColor}">${a.count} customers</span>
      <span class="stat-value">${U.fmtMoney(a.revenue)}</span>
    </div>`;
  }).join('');
  container.querySelector('#ovAbc').innerHTML = abcHtml +
    `<p class="text-muted mt-2" style="font-size:0.72rem">Grade A = top 70% revenue · B = next 20% · C = bottom 10%</p>`;

  // Day of week — horizontal bar chart (clearer than heatmap, Arabic day names readable)
  const dowData = s.heatmap_dow.map((d, i) => ({ label: d.day, value: d.sales, color: P[i] }));
  CIP.charts.hbar(container.querySelector('#ovDowChart'), dowData);

  // Hour chart — vertical bar with sparse x-axis labels (every 3 hours) to avoid overlap
  const hourData = s.heatmap_hour.map(h => ({ label: h.hour + 'h', value: h.sales }));
  CIP.charts.bar(container.querySelector('#ovHourChart'), hourData, { sparseLabels: true });
};
