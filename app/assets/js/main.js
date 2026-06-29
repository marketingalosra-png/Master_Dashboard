/* ============================================================
   main.js — Application bootstrap
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});

(function () {
  'use strict';
  const I = CIP.components.ICONS;

  const NAV = [
    { section: 'Overview', items: [
      { route: '/', label: 'Executive Overview', icon: 'overview' },
    ]},
    { section: 'Customers', items: [
      { route: '/customers', label: 'All Customers', icon: 'customers' },
      { route: '/customer', label: 'Customer Details', icon: 'details', hide: true },
      { route: '/one-time', label: 'One-Time Customers', icon: 'oneTime' },
      { route: '/vip', label: 'VIP Customers', icon: 'vip' },
      { route: '/inactive', label: 'Inactive Customers', icon: 'inactive' },
    ]},
    { section: 'Analytics', items: [
      { route: '/branches', label: 'Branch Analytics', icon: 'branch' },
      { route: '/intelligence', label: 'Customer Intelligence', icon: 'intelligence' },
      { route: '/quality', label: 'Data Quality', icon: 'quality' },
    ]},
    { section: 'Tools', items: [
      { route: '/reports', label: 'Reports', icon: 'reports' },
      { route: '/settings', label: 'Settings', icon: 'settings' },
      { route: '/about', label: 'About', icon: 'about' },
    ]},
  ];

  function buildNav() {
    const nav = document.getElementById('sidebarNav');
    let html = '';
    NAV.forEach(section => {
      html += `<div class="nav-section"><div class="nav-section-title">${section.section}</div>`;
      section.items.forEach(item => {
        if (item.hide) return;
        html += `<button class="nav-item" data-route="${item.route}">${I[item.icon]}<span class="nav-label">${item.label}</span></button>`;
      });
      html += '</div>';
    });
    nav.innerHTML = html;

    nav.addEventListener('click', function (e) {
      const item = e.target.closest('.nav-item');
      if (!item) return;
      CIP.router.navigate(item.dataset.route);
    });
  }

  function buildSearch() {
    const input = document.getElementById('globalSearch');
    const results = document.getElementById('searchResults');
    const debounced = CIP.utils.debounce(function () {
      const q = input.value.trim();
      if (q.length < 2) { results.classList.remove('show'); return; }
      const matches = CIP.store.searchCustomers(q, 10);
      if (matches.length === 0) {
        results.innerHTML = '<div class="search-empty">No customers found</div>';
      } else {
        results.innerHTML = matches.map(c =>
          `<div class="search-result-item" data-id="${c.id}">
            <div><div class="sr-name ar-text">${CIP.utils.escapeHtml(c.name)}</div></div>
            <div class="sr-meta"><span>${CIP.utils.fmtMoney(c.total_sales)}</span><span>${c.invoice_count} inv</span></div>
          </div>`
        ).join('');
      }
      results.classList.add('show');
    }, 200);

    input.addEventListener('input', debounced);
    input.addEventListener('focus', function () { if (input.value.length >= 2) debounced(); });
    results.addEventListener('click', function (e) {
      const item = e.target.closest('.search-result-item');
      if (!item) return;
      CIP.router.navigate('/customer', { id: item.dataset.id });
      input.value = '';
      results.classList.remove('show');
    });
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.global-search')) results.classList.remove('show');
    });
  }

  function setupSidebar() {
    const toggle = document.getElementById('sidebarToggle');
    const mobileBtn = document.getElementById('mobileMenuBtn');
    toggle.addEventListener('click', function () {
      if (window.innerWidth <= 768) {
        document.body.classList.toggle('sidebar-open');
      } else {
        document.body.classList.toggle('sidebar-collapsed');
        localStorage.setItem('cip-sidebar', document.body.classList.contains('sidebar-collapsed') ? '1' : '0');
      }
    });
    mobileBtn.addEventListener('click', function () {
      document.body.classList.toggle('sidebar-open');
    });
    if (localStorage.getItem('cip-sidebar') === '1' && window.innerWidth > 768) {
      document.body.classList.add('sidebar-collapsed');
    }
    // overlay for mobile
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    overlay.addEventListener('click', () => document.body.classList.remove('sidebar-open'));
    document.body.appendChild(overlay);
  }

  function updateFooter() {
    const s = CIP.store.state;
    if (s.summary) {
      document.getElementById('footerStats').textContent =
        CIP.utils.fmtNum(s.summary.total_customers) + ' customers · ' +
        CIP.utils.fmtNum(s.summary.total_invoices) + ' invoices · ' +
        CIP.utils.fmtMoney(s.summary.total_sales) + ' total sales';
    }
    const status = document.getElementById('dataStatus');
    status.querySelector('span').textContent = 'Data ready · ' + s.customers.length + ' customers';
    status.querySelector('.status-dot').classList.add('ready');
  }

  async function start() {
    CIP.theme.init();
    buildNav();
    buildSearch();
    setupSidebar();

    // Register routes
    CIP.router.register('/', 'Executive Overview', CIP.pages.overview);
    CIP.router.register('/customers', 'All Customers', CIP.pages.customers);
    CIP.router.register('/customer', 'Customer Details', CIP.pages.customerDetails);
    CIP.router.register('/one-time', 'One-Time Customers', CIP.pages.oneTime);
    CIP.router.register('/vip', 'VIP Customers', CIP.pages.vip);
    CIP.router.register('/inactive', 'Inactive Customers', CIP.pages.inactive);
    CIP.router.register('/quality', 'Data Quality', CIP.pages.dataQuality);
    CIP.router.register('/branches', 'Branch Analytics', CIP.pages.branches);
    CIP.router.register('/intelligence', 'Customer Intelligence', CIP.pages.intelligence);
    CIP.router.register('/reports', 'Reports', CIP.pages.reports);
    CIP.router.register('/settings', 'Settings', CIP.pages.settings);
    CIP.router.register('/about', 'About', CIP.pages.about);

    CIP.router.init();

    // Load data
    try {
      await CIP.store.loadAll();
      updateFooter();
      CIP.router.render(); // re-render current page with data
    } catch (e) {
      console.error('Data load error:', e);
      const content = document.getElementById('content');
      content.innerHTML = `<div class="empty-state"><p>Failed to load data: ${CIP.utils.escapeHtml(e.message)}</p><p style="margin-top:8px;font-size:0.8rem">Make sure the data files exist in /app/data/</p></div>`;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start);
  } else {
    start();
  }
})();
