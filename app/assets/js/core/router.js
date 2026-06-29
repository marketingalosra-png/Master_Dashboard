/* ============================================================
   router.js — Hash-based router
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});

CIP.router = (function () {
  'use strict';

  const routes = {};
  const titles = {};

  function register(path, title, handler) {
    routes[path] = handler;
    titles[path] = title;
  }

  function parse() {
    const hash = location.hash.slice(1) || '/';
    const [path, queryStr] = hash.split('?');
    const params = {};
    if (queryStr) {
      queryStr.split('&').forEach(p => {
        const [k, v] = p.split('=');
        params[decodeURIComponent(k)] = decodeURIComponent(v || '');
      });
    }
    return { path: path || '/', params };
  }

  function navigate(path, params) {
    let hash = path;
    if (params) {
      const qs = Object.entries(params).map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&');
      if (qs) hash += '?' + qs;
    }
    location.hash = hash;
  }

  async function render() {
    const { path, params } = parse();
    const content = document.getElementById('content');
    content.innerHTML = '<div class="loading-screen"><div class="loader-orbit"><div class="orbit-ring"></div><div class="orbit-ring"></div><div class="orbit-ring"></div><div class="orbit-core">📊</div></div><p class="loading-text">Loading…</p></div>';

    // Update nav active state
    document.querySelectorAll('.nav-item').forEach(item => {
      item.classList.toggle('active', item.dataset.route === path);
    });

    // Update title
    const title = titles[path] || 'Dashboard';
    document.getElementById('pageTitle').textContent = title;
    document.title = title + ' · Customer Intelligence';

    const handler = routes[path];
    if (handler) {
      try {
        await handler(content, params);
      } catch (e) {
        console.error('Route error:', e);
        content.innerHTML = `<div class="empty-state"><p>Error loading page: ${CIP.utils.escapeHtml(e.message)}</p></div>`;
      }
    } else {
      content.innerHTML = '<div class="empty-state"><p>Page not found</p></div>';
    }

    // close mobile sidebar
    document.body.classList.remove('sidebar-open');
    content.scrollTop = 0;
  }

  function init() {
    window.addEventListener('hashchange', render);
    if (!location.hash) location.hash = '/';
    else render();
  }

  return { register: register, navigate: navigate, parse: parse, render: render, init: init, titles: titles };
})();
