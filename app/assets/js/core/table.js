/* ============================================================
   table.js — Reusable data table with sort/filter/paginate/search
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});

CIP.table = (function () {
  'use strict';
  const U = CIP.utils;

  function create(container, config) {
    // config: { columns: [{key,label,type,sortable,render,width,align}], data, pageSize, defaultSort, rowClick }
    const state = {
      data: config.data || [],
      filtered: config.data || [],
      sortKey: config.defaultSort || null,
      sortDir: config.defaultDir || 'desc',
      page: 1,
      pageSize: config.pageSize || 50,
      query: '',
      filters: {},
    };

    container.innerHTML = `
      <div class="table-wrap">
        <div class="table-toolbar">
          <div class="input-group" style="flex:1;min-width:200px;max-width:340px">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            <input type="text" class="input tbl-search" placeholder="Search…">
          </div>
          <div class="filter-bar" style="margin:0;flex:1;gap:8px" data-slot="filters"></div>
          <div class="filter-spacer"></div>
          ${config.exportName ? `<button class="btn btn-sm tbl-export"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>Export</button>` : ''}
        </div>
        <div class="table-scroll">
          <table class="data-table">
            <thead><tr></tr></thead>
            <tbody></tbody>
          </table>
        </div>
        <div class="table-footer">
          <div class="table-info tbl-info"></div>
          <div class="pager tbl-pager"></div>
          <select class="select tbl-pagesize" style="width:auto">
            <option value="20">20 / page</option>
            <option value="50" selected>50 / page</option>
            <option value="100">100 / page</option>
            <option value="250">250 / page</option>
            <option value="500">500 / page</option>
            <option value="1000">1000 / page</option>
            <option value="999999">All</option>
          </select>
        </div>
      </div>
    `;

    const el = {
      search: container.querySelector('.tbl-search'),
      thead: container.querySelector('thead tr'),
      tbody: container.querySelector('tbody'),
      info: container.querySelector('.tbl-info'),
      pager: container.querySelector('.tbl-pager'),
      pageSize: container.querySelector('.tbl-pagesize'),
      filters: container.querySelector('[data-slot="filters"]'),
      exportBtn: container.querySelector('.tbl-export'),
    };

    // Render headers
    function renderHeaders() {
      el.thead.innerHTML = config.columns.map(col => {
        const sorted = state.sortKey === col.key;
        const dirIcon = sorted ? (state.sortDir === 'desc' ? '↓' : '↑') : '';
        const align = col.align === 'right' ? ' style="text-align:right"' : col.align === 'center' ? ' style="text-align:center"' : '';
        return `<th data-key="${col.key}" data-sortable="${col.sortable !== false}"${align} class="${sorted ? 'sorted' : ''}">
          <span class="th-sort">${U.escapeHtml(col.label)} <span class="sort-icon">${dirIcon}</span></span>
        </th>`;
      }).join('') + (config.actions ? '<th style="text-align:center">Actions</th>' : '');
    }

    function applyFilters() {
      let list = state.data.slice();
      // search
      if (state.query) {
        const q = state.query.toLowerCase();
        list = list.filter(row => {
          return config.columns.some(col => {
            const v = row[col.key];
            return v != null && String(v).toLowerCase().indexOf(q) !== -1;
          });
        });
      }
      // custom filters
      for (const key in state.filters) {
        const fn = state.filters[key];
        if (fn) list = list.filter(fn);
      }
      // sort
      if (state.sortKey) {
        const col = config.columns.find(c => c.key === state.sortKey);
        const dir = state.sortDir === 'asc' ? 1 : -1;
        list.sort((a, b) => {
          let va = a[state.sortKey], vb = b[state.sortKey];
          if (col && col.type === 'numeric') { va = +va || 0; vb = +vb || 0; }
          else if (col && col.type === 'date') { va = va || ''; vb = vb || ''; }
          else { va = (va == null ? '' : String(va)).toLowerCase(); vb = (vb == null ? '' : String(vb)).toLowerCase(); }
          if (va < vb) return -1 * dir;
          if (va > vb) return 1 * dir;
          return 0;
        });
      }
      state.filtered = list;
      state.page = 1;
      renderBody();
    }

    function renderBody() {
      const total = state.filtered.length;
      const ps = state.pageSize;
      const pages = ps >= 999999 ? 1 : Math.ceil(total / ps);
      if (state.page > pages && pages > 0) state.page = pages;
      if (state.page < 1) state.page = 1;
      const start = ps >= 999999 ? 0 : (state.page - 1) * ps;
      const end = ps >= 999999 ? total : Math.min(start + ps, total);
      const rows = state.filtered.slice(start, end);

      if (rows.length === 0) {
        el.tbody.innerHTML = `<tr><td colspan="${config.columns.length + (config.actions ? 1 : 0)}"><div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
          <p>No records found</p>
        </div></td></tr>`;
      } else {
        el.tbody.innerHTML = rows.map(row => {
          const tds = config.columns.map(col => {
            const v = row[col.key];
            const content = col.render ? col.render(v, row) : U.escapeHtml(v == null ? '' : v);
            const cls = col.align === 'right' ? 'numeric' : col.align === 'center' ? 'text-center' : '';
            const clickAttr = col.clickable ? ` data-click="${col.key}" style="cursor:pointer"` : '';
            return `<td class="${cls}"${clickAttr}>${content}</td>`;
          }).join('');
          const actions = config.actions ? `<td class="text-center"><div class="row-actions">${config.actions(row)}</div></td>` : '';
          const rowAttr = config.rowClick ? ` data-row="${row.id || ''}" style="cursor:pointer"` : '';
          return `<tr${rowAttr}>${tds}${actions}</tr>`;
        }).join('');
      }

      el.info.textContent = total === 0 ? 'No records' : `Showing ${start + 1}–${end} of ${total.toLocaleString()}`;
      renderPager(pages);
    }

    function renderPager(pages) {
      if (pages <= 1) { el.pager.innerHTML = ''; return; }
      let html = '';
      html += `<button data-page="prev" ${state.page === 1 ? 'disabled' : ''}>‹</button>`;
      const maxBtns = 7;
      let s = Math.max(1, state.page - 3), e = Math.min(pages, s + maxBtns - 1);
      if (e - s < maxBtns - 1) s = Math.max(1, e - maxBtns + 1);
      if (s > 1) html += `<button data-page="1">1</button>${s > 2 ? '<span style="padding:0 4px;color:var(--text-dim)">…</span>' : ''}`;
      for (let i = s; i <= e; i++) {
        html += `<button data-page="${i}" class="${i === state.page ? 'active' : ''}">${i}</button>`;
      }
      if (e < pages) html += `${e < pages - 1 ? '<span style="padding:0 4px;color:var(--text-dim)">…</span>' : ''}<button data-page="${pages}">${pages}</button>`;
      html += `<button data-page="next" ${state.page === pages ? 'disabled' : ''}>›</button>`;
      el.pager.innerHTML = html;
    }

    // Events
    el.search.addEventListener('input', U.debounce(function () {
      state.query = this.value;
      applyFilters();
    }, 200));

    el.pageSize.addEventListener('change', function () {
      state.pageSize = +this.value;
      state.page = 1;
      renderBody();
    });

    el.thead.addEventListener('click', function (e) {
      const th = e.target.closest('th');
      if (!th || th.dataset.sortable === 'false') return;
      const key = th.dataset.key;
      if (state.sortKey === key) state.sortDir = state.sortDir === 'asc' ? 'desc' : 'asc';
      else { state.sortKey = key; state.sortDir = 'desc'; }
      renderHeaders();
      applyFilters();
    });

    el.pager.addEventListener('click', function (e) {
      const btn = e.target.closest('button');
      if (!btn || btn.disabled) return;
      const p = btn.dataset.page;
      const pages = Math.ceil(state.filtered.length / state.pageSize);
      if (p === 'prev') state.page--;
      else if (p === 'next') state.page++;
      else state.page = +p;
      renderBody();
    });

    el.tbody.addEventListener('click', function (e) {
      const clickEl = e.target.closest('[data-click]');
      if (clickEl) {
        const key = clickEl.dataset.click;
        const tr = clickEl.closest('tr');
        const rowIdx = Array.from(tr.parentNode.children).indexOf(tr);
        const ps = state.pageSize;
        const start = ps >= 999999 ? 0 : (state.page - 1) * ps;
        const row = state.filtered[start + rowIdx];
        if (row && config.onCellClick) config.onCellClick(key, row);
        return;
      }
      const rowEl = e.target.closest('[data-row]');
      if (rowEl && config.rowClick) {
        config.rowClick(rowEl.dataset.row);
      }
    });

    if (el.exportBtn) {
      el.exportBtn.addEventListener('click', function () {
        CIP.export.csv(state.filtered, config.columns, config.exportName || 'export');
      });
    }

    // Public API
    return {
      render: function () {
        renderHeaders();
        applyFilters();
      },
      setData: function (data) {
        state.data = data;
        applyFilters();
      },
      setSort: function (key, dir) {
        state.sortKey = key;
        state.sortDir = dir || 'desc';
        renderHeaders();
        applyFilters();
      },
      addFilter: function (key, fn) {
        state.filters[key] = fn;
        applyFilters();
      },
      clearFilter: function (key) {
        delete state.filters[key];
        applyFilters();
      },
      addFilterControl: function (html) {
        el.filters.insertAdjacentHTML('beforeend', html);
      },
      getFiltered: () => state.filtered,
      el: el,
    };
  }

  return { create: create };
})();
