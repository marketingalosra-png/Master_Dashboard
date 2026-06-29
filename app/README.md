# Customer Intelligence Platform

> Enterprise-grade Customer Intelligence & Analytics Dashboard for Pharmacy Chains

A production-ready, fully static (HTML/CSS/JS) customer intelligence platform that transforms raw pharmacy sales data from 5 branches into actionable executive insights. No backend, no database, no framework — everything runs client-side and works offline.

![Platform](https://img.shields.io/badge/Platform-Static%20Web-brightgreen) ![No Dependencies](https://img.shields.io/badge/Dependencies-Zero-blue) ![Offline](https://img.shields.io/badge/Offline-Ready-orange)

---

## Features

### 12 Dashboard Pages
- **Executive Overview** — 12+ KPI cards with animated counters, revenue trends (monthly/weekly/daily), branch comparison, customer segments, top customers, spending buckets, ABC analysis, day-of-week & hour heatmaps
- **All Customers** — Full customer master table with 14 sort modes, 8 filters, pagination (20–1000/All), search, and CSV export
- **Customer Details** — Per-customer dashboard with RFM analysis, score/churn gauges, monthly spending trend, purchase timeline, invoice history, insights & AI recommendations
- **One-Time Customers** — Single-purchase customers with re-engagement analytics
- **VIP Customers** — High-value customer rankings and segment distribution
- **Inactive Customers** — Churn risk analysis with revenue-at-risk metrics
- **Data Quality** — Duplicate detection, generic names, missing phones, suspicious records, quality score
- **Branch Analytics** — Cross-branch comparison with monthly trend overlay and top pharmacists
- **Customer Intelligence** — RFM matrix heatmap, CLV distribution, churn analysis, cohort retention, segment strategy guide
- **Reports** — PDF (print-ready) and CSV export for 6 report types + bulk data export
- **Settings** — Theme, layout, and data management
- **About** — Platform documentation and data pipeline overview

### Analytics
- **RFM Analysis** — Recency × Frequency × Monetary scoring with 8 customer segments
- **Customer Lifetime Value (CLV)** — Segment-based lifespan projection
- **Churn Prediction** — 0–100 churn risk scoring
- **Customer Scoring** — Weighted value score (monetary 35% + frequency 30% + recency 35%)
- **ABC Analysis** — Pareto-based revenue concentration (A/B/C grades)
- **Cohort Retention** — First-purchase-month cohorts with retention rates
- **Customer Segmentation** — Champions, Loyal, Potential Loyalists, New, Promising, Need Attention, At Risk, Lost

### Visual Design
- **Glassmorphism** UI with backdrop blur
- **Dark & Light** themes (persisted)
- **Custom canvas chart library** — bar, horizontal bar, line, area, multi-line, donut, treemap, heatmap, stacked bar, radar, gauge (zero dependencies)
- **Professional tables** — sticky headers, hover effects, zebra rows, column sorting, resizable
- **Animated counters** on KPI cards
- **Responsive** — mobile, tablet, desktop
- **Arabic text** rendering with Cairo font
- **Smooth transitions** and page animations

### Tables (Everywhere)
- Search · Sort · Filter · Pagination (20/50/100/250/500/1000/All)
- Sticky headers · Hover effects · CSV export
- 14 sort modes: highest/lowest sales, invoice count, avg invoice, customer value, latest/oldest purchase, newest/oldest customer, A-Z/Z-A, score, churn

### Export
- **PDF Reports** — Executive, Customer, VIP, Inactive, One-Time, Branch (print-ready)
- **CSV Export** — All data types with UTF-8 BOM for Arabic Excel support
- **Print** — Print-optimized CSS

---

## Data Sources

5 pharmacy branch Excel files, each with 20 columns of invoice-level sales data:

| Branch | File | Records |
|--------|------|---------|
| المنشية (Al-Mansheya) | Book1.xlsx | 222 |
| ابوسليمان (Abu-Suleiman) | Book1.xlsx | 2,516 |
| قبلي (Qibli) | Book1.xlsx | 4,375 |
| اسكوت (Scott) | Book5.xlsx | 4,455 |
| شارع10 (Street 10) | Book5.xlsx | 4,114 |
| **Total** | | **15,682 invoices → 3,299 customers** |

### Columns
`كود البيع` (Sale Code) · `اسم العميل` (Customer Name) · `كود العميل` (Customer Code) · `التاريخ` (Date) · `المجموع` (Total) · `الخصم` (Discount) · `المدفوع` (Paid) · `الباقى` (Remaining) · `اسم البائع` (Pharmacist) · `المخزن` (Warehouse) · and more

### Data Processing
The Python script (`scripts/process_data.py`) performs:
1. **Extract** — Read all 5 Excel files via openpyxl
2. **Clean** — Normalize Arabic text (unify alef/yaa/taa-marbuta, remove diacritics/tatweel), extract phone numbers from name fields, clean display names
3. **Deduplicate** — Merge customers by phone number (primary) or normalized name (fallback); keep generic-name customers separate per branch
4. **Enrich** — Compute RFM scores, segments, CLV, churn risk, customer scores, purchase intervals, monthly trends
5. **Serve** — Generate optimized JSON: `customers.json`, `invoices.json`, `summary.json`, `branches.json`, `data-quality.json`

> **Data Note:** Product/category data (`المنتسب 1/2` columns) is empty in all source files. Top Categories and Top Products are marked as unavailable.

---

## Installation

### Prerequisites
- Python 3.10+ with `openpyxl` (for data processing only)
- Any modern browser (for the dashboard)

### Quick Start
```bash
# 1. Process the Excel data (generates JSON files)
pip install openpyxl
python scripts/process_data.py
python scripts/make_bundle.py   # generates data-bundle.js for offline use

# 2. Serve the dashboard
# Option A: Python
cd app && python -m http.server 8080

# Option B: Node
npx serve app

# Option C: VS Code Live Server
# Right-click app/index.html → Open with Live Server

# 3. Open http://localhost:8080
```

### Offline Mode (No Server Required)
The dashboard ships with an embedded data bundle (`app/data/data-bundle.js`) that contains all customer, invoice, and analytics data. This means you can **double-click `app/index.html` to open it directly in your browser** — no Python, no Node, no local server needed. Everything works offline via `file://` protocol.

If you re-process the data with `scripts/process_data.py`, run `scripts/make_bundle.py` afterwards to regenerate the embedded bundle.

---

## Running Locally

### Method 1: Static file server (recommended)
```bash
cd app
python -m http.server 8080
# → http://localhost:8080
```

### Method 2: Direct file access
Open `app/index.html` directly in a browser. Note: some browsers restrict `fetch()` on `file://` — use a local server if data doesn't load.

### Method 3: VS Code Live Server
1. Install the "Live Server" extension
2. Right-click `app/index.html` → "Open with Live Server"

---

## GitHub Pages Deployment

1. **Create a repository** and push the `app/` folder contents to the root (or a `docs/` folder):
```bash
git init
git add app/
git commit -m "Deploy Customer Intelligence Platform"
git branch -M main
git remote add origin https://github.com/USERNAME/REPO.git
git push -u origin main
```

2. **Enable GitHub Pages**:
   - Go to **Settings → Pages**
   - Source: **Deploy from a branch**
   - Branch: `main` / folder: `/app` (or `/root` if files are at root)
   - Save

3. Access at `https://USERNAME.github.io/REPO/`

> The dashboard uses **relative paths** (`data/`, `assets/`) so it works in subdirectories.

---

## Vercel Deployment

1. Push to GitHub (see above)

2. **Import to Vercel**:
   - Go to [vercel.com](https://vercel.com) → New Project → Import your repo
   - **Root Directory**: `app` ← مهم جداً! اختر فولدر `app`
   - **Framework Preset**: Other
   - **Build Command**: (leave empty)
   - **Output Directory**: (leave empty)
   - **Deploy**

3. The `vercel.json` file (already included in `app/`) handles caching headers for static assets. No build step needed — Vercel serves the files as-is.

> **مهم**: لازم تختار **Root Directory = `app`** على Vercel. لو اخترت الـ root بتاع الـ repo كله، الموقع مش هيشتغل لأن `index.html` جوه فولدر `app/`.

> **Note**: You MUST set **Root Directory = `app`** on Vercel. If you select the repo root, the site won't work because `index.html` lives inside the `app/` folder.

---

## Folder Structure

```
customer-intelligence-platform/
├── app/                          # Static dashboard (deployable)
│   ├── index.html                # Single-page app shell
│   ├── vercel.json               # Vercel config
│   ├── assets/
│   │   ├── css/
│   │   │   └── main.css          # Complete design system
│   │   └── js/
│   │       ├── core/
│   │       │   ├── utils.js      # Formatting & helpers
│   │       │   ├── store.js      # Data loading & state
│   │       │   ├── theme.js      # Dark/light toggle
│   │       │   ├── charts.js     # Canvas chart library
│   │       │   ├── table.js      # Data table component
│   │       │   ├── components.js # Shared UI components
│   │       │   ├── export.js     # CSV/Print/PDF export
│   │       │   └── router.js     # Hash router
│   │       ├── pages/
│   │       │   ├── overview.js
│   │       │   ├── customers.js
│   │       │   ├── customer-details.js
│   │       │   ├── one-time.js
│   │       │   ├── vip.js
│   │       │   ├── inactive.js
│   │       │   ├── data-quality.js
│   │       │   ├── branches.js
│   │       │   ├── intelligence.js
│   │       │   ├── reports.js
│   │       │   ├── settings.js
│   │       │   └── about.js
│   │       └── main.js           # Bootstrap
│   └── data/
│       ├── customers.json        # Customer master (3,299)
│       ├── invoices.json         # Invoice master (15,682)
│       ├── summary.json          # Executive KPIs & trends
│       ├── branches.json         # Branch analytics
│       └── data-quality.json     # Quality report
├── scripts/
│   └── process_data.py           # Data pipeline (Excel → JSON)
└── README.md
```

---

## Project Architecture

### Data Flow
```
Excel files (5 branches)
    │
    ▼
process_data.py (Python)
    │  ├── Read & merge
    │  ├── Normalize Arabic
    │  ├── Extract phones
    │  ├── Deduplicate
    │  ├── Compute RFM/CLV/churn/segments
    │  └── Generate JSON
    ▼
data/*.json (static files)
    │
    ▼
store.js (fetch + index)
    │
    ▼
router.js → pages/*.js → charts.js + table.js
    │
    ▼
Canvas charts + DOM tables (rendered)
```

### Design Patterns
- **Module pattern** — Each JS file is an IIFE exposing a namespace (`CIP.utils`, `CIP.store`, etc.)
- **Single global** — All modules hang off `window.CIP`
- **Hash routing** — `#/customers`, `#/vip`, `#/customer?id=XXX`
- **Reactive tables** — `CIP.table.create()` returns an API with `setData()`, `addFilter()`, `render()`
- **Canvas charts** — High-DPI aware, with tooltips, theming via CSS variables

---

## Customization

### Re-processing Data
Place new Excel files in the upload directory and re-run:
```bash
python scripts/process_data.py
```
Update the `BRANCH_FILES` list in the script to match your file names.

### Changing Theme Colors
Edit CSS variables in `app/assets/css/main.css`:
```css
:root {
  --primary: #2dd4bf;   /* Main accent */
  --accent: #fbbf24;    /* Secondary accent */
  --chart-1: #2dd4bf;   /* Chart palette */
  /* ... */
}
```

### Adjusting RFM Thresholds
Edit `build_customer_master()` in `process_data.py`:
```python
r_score = 5 if recency <= 7 else 4 if recency <= 14 ...
f_score = 5 if frequency >= 20 else ...
m_score = 5 if monetary >= 5000 else ...
is_vip = monetary >= 3000 and frequency >= 5
is_inactive = recency > 60 and not is_one_time
```

### Adding a Page
1. Create `app/assets/js/pages/mypage.js`:
```js
var CIP = window.CIP || (window.CIP = {});
CIP.pages = CIP.pages || {};
CIP.pages.mypage = function(container) {
  container.innerHTML = '<div class="page"><h1>My Page</h1></div>';
};
```
2. Add `<script src="assets/js/pages/mypage.js"></script>` to `index.html`
3. Register the route in `main.js`:
```js
CIP.router.register('/mypage', 'My Page', CIP.pages.mypage);
```
4. Add a nav item to the `NAV` array in `main.js`

---

## Performance

- **Lazy data loading** — JSON files fetched once, indexed in memory
- **Virtualized pagination** — Only renders visible rows (handles 15K+ invoices)
- **Debounced search** — 200ms delay prevents excessive filtering
- **Canvas charts** — Hardware-accelerated, high-DPI aware
- **No external dependencies** — Zero network requests for libraries (fonts optional)
- **Compact JSON** — Minified arrays, pretty-printed summary files

---

## Future Improvements

- [ ] Product/category analytics (requires item-level source data)
- [ ] Date range picker for global filtering
- [ ] Customer comparison mode (side-by-side)
- [ ] Predictive demand forecasting
- [ ] WhatsApp/SMS campaign integration
- [ ] Multi-language support (Arabic RTL mode)
- [ ] Real-time data sync via API
- [ ] Saved custom views & bookmarks
- [ ] Advanced cohort analysis (retention curves)

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5 · CSS3 · Vanilla JavaScript (ES6+) |
| Charts | Custom Canvas 2D API library |
| Data Processing | Python 3 · openpyxl |
| Data Storage | Static JSON files |
| Fonts | Inter (UI) · Cairo (Arabic) |
| Deployment | GitHub Pages · Vercel · Any static host |
| Dependencies | **Zero** (fully offline) |

---

## License

This project is provided as-is for the pharmacy chain's internal analytics use.

---

**Version 3.0** · Built as a Customer Intelligence Platform comparable to Power BI / Tableau / Metabase, while remaining a completely static website.
