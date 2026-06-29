/* ============================================================
   pages/about.js — About
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};

CIP.pages.about = function (container) {
  const U = CIP.utils;
  const I = CIP.components.ICONS;
  const S = CIP.store.state;

  container.innerHTML = `
    <div class="page">
      <div class="section">
        <div class="glass-card" style="text-align:center;padding:40px 24px">
          <div class="logo-icon" style="width:64px;height:64px;margin:0 auto 16px">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width:32px;height:32px"><path d="M3 3v18h18"/><path d="M7 16l4-8 4 4 4-6"/></svg>
          </div>
          <h1 style="font-size:1.6rem;font-weight:800;margin-bottom:6px">Customer Intelligence Platform</h1>
          <p class="text-muted" style="font-size:0.95rem">Enterprise-grade customer analytics for pharmacy chains</p>
          <p class="text-muted mt-2" style="font-size:0.78rem">Version 3.0 · Built with vanilla HTML, CSS & JavaScript</p>
        </div>
      </div>

      <div class="section">
        <div class="grid grid-2">
          <div class="glass-card">
            <div class="card-title">${I.overview} Overview</div>
            <div class="divider"></div>
            <p class="text-muted" style="font-size:0.85rem;line-height:1.7">
              This platform transforms raw pharmacy sales data from 5 branches into actionable customer intelligence.
              It merges, cleans, and normalizes data across branches, then provides executive dashboards, customer
              master records, RFM segmentation, churn prediction, and professional reporting.
            </p>
          </div>
          <div class="glass-card">
            <div class="card-title">${I.chart} Key Features</div>
            <div class="divider"></div>
            <ul style="list-style:none;font-size:0.85rem;line-height:2;color:var(--text-muted)">
              <li>${I.check} Executive overview with 12+ KPIs</li>
              <li>${I.check} Customer master with RFM scoring</li>
              <li>${I.check} Per-customer detail dashboards</li>
              <li>${I.check} VIP, One-Time & Inactive segments</li>
              <li>${I.check} Branch comparison analytics</li>
              <li>${I.check} Churn prediction & retention analysis</li>
              <li>${I.check} Data quality monitoring</li>
              <li>${I.check} PDF & CSV export</li>
              <li>${I.check} Dark/light themes</li>
              <li>${I.check} Fully offline · no backend</li>
            </ul>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="glass-card">
          <div class="card-title">${I.quality} Data Pipeline</div>
          <div class="divider"></div>
          <div class="grid grid-4">
            <div><div class="badge badge-primary mb-2">1. Extract</div><p class="text-muted" style="font-size:0.78rem">Read 5 Excel files (15,682 invoice records)</p></div>
            <div><div class="badge badge-primary mb-2">2. Clean</div><p class="text-muted" style="font-size:0.78rem">Normalize Arabic text, extract phones, remove duplicates</p></div>
            <div><div class="badge badge-primary mb-2">3. Enrich</div><p class="text-muted" style="font-size:0.78rem">Compute RFM, CLV, churn, segments, scores</p></div>
            <div><div class="badge badge-primary mb-2">4. Serve</div><p class="text-muted" style="font-size:0.78rem">Generate optimized JSON for client-side rendering</p></div>
          </div>
        </div>
      </div>

      <div class="section">
        <div class="glass-card">
          <div class="card-title">${I.branch} Data Sources</div>
          <div class="divider"></div>
          <table class="data-table">
            <thead><tr><th>Branch</th><th>Records</th><th>Type</th></tr></thead>
            <tbody>
              ${S.branches.map(b => `<tr><td class="ar-text font-bold">${b.branch}</td><td class="numeric">${U.fmtNum(b.invoices)}</td><td><span class="badge badge-muted">Home Delivery</span></td></tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="section">
        <div class="glass-card" style="border-left:3px solid var(--accent)">
          <div class="card-title">${I.alert} Data Availability</div>
          <div class="divider"></div>
          <p class="text-muted" style="font-size:0.82rem;line-height:1.6">
            ${U.escapeHtml(S.summary ? S.summary.data_note : '')}
            Customer names are in Arabic. Phone numbers were extracted from name fields where embedded.
            All financial values are in the source currency (EGP).
          </p>
        </div>
      </div>

      <div class="section">
        <div class="glass-card">
          <div class="card-title">${I.reports} Technology Stack</div>
          <div class="divider"></div>
          <div class="grid grid-3">
            <div><div class="text-muted" style="font-size:0.72rem;text-transform:uppercase">Frontend</div><div class="font-bold mt-1">HTML5 · CSS3 · Vanilla JS</div></div>
            <div><div class="text-muted" style="font-size:0.72rem;text-transform:uppercase">Charts</div><div class="font-bold mt-1">Custom Canvas Library</div></div>
            <div><div class="text-muted" style="font-size:0.72rem;text-transform:uppercase">Data Processing</div><div class="font-bold mt-1">Python · openpyxl</div></div>
            <div><div class="text-muted" style="font-size:0.72rem;text-transform:uppercase">Storage</div><div class="font-bold mt-1">JSON (static files)</div></div>
            <div><div class="text-muted" style="font-size:0.72rem;text-transform:uppercase">Deployment</div><div class="font-bold mt-1">GitHub Pages · Vercel</div></div>
            <div><div class="text-muted" style="font-size:0.72rem;text-transform:uppercase">Dependencies</div><div class="font-bold mt-1">Zero (offline-ready)</div></div>
          </div>
        </div>
      </div>
    </div>
  `;
};
