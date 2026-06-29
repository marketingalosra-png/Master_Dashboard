/* ============================================================
   utils.js — Formatting & helper utilities
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});

CIP.utils = (function () {
  'use strict';

  function fmtMoney(v, opts) {
    opts = opts || {};
    if (v == null || isNaN(v)) return opts.dash ? '—' : '0';
    const n = Number(v);
    if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(2) + 'M';
    if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1) + 'K';
    return n.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }

  function fmtMoneyFull(v) {
    if (v == null || isNaN(v)) return '0';
    return Number(v).toLocaleString('en-US', { maximumFractionDigits: 2 });
  }

  function fmtNum(v) {
    if (v == null || isNaN(v)) return '0';
    return Number(v).toLocaleString('en-US');
  }

  function fmtPct(v, digits) {
    if (v == null || isNaN(v)) return '0%';
    return Number(v).toFixed(digits == null ? 1 : digits) + '%';
  }

  function fmtDate(d) {
    if (!d) return '—';
    const dt = new Date(d);
    if (isNaN(dt)) return '—';
    return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function fmtDateTime(d) {
    if (!d) return '—';
    const dt = new Date(d);
    if (isNaN(dt)) return '—';
    return dt.toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  function relativeDays(d) {
    if (d == null) return '—';
    if (d === 0) return 'Today';
    if (d === 1) return '1 day ago';
    if (d < 30) return d + ' days ago';
    if (d < 60) return '1 month ago';
    return Math.round(d / 30) + ' months ago';
  }

  function escapeHtml(s) {
    if (s == null) return '';
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function debounce(fn, wait) {
    let t;
    return function (...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), wait || 200);
    };
  }

  function download(filename, content, mime) {
    const blob = content instanceof Blob ? content : new Blob([content], { type: (mime || 'text/plain') + ';charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 100);
  }

  function animateCounter(el, target, opts) {
    opts = opts || {};
    const duration = opts.duration || 1000;
    const start = 0;
    const startTime = performance.now();
    const isMoney = opts.money;
    const isPct = opts.pct;
    function tick(now) {
      const p = Math.min((now - startTime) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = start + (target - start) * eased;
      if (isMoney) el.textContent = fmtMoney(val);
      else if (isPct) el.textContent = fmtPct(val);
      else el.textContent = fmtNum(Math.round(val));
      if (p < 1) requestAnimationFrame(tick);
      else {
        if (isMoney) el.textContent = fmtMoney(target);
        else if (isPct) el.textContent = fmtPct(target);
        else el.textContent = fmtNum(Math.round(target));
      }
    }
    requestAnimationFrame(tick);
  }

  function segmentBadge(seg) {
    const map = {
      'Champions': 'seg-Champions', 'Loyal': 'seg-Loyal',
      'Potential Loyalists': 'seg-Potential', 'New Customers': 'seg-New',
      'Promising': 'seg-Promising', 'Need Attention': 'seg-Attention',
      'At Risk': 'seg-Risk', 'Lost': 'seg-Lost',
      // Reference-style segments (matching DASHBOARD.zip)
      'vip / high-value': 'seg-Champions',
      'high-frequency': 'seg-Loyal',
      'low-frequency high-value': 'seg-Potential',
      'repeat customer': 'seg-Loyal',
      'one-time customer': 'seg-New',
      'evening-order heavy': 'seg-Promising',
      'night-order heavy': 'seg-Promising',
      'inactive / churn risk': 'seg-Risk',
      'generic / data quality': 'seg-Lost',
    };
    const cls = map[seg] || 'badge-muted';
    return '<span class="badge ' + cls + '">' + escapeHtml(seg) + '</span>';
  }

  function scoreColor(score) {
    if (score >= 80) return 'var(--success)';
    if (score >= 60) return 'var(--primary)';
    if (score >= 40) return 'var(--warning)';
    return 'var(--danger)';
  }

  function churnColor(score) {
    if (score >= 70) return 'var(--danger)';
    if (score >= 40) return 'var(--warning)';
    return 'var(--success)';
  }

  function initials(name) {
    if (!name) return '?';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
  }

  // color palette
  const PALETTE = ['#2dd4bf', '#fbbf24', '#f472b6', '#a78bfa', '#34d399', '#fb923c', '#60a5fa', '#f87171'];

  function color(i) { return PALETTE[i % PALETTE.length]; }

  return {
    fmtMoney: fmtMoney,
    fmtMoneyFull: fmtMoneyFull,
    fmtNum: fmtNum,
    fmtPct: fmtPct,
    fmtDate: fmtDate,
    fmtDateTime: fmtDateTime,
    relativeDays: relativeDays,
    escapeHtml: escapeHtml,
    debounce: debounce,
    download: download,
    animateCounter: animateCounter,
    segmentBadge: segmentBadge,
    scoreColor: scoreColor,
    churnColor: churnColor,
    initials: initials,
    color: color,
    PALETTE: PALETTE,
  };
})();
