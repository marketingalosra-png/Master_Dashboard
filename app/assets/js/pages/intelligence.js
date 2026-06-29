/* ============================================================
   pages/intelligence.js — Customer Intelligence
   RFM · CLV · Churn · Segmentation · Cohort
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.intelligence = function (container) {
  const U = CIP.utils;
  const S = CIP.store.state;
  const I = CIP.components.ICONS;
  const P = U.PALETTE;
  const s = S.summary;
  const custs = S.customers;

  if (!s) { container.innerHTML = CIP.components.emptyState('Loading…'); return; }

  // Compute RFM matrix counts
  const rfmMatrix = {};
  for (let r = 1; r <= 5; r++) for (let f = 1; f <= 5; f++) rfmMatrix[r + '' + f] = { count: 0, sales: 0 };
  custs.forEach(c => {
    const k = c.r_score + '' + c.f_score;
    if (rfmMatrix[k]) { rfmMatrix[k].count++; rfmMatrix[k].sales += c.total_sales; }
  });

  // CLV distribution
  const clvBuckets = { '0-500': 0, '500-2K': 0, '2K-5K': 0, '5K-10K': 0, '10K+': 0 };
  custs.forEach(c => {
    const v = c.clv;
    if (v < 500) clvBuckets['0-500']++;
    else if (v < 2000) clvBuckets['500-2K']++;
    else if (v < 5000) clvBuckets['2K-5K']++;
    else if (v < 10000) clvBuckets['5K-10K']++;
    else clvBuckets['10K+']++;
  });

  // Retention by cohort (first purchase month)
  const cohorts = {};
  custs.forEach(c => {
    if (!c.first_purchase) return;
    const m = c.first_purchase.substring(0, 7);
    if (!cohorts[m]) cohorts[m] = { customers: 0, repeat: 0, sales: 0 };
    cohorts[m].customers++;
    if (c.is_repeat) cohorts[m].repeat++;
    cohorts[m].sales += c.total_sales;
  });

  container.innerHTML = `
    <div class="page">
      <div class="section">
        <div class="kpi-grid">
          ${CIP.components.kpiCard({ label: 'Total CLV', value: s.total_clv, type: 'money', icon: 'award', variant: 'accent' })}
          ${CIP.components.kpiCard({ label: 'Avg CLV / Customer', value: s.total_clv / s.total_customers, type: 'money', icon: 'trending' })}
          ${CIP.components.kpiCard({ label: 'Retention Rate', value: s.retention_rate, type: 'pct', icon: 'refresh', variant: 'success' })}
          ${CIP.components.kpiCard({ label: 'Churn Rate', value: s.churn_rate, type: 'pct', icon: 'alert', variant: 'danger' })}
          ${CIP.components.kpiCard({ label: 'Top 10% Revenue', value: s.top10_pct, type: 'pct', icon: 'award', variant: 'accent', meta: U.fmtMoney(s.top10_revenue) })}
        </div>
      </div>

      <!-- RFM Matrix -->
      <div class="section">
        <div class="grid grid-12">
          <div class="col-7">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.target} RFM Matrix (Recency × Frequency)</div><div class="card-subtitle">Cell = customer count</div></div>
              <div id="ciRfmMatrix"></div>
            </div>
          </div>
          <div class="col-5">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.chart} Segment Distribution</div></div>
              <div class="chart-box"><canvas id="ciSegChart" style="height:240px"></canvas></div>
              <div class="chart-legend" id="ciSegLegend"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- CLV + Churn -->
      <div class="section">
        <div class="grid grid-12">
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.award} CLV Distribution</div></div>
              <div class="chart-box"><canvas id="ciClvChart" style="height:240px"></canvas></div>
            </div>
          </div>
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.alert} Churn Risk Distribution</div></div>
              <div class="chart-box"><canvas id="ciChurnChart" style="height:240px"></canvas></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Segment Revenue -->
      <div class="section">
        <div class="glass-card">
          <div class="card-header"><div class="card-title">${I.dollar} Revenue Contribution by Segment</div></div>
          <div class="chart-box"><canvas id="ciSegRevChart" style="height:280px"></canvas></div>
        </div>
      </div>

      <!-- Cohort Retention -->
      <div class="section">
        <div class="glass-card">
          <div class="card-header"><div class="card-title">${I.calendar} Cohort Retention (by first purchase month)</div></div>
          <div id="ciCohort"></div>
        </div>
      </div>

      <!-- Segment Strategy table -->
      <div class="section">
        <div class="glass-card" style="padding:0;overflow:hidden">
          <div class="card-header" style="padding:16px 20px"><div class="card-title">${I.lightbulb} Segment Strategy Guide</div></div>
          <div id="ciStratTable"></div>
        </div>
      </div>

      <!-- Revenue concentration -->
      <div class="section">
        <div class="glass-card" style="border-left:3px solid var(--accent)">
          <div class="card-title">${I.trending} <span style="font-size:0.85rem">Revenue Concentration (Pareto)</span></div>
          <p class="text-muted mt-2" style="font-size:0.82rem">Top 10 customers = ${U.fmtPct(s.top10_pct)} of revenue (${U.fmtMoney(s.top10_revenue)}). Top 20 = ${U.fmtMoney(s.top20_revenue)}. Top 50 = ${U.fmtMoney(s.top50_revenue)}. This confirms a strong Pareto distribution — a small group of customers drives the majority of revenue.</p>
        </div>
      </div>
    </div>
  `;

  // RFM Matrix heatmap
  const rfmEl = container.querySelector('#ciRfmMatrix');
  let rfmHtml = '<div style="display:grid;grid-template-columns:40px repeat(5,1fr);gap:3px;font-size:0.75rem">';
  rfmHtml += '<div></div>';
  for (let f = 5; f >= 1; f--) rfmHtml += `<div class="text-center text-muted" style="font-size:0.68rem;padding:4px">F=${f}</div>`;
  const maxCount = Math.max(...Object.values(rfmMatrix).map(v => v.count), 1);
  for (let r = 5; r >= 1; r--) {
    rfmHtml += `<div class="text-muted text-center" style="display:flex;align-items:center;justify-content:center;font-size:0.68rem">R=${r}</div>`;
    for (let f = 5; f >= 1; f--) {
      const cell = rfmMatrix[r + '' + f];
      const intensity = cell.count / maxCount;
      const baseColor = P[0];
      const bg = baseColor + Math.round(intensity * 220 + 30).toString(16).padStart(2, '0');
      rfmHtml += `<div class="heatmap-cell" style="background:${bg};min-height:40px;flex-direction:column" title="${cell.count} customers · ${U.fmtMoney(cell.sales)}">
        <div style="font-weight:800;color:${intensity > 0.4 ? '#fff' : 'var(--text)'}">${cell.count}</div>
        <div style="font-size:0.6rem;color:${intensity > 0.4 ? 'rgba(255,255,255,0.8)' : 'var(--text-muted)'}">${U.fmtMoney(cell.sales)}</div>
      </div>`;
    }
  }
  rfmHtml += '</div>';
  rfmHtml += '<p class="text-muted mt-2" style="font-size:0.72rem">R = Recency (5=recent), F = Frequency (5=frequent). Top-right = best customers (Champions).</p>';
  rfmEl.innerHTML = rfmHtml;

  // Segments donut
  const segData = s.segments.map((seg, i) => ({ label: seg.segment, value: seg.count, color: P[i] }));
  CIP.charts.donut(container.querySelector('#ciSegChart'), segData, { centerLabel: s.total_customers.toString(), centerSub: 'Customers' });
  container.querySelector('#ciSegLegend').innerHTML = segData.map((d, i) =>
    `<div class="chart-legend-item"><span class="chart-legend-dot" style="background:${P[i]}"></span>${U.escapeHtml(d.label)} (${d.value})</div>`
  ).join('');

  // CLV distribution
  CIP.charts.bar(container.querySelector('#ciClvChart'), Object.entries(clvBuckets).map(([b, v], i) => ({ label: b, value: v, color: P[i] })));

  // Churn distribution
  const churnBuckets = { '0-20 (Safe)': 0, '20-40 (Low)': 0, '40-60 (Medium)': 0, '60-80 (High)': 0, '80-100 (Critical)': 0 };
  custs.forEach(c => {
    const v = c.churn_score;
    if (v < 20) churnBuckets['0-20 (Safe)']++;
    else if (v < 40) churnBuckets['20-40 (Low)']++;
    else if (v < 60) churnBuckets['40-60 (Medium)']++;
    else if (v < 80) churnBuckets['60-80 (High)']++;
    else churnBuckets['80-100 (Critical)']++;
  });
  const churnColors = [P[4], P[1], P[5], P[6], P[7]];
  CIP.charts.bar(container.querySelector('#ciChurnChart'), Object.entries(churnBuckets).map(([b, v], i) => ({ label: b, value: v, color: churnColors[i] })));

  // Segment revenue
  CIP.charts.bar(container.querySelector('#ciSegRevChart'), s.segments.map((seg, i) => ({ label: seg.segment, value: seg.sales, color: P[i] })), { rotateLabels: true });

  // Cohort table
  const cohortEl = container.querySelector('#ciCohort');
  const cohortMonths = Object.keys(cohorts).sort();
  cohortEl.innerHTML = `<div style="overflow-x:auto"><table class="data-table"><thead><tr>
    <th>First Purchase</th><th>Customers</th><th>Repeat</th><th>Retention</th><th>Total Sales</th><th>Avg/Customer</th>
  </tr></thead><tbody>
  ${cohortMonths.map(m => {
    const c = cohorts[m];
    const ret = c.customers ? (c.repeat / c.customers * 100) : 0;
    return `<tr>
      <td class="font-bold">${m}</td>
      <td class="numeric">${U.fmtNum(c.customers)}</td>
      <td class="numeric">${U.fmtNum(c.repeat)}</td>
      <td class="numeric"><span class="badge" style="background:${ret >= 50 ? 'var(--success)' : 'var(--warning)'}22;color:${ret >= 50 ? 'var(--success)' : 'var(--warning)'}">${U.fmtPct(ret)}</span></td>
      <td class="numeric">${U.fmtMoney(c.sales)}</td>
      <td class="numeric">${U.fmtMoney(c.sales / c.customers)}</td>
    </tr>`;
  }).join('')}
  </tbody></table></div>`;

  // Strategy table
  const strategies = [
    { segment: 'Champions', desc: 'Best customers — recent, frequent, high spend', action: 'Reward, exclusive offers, early access', color: P[0] },
    { segment: 'Loyal', desc: 'Consistent repeat customers', action: 'Loyalty program, upsell premium products', color: P[4] },
    { segment: 'Potential Loyalists', desc: 'Recent, above-average spend', action: 'Nurture with onboarding, build habits', color: P[1] },
    { segment: 'New Customers', desc: 'Recent first purchase', action: 'Welcome series, educate on offerings', color: P[6] },
    { segment: 'Promising', desc: 'Few purchases but recent', action: 'Incentivize second purchase', color: P[3] },
    { segment: 'Need Attention', desc: 'Below-average recency & frequency', action: 'Reactivate with targeted promotions', color: P[5] },
    { segment: 'At Risk', desc: 'Used to buy, haven\'t recently', action: 'Win-back campaign, special discounts', color: P[7] },
    { segment: 'Lost', desc: 'Lowest recency & frequency', action: 'Aggressive re-engagement or let go', color: '#94a3b8' },
  ];
  const stratColumns = [
    { key: 'segment', label: 'Segment', render: v => `<span class="badge" style="background:${strategies.find(s=>s.segment===v)?.color || P[0]}22;color:${strategies.find(s=>s.segment===v)?.color || P[0]}">${v}</span>` },
    { key: 'desc', label: 'Description', render: v => `<span class="text-muted">${U.escapeHtml(v)}</span>` },
    { key: 'action', label: 'Recommended Action', render: v => U.escapeHtml(v) },
    { key: 'count', label: 'Customers', align: 'right', render: v => U.fmtNum(v) },
  ];
  const stratData = strategies.map(st => {
    const seg = s.segments.find(x => x.segment === st.segment);
    return { segment: st.segment, desc: st.desc, action: st.action, count: seg ? seg.count : 0 };
  });
  const stratTbl = CIP.table.create(container.querySelector('#ciStratTable'), { columns: stratColumns, data: stratData, pageSize: 50, exportName: 'segment-strategy' });
  stratTbl.render();
};
