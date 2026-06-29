/* ============================================================
   theme.js — Dark/light theme toggle
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});

CIP.theme = (function () {
  'use strict';

  function get() {
    return localStorage.getItem('cip-theme') || 'dark';
  }

  function set(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('cip-theme', theme);
  }

  function toggle() {
    set(get() === 'dark' ? 'light' : 'dark');
  }

  function init() {
    set(get());
    const btn = document.getElementById('themeToggle');
    if (btn) btn.addEventListener('click', toggle);
  }

  return { get: get, set: set, toggle: toggle, init: init };
})();
