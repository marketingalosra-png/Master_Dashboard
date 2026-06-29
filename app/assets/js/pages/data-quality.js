/* ============================================================
   pages/data-quality.js — Data Quality
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.dataQuality = function (container) {
  const U = CIP.utils;
  const S = CIP.store.state;
  const I = CIP.components.ICONS;
  const P = U.PALETTE;
  const dq = S.dataQuality;

  if (!dq) { container.innerHTML = CIP.components.emptyState('Loading…'); return; }

  const scoreColor = dq.score >= 80 ? 'var(--success)' : dq.score >= 60 ? 'var(--warning)' : 'var(--danger)';

  container.innerHTML = `
    <div class="page">
      <!-- Score -->
      <div class="section">
        <div class="grid grid-12">
          <div class="col-4">
            <div class="glass-card" style="text-align:center">
              <div class="card-header" style="justify-content:center"><div class="card-title">${I.quality} Data Quality Score</div></div>
              <div class="chart-box"><canvas id="dqGauge" style="height:180px"></canvas></div>
              <p class="text-muted mt-2" style="font-size:0.78rem">${dq.total_issues} issues across ${dq.total_records} records</p>
            </div>
          </div>
          <div class="col-8">
            <div class="glass-card">
              <div class="card-header"><div class="card-title">${I.alert} Issue Summary</div></div>
              <div class="kpi-grid">
                ${CIP.components.kpiCard({ label: 'Duplicate Groups', value: dq.duplicates_count, type: 'num', icon: 'users', variant: 'danger' })}
                ${CIP.components.kpiCard({ label: 'Generic Names', value: dq.generic_count, type: 'num', icon: 'alert', variant: 'danger' })}
                ${CIP.components.kpiCard({ label: 'Missing Phones', value: dq.missing_phone_count, type: 'num', icon: 'phone', variant: 'danger' })}
                ${CIP.components.kpiCard({ label: 'Blank Names', value: dq.blank_names_count, type: 'num', icon: 'alert' })}
                ${CIP.components.kpiCard({ label: 'Suspicious Records', value: dq.suspicious_count, type: 'num', icon: 'alert', variant: 'danger' })}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Suggestions -->
      <div class="section">
        <div class="glass-card" style="border-left:3px solid var(--accent)">
          <div class="card-title">${I.lightbulb} Cleaning Suggestions</div>
          <div class="mt-3">
            ${dq.suggestions.map(s => `<div class="stat-row"><span class="stat-label">${U.escapeHtml(s)}</span></div>`).join('')}
          </div>
        </div>
      </div>

      <!-- Tabs -->
      <div class="section">
        <div class="glass-card" style="padding:0;overflow:hidden">
          <div class="tabs" style="padding:0 16px;margin:0;border-bottom:1px solid var(--border)" id="dqTabs">
            <button class="tab active" data-tab="duplicates">Duplicates (${dq.duplicates_count})</button>
            <button class="tab" data-tab="generic">Generic Names (${dq.generic_count})</button>
            <button class="tab" data-tab="missing">Missing Phones (${dq.missing_phone_count})</button>
            <button class="tab" data-tab="blank">Blank Names (${dq.blank_names_count})</button>
            <button class="tab" data-tab="suspicious">Suspicious (${dq.suspicious_count})</button>
          </div>
          <div id="dqContent" style="padding:0"></div>
        </div>
      </div>
    </div>
  `;

  CIP.charts.gauge(container.querySelector('#dqGauge'), dq.score, { label: 'Quality Score' });

  const tabs = container.querySelector('#dqTabs');
  const content = container.querySelector('#dqContent');

  function renderTab(tab) {
    if (tab === 'duplicates') {
      if (dq.duplicates.length === 0) { content.innerHTML = `<div style="padding:20px">${CIP.components.emptyState('No duplicates found')}</div>`; return; }
      let html = '<div style="padding:16px;max-height:60vh;overflow-y:auto">';
      dq.duplicates.forEach(d => {
        html += `<div class="glass-card mb-3" style="padding:14px">
          <div class="flex items-center justify-between mb-2">
            <div class="font-bold">${d.type === 'same_phone' ? 'Same Phone: ' : 'Same Name: '} <span class="ar-text">${U.escapeHtml(d.key)}</span></div>
            <span class="badge badge-danger">${d.customers.length} records</span>
          </div>
          <table class="data-table"><thead><tr><th>ID</th><th>Name</th><th>Sales</th><th>Branch</th><th></th></tr></thead><tbody>
          ${d.customers.map(c => `<tr>
            <td><span class="font-mono">${c.id}</span></td>
            <td class="ar-text">${U.escapeHtml(c.name)}</td>
            <td class="numeric">${U.fmtMoney(c.sales)}</td>
            <td>${c.branch.join(', ')}</td>
            <td><button class="btn btn-sm" onclick="CIP.router.navigate('/customer',{id:'${c.id}'})">View</button></td>
          </tr>`).join('')}
          </tbody></table>
        </div>`;
      });
      html += dq.duplicates_count > dq.duplicates.length ? `<p class="text-muted text-center" style="padding:12px">Showing ${dq.duplicates.length} of ${dq.duplicates_count} duplicate groups</p>` : '';
      html += '</div>';
      content.innerHTML = html;
    } else if (tab === 'generic') {
      renderSimpleTable(content, dq.generic, dq.generic_count, [
        { key: 'id', label: 'ID', render: v => `<span class="font-mono">${v}</span>` },
        { key: 'name', label: 'Name', render: v => `<span class="ar-text text-muted">${U.escapeHtml(v)}</span>` },
        { key: 'sales', label: 'Sales', align: 'right', render: v => U.fmtMoney(v) },
        { key: 'invoices', label: 'Invoices', align: 'right', render: v => U.fmtNum(v) },
        { key: 'branch', label: 'Branch', render: v => v.join(', ') },
      ], 'generic-names');
    } else if (tab === 'missing') {
      renderSimpleTable(content, dq.missing_phone, dq.missing_phone_count, [
        { key: 'id', label: 'ID', render: v => `<span class="font-mono">${v}</span>` },
        { key: 'name', label: 'Name', render: v => `<span class="ar-text">${U.escapeHtml(v)}</span>` },
        { key: 'sales', label: 'Sales', align: 'right', render: v => U.fmtMoney(v) },
        { key: 'invoices', label: 'Invoices', align: 'right', render: v => U.fmtNum(v) },
      ], 'missing-phones');
    } else if (tab === 'blank') {
      renderSimpleTable(content, dq.blank_names, dq.blank_names_count, [
        { key: 'id', label: 'ID', render: v => `<span class="font-mono">${v}</span>` },
        { key: 'name', label: 'Name', render: v => `<span class="text-muted">${U.escapeHtml(v || '(blank)')}</span>` },
        { key: 'invoices', label: 'Invoices', align: 'right', render: v => U.fmtNum(v) },
      ], 'blank-names');
    } else if (tab === 'suspicious') {
      renderSimpleTable(content, dq.suspicious, dq.suspicious_count, [
        { key: 'id', label: 'ID', render: v => `<span class="font-mono">${v}</span>` },
        { key: 'name', label: 'Name', render: v => `<span class="ar-text">${U.escapeHtml(v)}</span>` },
        { key: 'sales', label: 'Sales', align: 'right', render: v => `<span class="text-danger">${U.fmtMoney(v)}</span>` },
        { key: 'invoices', label: 'Invoices', align: 'right', render: v => U.fmtNum(v) },
        { key: 'reason', label: 'Reason', render: v => `<span class="badge badge-warning">${U.escapeHtml(v)}</span>` },
      ], 'suspicious');
    }
  }

  function renderSimpleTable(container, data, total, columns, exportName) {
    if (data.length === 0) { container.innerHTML = `<div style="padding:20px">${CIP.components.emptyState('No records')}</div>`; return; }
    const div = document.createElement('div');
    div.style.padding = '0';
    container.innerHTML = '';
    container.appendChild(div);
    const tbl = CIP.table.create(div, {
      columns, data, pageSize: 50, defaultSort: null, exportName,
      rowClick: id => CIP.router.navigate('/customer', { id }),
    });
    tbl.render();
    if (total > data.length) {
      div.insertAdjacentHTML('beforeend', `<p class="text-muted text-center" style="padding:12px">Showing ${data.length} of ${total} records (limited for performance)</p>`);
    }
  }

  renderTab('duplicates');
  tabs.addEventListener('click', function (e) {
    const tab = e.target.closest('.tab');
    if (!tab) return;
    tabs.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    tab.classList.add('active');
    renderTab(tab.dataset.tab);
  });
};
