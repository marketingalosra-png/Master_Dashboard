/* ============================================================
   store.js — Data loading & global state
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});

CIP.store = (function () {
  'use strict';

  const state = {
    customers: [],
    invoices: [],
    summary: null,
    branches: [],
    dataQuality: null,
    loaded: false,
    loading: false,
    error: null,
    customerIndex: {},      // id -> customer
    invoiceByCustomer: {},  // customer_id -> [invoices]
  };

  const DATA_BASE = 'data/';

  async function fetchJSON(name) {
    const res = await fetch(DATA_BASE + name);
    if (!res.ok) throw new Error('Failed to load ' + name + ' (' + res.status + ')');
    return res.json();
  }

  async function loadAll() {
    if (state.loading || state.loaded) return;
    state.loading = true;
    try {
      // Prefer embedded data bundle (works on file:// protocol — no server needed)
      const bundled = window.__CIP_DATA__;
      let summary, branches, dq, customers, invoices;
      if (bundled && bundled.customers) {
        summary = bundled.summary;
        branches = bundled.branches;
        dq = bundled.dataQuality;
        customers = bundled.customers;
        invoices = bundled.invoices;
      } else {
        // Fallback: fetch JSON files (requires http(s) server)
        [summary, branches, dq, customers, invoices] = await Promise.all([
          fetchJSON('summary.json'),
          fetchJSON('branches.json'),
          fetchJSON('data-quality.json'),
          fetchJSON('customers.json'),
          fetchJSON('invoices.json'),
        ]);
      }
      state.summary = summary;
      state.branches = branches;
      state.dataQuality = dq;
      state.customers = customers;
      state.invoices = invoices;

      // Build indices
      for (let i = 0; i < customers.length; i++) {
        state.customerIndex[customers[i].id] = customers[i];
      }
      for (let i = 0; i < invoices.length; i++) {
        const inv = invoices[i];
        const cid = inv.customer_id;
        if (!state.invoiceByCustomer[cid]) state.invoiceByCustomer[cid] = [];
        state.invoiceByCustomer[cid].push(inv);
      }

      state.loaded = true;
      state.loading = false;
    } catch (e) {
      state.error = e.message;
      state.loading = false;
      throw e;
    }
  }

  function getCustomer(id) {
    return state.customerIndex[id];
  }

  function getInvoicesForCustomer(id) {
    return state.invoiceByCustomer[id] || [];
  }

  function searchCustomers(query, limit) {
    limit = limit || 12;
    if (!query || query.length < 2) return [];
    const q = query.toLowerCase().trim();
    const results = [];
    for (let i = 0; i < state.customers.length; i++) {
      const c = state.customers[i];
      if ((c.name && c.name.toLowerCase().indexOf(q) !== -1) ||
          (c.phone && c.phone.indexOf(q) !== -1) ||
          (c.id && c.id.toLowerCase().indexOf(q) !== -1)) {
        results.push(c);
        if (results.length >= limit) break;
      }
    }
    return results.sort((a, b) => b.total_sales - a.total_sales);
  }

  // Filtering helpers
  function filterCustomers(filters) {
    filters = filters || {};
    return state.customers.filter(function (c) {
      if (filters.branch && c.branches.indexOf(filters.branch) === -1) return false;
      if (filters.vip === true && !c.is_vip) return false;
      if (filters.repeat === true && !c.is_repeat) return false;
      if (filters.oneTime === true && !c.is_one_time) return false;
      if (filters.inactive === true && !c.is_inactive) return false;
      if (filters.hasPhone === true && !c.has_phone) return false;
      if (filters.missingPhone === true && c.has_phone) return false;
      if (filters.highRisk === true && !(c.is_churn_risk || c.churn_score >= 60)) return false;
      if (filters.segment && c.segment !== filters.segment) return false;
      if (filters.minInvoices != null && c.invoice_count < filters.minInvoices) return false;
      if (filters.minSales != null && c.total_sales < filters.minSales) return false;
      if (filters.maxSales != null && c.total_sales > filters.maxSales) return false;
      if (filters.dateFrom && c.last_purchase && c.last_purchase < filters.dateFrom) return false;
      if (filters.dateTo && c.first_purchase && c.first_purchase > filters.dateTo) return false;
      if (filters.query) {
        const q = filters.query.toLowerCase();
        if (c.name.toLowerCase().indexOf(q) === -1 && c.phone.indexOf(q) === -1) return false;
      }
      return true;
    });
  }

  // Sorting
  const SORTERS = {
    salesDesc: (a, b) => b.total_sales - a.total_sales,
    salesAsc: (a, b) => a.total_sales - b.total_sales,
    invoicesDesc: (a, b) => b.invoice_count - a.invoice_count,
    invoicesAsc: (a, b) => a.invoice_count - b.invoice_count,
    avgDesc: (a, b) => b.avg_invoice - a.avg_invoice,
    avgAsc: (a, b) => a.avg_invoice - b.avg_invoice,
    valueDesc: (a, b) => b.clv - a.clv,
    valueAsc: (a, b) => a.clv - b.clv,
    latestPurchase: (a, b) => (b.last_purchase || '').localeCompare(a.last_purchase || ''),
    oldestPurchase: (a, b) => (a.last_purchase || '').localeCompare(b.last_purchase || ''),
    newestCustomer: (a, b) => (b.first_purchase || '').localeCompare(a.first_purchase || ''),
    oldestCustomer: (a, b) => (a.first_purchase || '').localeCompare(b.first_purchase || ''),
    nameAsc: (a, b) => (a.name || '').localeCompare(b.name || '', 'ar'),
    nameDesc: (a, b) => (b.name || '').localeCompare(a.name || '', 'ar'),
    scoreDesc: (a, b) => b.customer_score - a.customer_score,
    churnDesc: (a, b) => b.churn_score - a.churn_score,
  };

  function sortCustomers(list, key) {
    const fn = SORTERS[key] || SORTERS.salesDesc;
    return list.slice().sort(fn);
  }

  // Maps dropdown sort values (e.g. 'salesDesc') to table column key + direction
  const SORT_KEY_MAP = {
    salesDesc: { key: 'total_sales', dir: 'desc' },
    salesAsc: { key: 'total_sales', dir: 'asc' },
    invoicesDesc: { key: 'invoice_count', dir: 'desc' },
    invoicesAsc: { key: 'invoice_count', dir: 'asc' },
    avgDesc: { key: 'avg_invoice', dir: 'desc' },
    avgAsc: { key: 'avg_invoice', dir: 'asc' },
    valueDesc: { key: 'clv', dir: 'desc' },
    valueAsc: { key: 'clv', dir: 'asc' },
    latestPurchase: { key: 'last_purchase', dir: 'desc' },
    oldestPurchase: { key: 'last_purchase', dir: 'asc' },
    newestCustomer: { key: 'first_purchase', dir: 'desc' },
    oldestCustomer: { key: 'first_purchase', dir: 'asc' },
    nameAsc: { key: 'name', dir: 'asc' },
    nameDesc: { key: 'name', dir: 'desc' },
    scoreDesc: { key: 'customer_score', dir: 'desc' },
    churnDesc: { key: 'churn_score', dir: 'desc' },
  };

  function parseSortKey(sortValue) {
    return SORT_KEY_MAP[sortValue] || { key: 'total_sales', dir: 'desc' };
  }

  return {
    state: state,
    loadAll: loadAll,
    getCustomer: getCustomer,
    getInvoicesForCustomer: getInvoicesForCustomer,
    searchCustomers: searchCustomers,
    filterCustomers: filterCustomers,
    sortCustomers: sortCustomers,
    parseSortKey: parseSortKey,
    SORT_KEY_MAP: SORT_KEY_MAP,
    SORTERS: SORTERS,
  };
})();
