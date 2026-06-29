/* ============================================================
   pages/settings.js — Settings
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.settings = function (container) {
  const U = CIP.utils;
  const I = CIP.components.ICONS;
  const S = CIP.store.state;

  const theme = CIP.theme.get();
  const sidebarCollapsed = localStorage.getItem('cip-sidebar') === '1';

  container.innerHTML = `
    <div class="page">
      <div class="section">
        <div class="glass-card">
          <div class="card-title">${I.settings} Appearance</div>
          <div class="divider"></div>
          <div class="stat-row"><span class="stat-label">Theme</span>
            <div class="flex gap-2">
              <button class="btn btn-sm ${theme === 'dark' ? 'btn-primary' : ''}" data-theme-set="dark">Dark</button>
              <button class="btn btn-sm ${theme === 'light' ? 'btn-primary' : ''}" data-theme-set="light">Light</button>
            </div>
          </div>
          <div class="stat-row"><span class="stat-label">Sidebar (desktop)</span>
            <button class="btn btn-sm" id="setSidebar">${sidebarCollapsed ? 'Expand' : 'Collapse'} sidebar</button>
          </div>
          <div class="stat-row"><span class="stat-label">Default page size</span>
            <select class="select" id="setPageSize" style="width:auto">
              <option value="20">20</option><option value="50" selected>50</option>
              <option value="100">100</option><option value="250">250</option>
            </select>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="glass-card">
          <div class="card-title">${I.quality} Data Information</div>
          <div class="divider"></div>
          ${CIP.components.statRow('Total Customers', U.fmtNum(S.customers.length))}
          ${CIP.components.statRow('Total Invoices', U.fmtNum(S.invoices.length))}
          ${CIP.components.statRow('Branches', S.branches.length)}
          ${CIP.components.statRow('Data Quality Score', S.dataQuality ? S.dataQuality.score + '/100' : '—')}
          ${CIP.components.statRow('Generated', S.summary ? U.fmtDateTime(S.summary.generated_at) : '—')}
          ${CIP.components.statRow('Data Files', '5 JSON files in /app/data/')}
        </div>
      </div>

      <div class="section">
        <div class="glass-card">
          <div class="card-title">${I.download} Data Management</div>
          <div class="divider"></div>
          <p class="text-muted mb-3" style="font-size:0.82rem">Export all data or reload the dataset from source files.</p>
          <div class="flex flex-wrap gap-2">
            <button class="btn" id="setReload">${I.refresh} Reload Data</button>
            <button class="btn" onclick="CIP.router.navigate('/reports')">${I.reports} Go to Reports</button>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="glass-card">
          <div class="card-title">${I.about} About This Platform</div>
          <div class="divider"></div>
          <p class="text-muted" style="font-size:0.82rem;line-height:1.6">
            <strong>Customer Intelligence Platform</strong> — an enterprise-grade analytics dashboard for pharmacy chain customer data.
            Built with vanilla HTML, CSS, and JavaScript. No backend, no database — all processing happens client-side.
            Works offline and deploys to GitHub Pages or Vercel.
          </p>
          <p class="text-muted mt-2" style="font-size:0.78rem">Version 3.0 · ${new Date().getFullYear()}</p>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll('[data-theme-set]').forEach(btn => {
    btn.addEventListener('click', () => {
      CIP.theme.set(btn.dataset.themeSet);
      container.querySelectorAll('[data-theme-set]').forEach(b => b.classList.toggle('btn-primary', b.dataset.themeSet === btn.dataset.themeSet));
      CIP.components.toast('Theme updated', 'success');
    });
  });

  document.getElementById('setSidebar').addEventListener('click', () => {
    document.body.classList.toggle('sidebar-collapsed');
    localStorage.setItem('cip-sidebar', document.body.classList.contains('sidebar-collapsed') ? '1' : '0');
    location.reload();
  });

  document.getElementById('setPageSize').addEventListener('change', function () {
    localStorage.setItem('cip-page-size', this.value);
    CIP.components.toast('Default page size saved', 'success');
  });

  document.getElementById('setReload').addEventListener('click', async () => {
    CIP.components.toast('Reloading data…', 'info');
    CIP.store.state.loaded = false;
    try {
      await CIP.store.loadAll();
      CIP.router.render();
      CIP.components.toast('Data reloaded', 'success');
    } catch (e) {
      CIP.components.toast('Reload failed: ' + e.message, 'error');
    }
  });
};
