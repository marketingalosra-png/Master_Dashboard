/* ============================================================
   pages/customer-details.js — Customer Details Dashboard
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.customerDetails = function (container, params) {
  const U = CIP.utils;
  const S = CIP.store.state;
  const I = CIP.components.ICONS;
  const P = U.PALETTE;

  if (!S.loaded) { container.innerHTML = CIP.components.emptyState('Loading…'); return; }

  const c = CIP.store.getCustomer(params.id);
  if (!c) {
    container.innerHTML = `<div class="page">
      <div class="empty-state"><p>Customer not found</p>
      <button class="btn mt-3" onclick="CIP.router.navigate('/customers')">${I.arrowLeft} Back to Customers</button></div>
    </div>`;
    return;
  }

  const invoices = CIP.store.getInvoicesForCustomer(c.id).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  container.innerHTML = `
    <div class="page">
      <div class="flex items-center gap-3 mb-4">
        <button class="btn btn-sm" onclick="history.back()">${I.arrowLeft} Back</button>
        <div class="flex items-center gap-3" style="flex:1">
          <div class="avatar" style="width:48px;height:48px;font-size:1rem">${U.initials(c.name)}</div>
          <div>
            <h1 class="ar-text" style="font-size:1.3rem;font-weight:800;margin:0">${U.escapeHtml(c.name)}</h1>
            <div class="text-muted" style="font-size:0.82rem">${c.id} · ${c.phone || 'No phone'} · ${c.branches.join(', ')}</div>
          </div>
        </div>
        <div class="flex gap-2">
          ${c.is_vip ? '<span class="badge badge-accent">VIP</span>' : ''}
          ${c.is_repeat ? '<span class="badge badge-success">Repeat</span>' : '<span class="badge badge-muted">One-Time</span>'}
          ${c.is_inactive ? '<span class="badge badge-danger">Inactive</span>' : ''}
          ${U.segmentBadge(c.segment)}
        </div>
      </div>

      <!-- KPI Cards -->
      <div class="section">
        <div class="kpi-grid">
          ${CIP.components.kpiCard({ label: 'Total Sales', value: c.total_sales, type: 'money', icon: 'dollar', variant: 'success' })}
          ${CIP.components.kpiCard({ label: 'Invoices', value: c.invoice_count, type: 'num', icon: 'receipt' })}
          ${CIP.components.kpiCard({ label: 'Avg Invoice', value: c.avg_invoice, type: 'money', icon: 'chart', variant: 'accent' })}
          ${CIP.components.kpiCard({ label: 'Max Invoice', value: c.max_invoice, type: 'money', icon: 'trending' })}
          ${CIP.components.kpiCard({ label: 'Min Invoice', value: c.min_invoice, type: 'money', icon: 'chart' })}
          ${CIP.components.kpiCard({ label: 'Total Paid', value: c.total_paid, type: 'money', icon: 'check', variant: 'success' })}
          ${CIP.components.kpiCard({ label: 'Total Discount', value: c.total_discount, type: 'money', icon: 'receipt', variant: 'accent' })}
          ${CIP.components.kpiCard({ label: 'CLV', value: c.clv, type: 'money', icon: 'award', variant: 'accent' })}
        </div>
      </div>

      <!-- RFM + Scores -->
      <div class="section">
        <div class="grid grid-12">
          <div class="col-4">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.target} RFM Analysis</div></div>
              <div class="flex justify-between mb-2">
                <div class="text-center" style="flex:1">
                  <div class="text-muted" style="font-size:0.7rem">RECENCY</div>
                  <div style="font-size:1.8rem;font-weight:800;color:${U.scoreColor(c.r_score*20)}">${c.r_score}</div>
                  <div class="text-muted" style="font-size:0.72rem">${c.days_since_last != null ? c.days_since_last + ' days' : '—'}</div>
                </div>
                <div class="text-center" style="flex:1">
                  <div class="text-muted" style="font-size:0.7rem">FREQUENCY</div>
                  <div style="font-size:1.8rem;font-weight:800;color:${U.scoreColor(c.f_score*20)}">${c.f_score}</div>
                  <div class="text-muted" style="font-size:0.72rem">${c.invoice_count} invoices</div>
                </div>
                <div class="text-center" style="flex:1">
                  <div class="text-muted" style="font-size:0.7rem">MONETARY</div>
                  <div style="font-size:1.8rem;font-weight:800;color:${U.scoreColor(c.m_score*20)}">${c.m_score}</div>
                  <div class="text-muted" style="font-size:0.72rem">${U.fmtMoney(c.total_sales)}</div>
                </div>
              </div>
              <div class="divider"></div>
              <div class="text-center">
                <div class="text-muted" style="font-size:0.7rem">RFM SCORE</div>
                <div style="font-size:1.4rem;font-weight:800;color:var(--primary)" class="font-mono">${c.rfm_score}</div>
              </div>
            </div>
          </div>
          <div class="col-4">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.award} Customer Score</div></div>
              <div class="chart-box"><canvas id="cdGaugeScore" style="height:160px"></canvas></div>
            </div>
          </div>
          <div class="col-4">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.alert} Churn Risk</div></div>
              <div class="chart-box"><canvas id="cdGaugeChurn" style="height:160px"></canvas></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Summary stats -->
      <div class="section">
        <div class="grid grid-12">
          <div class="col-4">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.receipt} Purchase Summary</div></div>
              ${CIP.components.statRow('First Purchase', U.fmtDate(c.first_purchase))}
              ${CIP.components.statRow('Last Purchase', U.fmtDate(c.last_purchase))}
              ${CIP.components.statRow('Days Since Last', c.days_since_last != null ? U.relativeDays(c.days_since_last) : '—')}
              ${CIP.components.statRow('Avg Purchase Interval', c.avg_purchase_interval ? c.avg_purchase_interval + ' days' : '—')}
              ${CIP.components.statRow('Active Months', c.active_months)}
              ${CIP.components.statRow('Monthly Spending', U.fmtMoney(c.monthly_spending))}
            </div>
          </div>
          <div class="col-4">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.branch} Branch Usage</div></div>
              ${c.branch_usage.length > 0 ? c.branch_usage.map(b =>
                CIP.components.statRow(b.branch, b.count + ' invoices', { bar: b.count / Math.max(...c.branch_usage.map(x=>x.count)) * 100, barCls: ' success' })
              ).join('') : '<p class="text-muted">No data</p>'}
            </div>
          </div>
          <div class="col-4">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.users} Top Pharmacists</div></div>
              ${c.top_sellers.length > 0 ? c.top_sellers.map(s =>
                CIP.components.statRow(s.name, s.count + ' sales', { bar: s.count / c.top_sellers[0].count * 100 })
              ).join('') : '<p class="text-muted">No data</p>'}
            </div>
          </div>
        </div>
      </div>

      <!-- Monthly spending trend -->
      <div class="section">
        <div class="glass-card">
          <div class="card-header"><div class="card-title">${I.trending} Monthly Spending Trend</div></div>
          <div class="chart-box"><canvas id="cdMonthlyChart" style="height:260px"></canvas></div>
        </div>
      </div>

      <!-- Insights + Recommendations -->
      <div class="section">
        <div class="grid grid-12">
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.lightbulb} Customer Insights</div></div>
              ${CIP.components.insightList(c.insights)}
            </div>
          </div>
          <div class="col-6">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.target} AI Recommendations</div></div>
              ${CIP.components.insightList(c.recommendations, 'rec')}
            </div>
          </div>
        </div>
      </div>

      <!-- Purchase Timeline -->
      <div class="section">
        <div class="glass-card">
          <div class="card-header"><div class="card-title">${I.calendar} Purchase Timeline (Recent)</div></div>
          <div class="timeline" id="cdTimeline"></div>
        </div>
      </div>

      <!-- Invoice History -->
      <div class="section">
        <div class="glass-card" style="padding:0;overflow:hidden">
          <div class="card-header" style="padding:16px 20px">
            <div class="card-title">${I.receipt} Invoice History</div>
            <span class="text-muted" style="font-size:0.78rem">${invoices.length} invoices</span>
          </div>
          <div id="cdInvoiceTable"></div>
        </div>
      </div>
    </div>
  `;

  // Gauges
  CIP.charts.gauge(container.querySelector('#cdGaugeScore'), c.customer_score, { label: 'Customer Score' });
  CIP.charts.gauge(container.querySelector('#cdGaugeChurn'), c.churn_score, { label: 'Churn Risk' });

  // Monthly trend
  if (c.monthly_trend.length > 0) {
    const mData = c.monthly_trend.map(m => ({ label: m.month, value: m.sales }));
    CIP.charts.line(container.querySelector('#cdMonthlyChart'), mData, { color: P[0] });
  } else {
    container.querySelector('#cdMonthlyChart').parentElement.innerHTML = CIP.components.emptyState('No monthly data');
  }

  // Timeline
  const timelineEl = container.querySelector('#cdTimeline');
  const recent = invoices.slice(0, 12);
  timelineEl.innerHTML = recent.map(inv => `
    <div class="timeline-item">
      <div class="timeline-date">${U.fmtDate(inv.date)}</div>
      <div class="timeline-title">${U.fmtMoney(inv.total)} · ${inv.branch}</div>
      <div class="timeline-desc">Invoice #${inv.sale_code}${inv.seller ? ' · Pharmacist: ' + U.escapeHtml(inv.seller) : ''}${inv.discount > 0 ? ' · Discount: ' + U.fmtMoney(inv.discount) : ''}</div>
    </div>
  `).join('') || '<p class="text-muted">No invoices</p>';

  // Invoice table
  const invColumns = [
    { key: 'sale_code', label: 'Invoice #', render: v => `<span class="font-mono">${v}</span>` },
    { key: 'date', label: 'Date', type: 'date', render: v => U.fmtDate(v) },
    { key: 'branch', label: 'Branch', render: v => `<span class="badge badge-muted">${v}</span>` },
    { key: 'total', label: 'Total', type: 'numeric', align: 'right', render: v => U.fmtMoney(v) },
    { key: 'discount', label: 'Discount', type: 'numeric', align: 'right', render: v => v > 0 ? U.fmtMoney(v) : '—' },
    { key: 'paid', label: 'Paid', type: 'numeric', align: 'right', render: v => `<span class="text-success">${U.fmtMoney(v)}</span>` },
    { key: 'remaining', label: 'Remaining', type: 'numeric', align: 'right', render: v => v > 0 ? `<span class="text-danger">${U.fmtMoney(v)}</span>` : '—' },
    { key: 'seller', label: 'Pharmacist', render: v => v ? `<span class="ar-text">${U.escapeHtml(v)}</span>` : '—' },
  ];
  const invTbl = CIP.table.create(container.querySelector('#cdInvoiceTable'), {
    columns: invColumns,
    data: invoices,
    pageSize: 20,
    defaultSort: 'date',
    defaultDir: 'desc',
    exportName: 'customer-' + c.id + '-invoices',
  });
  invTbl.render();
};
