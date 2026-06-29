/* ============================================================
   charts.js — Lightweight canvas chart library
   Bar · Line · Area · Donut · Treemap · Heatmap · Stacked
   ============================================================ */
var CIP = window.CIP || (window.CIP = {});

CIP.charts = (function () {
  'use strict';
  const U = CIP.utils;

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }
  function palette() {
    const p = [];
    for (let i = 1; i <= 8; i++) p.push(cssVar('--chart-' + i) || '#2dd4bf');
    return p;
  }

  function setupCanvas(canvas, w, h) {
    const dpr = window.devicePixelRatio || 1;
    // Force canvas to fill its parent (.chart-box has width:100%)
    // Read parent width first (more reliable than canvas rect which may be intrinsic 300x150)
    let width = w;
    if (!width || width < 50) {
      const parent = canvas.parentElement;
      if (parent) {
        // Temporarily set canvas to 0 size so it doesn't constrain parent
        canvas.style.width = '0px';
        canvas.style.height = '0px';
        // Force reflow to get accurate parent width
        const prect = parent.getBoundingClientRect();
        width = prect.width;
      }
    }
    if (!width || width < 50) {
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
    }
    if (!width || width < 50) width = 600; // final fallback
    const height = h || 260;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = '100%';
    canvas.style.height = height + 'px';
    const ctx = canvas.getContext('2d');
    ctx.scale(dpr, dpr);
    return { ctx, width: width, height: height };
  }

  function niceMax(v) {
    if (v <= 0) return 10;
    const exp = Math.pow(10, Math.floor(Math.log10(v)));
    const f = v / exp;
    let nice;
    if (f <= 1) nice = 1;
    else if (f <= 2) nice = 2;
    else if (f <= 5) nice = 5;
    else nice = 10;
    return nice * exp;
  }

  function makeTooltip(canvas) {
    let tip = canvas.parentElement.querySelector('.chart-tooltip');
    if (!tip) {
      tip = document.createElement('div');
      tip.className = 'chart-tooltip';
      canvas.parentElement.appendChild(tip);
    }
    return tip;
  }

  function showTip(tip, x, y, html) {
    tip.innerHTML = html;
    tip.classList.add('show');
    const rect = tip.getBoundingClientRect();
    const parentRect = tip.parentElement.getBoundingClientRect();
    let left = x + 12;
    let top = y - rect.height - 8;
    if (left + rect.width > parentRect.width) left = x - rect.width - 12;
    if (top < 0) top = y + 12;
    tip.style.left = left + 'px';
    tip.style.top = top + 'px';
  }
  function hideTip(tip) { tip.classList.remove('show'); }

  // ─── Bar Chart ─────────────────────────────────────────────
  function bar(canvas, data, opts) {
    opts = opts || {};
    const { ctx, width, height } = setupCanvas(canvas, opts.width, opts.height);
    const pal = palette();
    const pad = { t: 16, r: 16, b: opts.rotateLabels ? 56 : 36, l: 56 };
    const cw = width - pad.l - pad.r;
    const ch = height - pad.t - pad.b;
    ctx.clearRect(0, 0, width, height);

    const vals = data.map(d => d.value);
    const maxV = niceMax(Math.max(0, ...vals, 1));
    const minV = opts.zeroBase === false ? Math.min(0, ...vals) : 0;
    const range = maxV - minV || 1;

    // grid + Y labels
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = cssVar('--grid-line');
    ctx.fillStyle = cssVar('--text-dim');
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const v = minV + (range * i / ticks);
      const y = pad.t + ch - (ch * i / ticks);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cw, y); ctx.stroke();
      ctx.fillText(U.fmtMoney(v), pad.l - 8, y);
    }

    // bars
    const n = data.length;
    const slot = cw / n;
    const bw = Math.min(slot * 0.6, 40);
    const tip = makeTooltip(canvas);
    const bars = [];
    for (let i = 0; i < n; i++) {
      const v = data[i].value;
      const bh = ((v - minV) / range) * ch;
      const x = pad.l + slot * i + (slot - bw) / 2;
      const y = pad.t + ch - bh;
      const color = data[i].color || (opts.gradient !== false ? pal[i % pal.length] : pal[0]);
      const g = ctx.createLinearGradient(0, y, 0, y + bh);
      g.addColorStop(0, color);
      g.addColorStop(1, color + '55');
      ctx.fillStyle = g;
      roundRect(ctx, x, y, bw, bh, 5);
      ctx.fill();
      bars.push({ x, y, w: bw, h: bh, label: data[i].label, value: v, color });
    }

    // X labels — improved for Arabic readability
    ctx.fillStyle = cssVar('--text-muted');
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    // Detect Arabic content → use Cairo font, allow longer labels before rotation
    const hasArabic = data.some(d => /[\u0600-\u06FF]/.test(String(d.label || '')));
    const fontPx = hasArabic ? 11 : 10;
    ctx.font = fontPx + 'px ' + (hasArabic ? 'Cairo' : 'Inter') + ', sans-serif';
    const maxLabelLen = hasArabic ? 12 : 8;
    // sparseLabels: show every Nth label to avoid overlap on many-bar charts
    const labelStep = opts.sparseLabels ? Math.max(1, Math.ceil(n / 8)) : 1;
    for (let i = 0; i < n; i++) {
      const x = pad.l + slot * i + slot / 2;
      let label = String(data[i].label || '');
      // Skip labels in sparse mode (except first and last always shown)
      if (opts.sparseLabels && i % labelStep !== 0 && i !== n - 1) continue;
      // Always rotate if rotateLabels set, or if labels would overlap
      const shouldRotate = opts.rotateLabels || (hasArabic && label.length > maxLabelLen) || (!hasArabic && label.length > 8);
      if (shouldRotate) {
        let displayLabel = label;
        if (displayLabel.length > 16) displayLabel = displayLabel.substring(0, 15) + '…';
        ctx.save(); ctx.translate(x, pad.t + ch + 6); ctx.rotate(-0.45);
        ctx.textAlign = 'right';
        ctx.fillText(displayLabel, 0, 0);
        ctx.restore();
      } else {
        let displayLabel = label;
        if (displayLabel.length > maxLabelLen) displayLabel = displayLabel.substring(0, maxLabelLen - 1) + '…';
        ctx.fillText(displayLabel, x, pad.t + ch + 8);
      }
    }

    // hover
    canvas.onmousemove = function (e) {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      let hit = null;
      for (const b of bars) {
        if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) { hit = b; break; }
      }
      if (hit) {
        showTip(tip, mx, my, '<div class="tt-label">' + U.escapeHtml(hit.label) + '</div><div class="tt-value">' + U.fmtMoneyFull(hit.value) + '</div>');
      } else hideTip(tip);
    };
    canvas.onmouseleave = () => hideTip(tip);
  }

  // ─── Horizontal Bar ────────────────────────────────────────
  function hbar(canvas, data, opts) {
    opts = opts || {};
    const { ctx, width, height } = setupCanvas(canvas, opts.width, opts.height);
    const pal = palette();
    // Detect Arabic → use Cairo font and wider default label area
    const hasArabic = data.some(d => /[\u0600-\u06FF]/.test(String(d.label || '')));
    const defaultLabelW = hasArabic ? 170 : 120;
    const pad = { t: 10, r: 20, b: 10, l: opts.labelWidth || defaultLabelW };
    const cw = width - pad.l - pad.r;
    const ch = height - pad.t - pad.b;
    ctx.clearRect(0, 0, width, height);
    const vals = data.map(d => d.value);
    const maxV = niceMax(Math.max(0, ...vals, 1));
    const n = data.length;
    const slot = ch / n;
    const bh = Math.min(slot * 0.6, 28);
    const tip = makeTooltip(canvas);
    const bars = [];
    const fontPx = hasArabic ? 12 : 11;
    ctx.font = fontPx + 'px ' + (hasArabic ? 'Cairo' : 'Inter') + ', sans-serif';
    for (let i = 0; i < n; i++) {
      const v = data[i].value;
      const bw = (v / maxV) * cw;
      const y = pad.t + slot * i + (slot - bh) / 2;
      const x = pad.l;
      const color = data[i].color || pal[i % pal.length];
      const g = ctx.createLinearGradient(x, 0, x + bw, 0);
      g.addColorStop(0, color + 'aa');
      g.addColorStop(1, color);
      ctx.fillStyle = g;
      roundRect(ctx, x, y, Math.max(bw, 1), bh, 4);
      ctx.fill();
      // label — measure actual width and truncate only if needed
      ctx.fillStyle = cssVar('--text-muted');
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      let label = String(data[i].label || '');
      const maxLabelW = pad.l - 10;
      // Truncate iteratively until it fits
      while (ctx.measureText(label).width > maxLabelW && label.length > 3) {
        label = label.substring(0, label.length - 2) + '…';
      }
      ctx.fillText(label, pad.l - 8, y + bh / 2);
      // value
      ctx.fillStyle = cssVar('--text');
      ctx.textAlign = 'left';
      ctx.fillText(U.fmtMoney(v), x + bw + 6, y + bh / 2);
      bars.push({ x, y, w: bw, h: bh, label: data[i].label, value: v });
    }
    canvas.onmousemove = function (e) {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      let hit = null;
      for (const b of bars) {
        if (mx >= b.x && mx <= b.x + b.w + 50 && my >= b.y && my <= b.y + b.h) { hit = b; break; }
      }
      if (hit) showTip(tip, mx, my, '<div class="tt-label">' + U.escapeHtml(hit.label) + '</div><div class="tt-value">' + U.fmtMoneyFull(hit.value) + '</div>');
      else hideTip(tip);
    };
    canvas.onmouseleave = () => hideTip(tip);
  }

  // ─── Line / Area Chart ─────────────────────────────────────
  function line(canvas, data, opts) {
    opts = opts || {};
    const { ctx, width, height } = setupCanvas(canvas, opts.width, opts.height);
    const color = opts.color || cssVar('--primary');
    const pad = { t: 16, r: 16, b: 30, l: 56 };
    const cw = width - pad.l - pad.r;
    const ch = height - pad.t - pad.b;
    ctx.clearRect(0, 0, width, height);
    const vals = data.map(d => d.value);
    const maxV = niceMax(Math.max(0, ...vals, 1));
    const minV = 0;
    const range = maxV - minV || 1;
    const n = data.length;

    // grid
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = cssVar('--grid-line');
    ctx.fillStyle = cssVar('--text-dim');
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const v = minV + (range * i / ticks);
      const y = pad.t + ch - (ch * i / ticks);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cw, y); ctx.stroke();
      ctx.fillText(U.fmtMoney(v), pad.l - 8, y);
    }

    const pts = [];
    for (let i = 0; i < n; i++) {
      const x = pad.l + (n === 1 ? cw / 2 : (cw * i / (n - 1)));
      const y = pad.t + ch - ((data[i].value - minV) / range) * ch;
      pts.push({ x, y, label: data[i].label, value: data[i].value });
    }

    // area fill
    if (opts.area !== false) {
      const g = ctx.createLinearGradient(0, pad.t, 0, pad.t + ch);
      g.addColorStop(0, color + '44');
      g.addColorStop(1, color + '00');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pad.t + ch);
      for (const p of pts) ctx.lineTo(p.x, p.y);
      ctx.lineTo(pts[pts.length - 1].x, pad.t + ch);
      ctx.closePath(); ctx.fill();
    }

    // line
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.5;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i < pts.length; i++) {
      if (i === 0) ctx.moveTo(pts[i].x, pts[i].y);
      else ctx.lineTo(pts[i].x, pts[i].y);
    }
    ctx.stroke();

    // points
    for (const p of pts) {
      ctx.fillStyle = cssVar('--surface-solid');
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = color; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.stroke();
    }

    // X labels (sparse)
    ctx.fillStyle = cssVar('--text-muted');
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.font = '10px Inter, sans-serif';
    const step = Math.max(1, Math.ceil(n / 8));
    for (let i = 0; i < n; i += step) {
      ctx.fillText(String(data[i].label || ''), pts[i].x, pad.t + ch + 8);
    }
    if ((n - 1) % step !== 0 && n > 1) ctx.fillText(String(data[n - 1].label || ''), pts[n - 1].x, pad.t + ch + 8);

    const tip = makeTooltip(canvas);
    canvas.onmousemove = function (e) {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left;
      let nearest = null, nd = Infinity;
      for (const p of pts) {
        const d = Math.abs(p.x - mx);
        if (d < nd) { nd = d; nearest = p; }
      }
      if (nearest && nd < 40) {
        // highlight
        ctx.clearRect(0, 0, width, height);
        // redraw quickly — re-call is simpler; but to keep perf, just show tip
        showTip(tip, nearest.x, nearest.y, '<div class="tt-label">' + U.escapeHtml(nearest.label) + '</div><div class="tt-value">' + U.fmtMoneyFull(nearest.value) + '</div>');
      } else hideTip(tip);
    };
    canvas.onmouseleave = () => hideTip(tip);
  }

  // ─── Multi-Line Chart ──────────────────────────────────────
  function multiline(canvas, series, opts) {
    opts = opts || {};
    const { ctx, width, height } = setupCanvas(canvas, opts.width, opts.height);
    const pal = palette();
    const pad = { t: 16, r: 16, b: 30, l: 56 };
    const cw = width - pad.l - pad.r;
    const ch = height - pad.t - pad.b;
    ctx.clearRect(0, 0, width, height);
    const labels = opts.labels || (series[0] && series[0].data.map(d => d.label)) || [];
    const allVals = [];
    series.forEach(s => s.data.forEach(d => allVals.push(d.value)));
    const maxV = niceMax(Math.max(0, ...allVals, 1));
    const range = maxV || 1;
    const n = labels.length;

    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = cssVar('--grid-line');
    ctx.fillStyle = cssVar('--text-dim');
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const v = (range * i / ticks);
      const y = pad.t + ch - (ch * i / ticks);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cw, y); ctx.stroke();
      ctx.fillText(U.fmtMoney(v), pad.l - 8, y);
    }

    const tip = makeTooltip(canvas);
    const allPts = [];
    series.forEach((s, si) => {
      const color = s.color || pal[si % pal.length];
      const pts = s.data.map((d, i) => ({
        x: pad.l + (n === 1 ? cw / 2 : (cw * i / (n - 1))),
        y: pad.t + ch - (d.value / range) * ch,
        label: d.label, value: d.value, series: s.name, color
      }));
      allPts.push({ pts, color, name: s.name });
      // area
      if (opts.area !== false) {
        const g = ctx.createLinearGradient(0, pad.t, 0, pad.t + ch);
        g.addColorStop(0, color + '33');
        g.addColorStop(1, color + '00');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pad.t + ch);
        for (const p of pts) ctx.lineTo(p.x, p.y);
        ctx.lineTo(pts[pts.length - 1].x, pad.t + ch);
        ctx.closePath(); ctx.fill();
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath();
      pts.forEach((p, i) => i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y));
      ctx.stroke();
      pts.forEach(p => {
        ctx.fillStyle = cssVar('--surface-solid');
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = color; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, Math.PI * 2); ctx.stroke();
      });
    });

    ctx.fillStyle = cssVar('--text-muted');
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.font = '10px Inter, sans-serif';
    const step = Math.max(1, Math.ceil(n / 8));
    for (let i = 0; i < n; i += step) ctx.fillText(String(labels[i] || ''), pad.l + (n === 1 ? cw / 2 : cw * i / (n - 1)), pad.t + ch + 8);

    canvas.onmousemove = function (e) {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      let nearest = null, nd = Infinity;
      for (const s of allPts) for (const p of s.pts) {
        const d = Math.abs(p.x - mx);
        if (d < nd) { nd = d; nearest = p; }
      }
      if (nearest && nd < 40) {
        let html = '<div class="tt-label">' + U.escapeHtml(nearest.label) + '</div>';
        // show all series values at this x
        const idx = allPts[0].pts.indexOf(allPts[0].pts.find(p => p.x === nearest.x));
        for (const s of allPts) {
          html += '<div style="color:' + s.color + '">' + U.escapeHtml(s.name) + ': ' + U.fmtMoneyFull(s.pts[idx].value) + '</div>';
        }
        showTip(tip, nearest.x, my, html);
      } else hideTip(tip);
    };
    canvas.onmouseleave = () => hideTip(tip);
  }

  // ─── Donut / Pie ───────────────────────────────────────────
  function donut(canvas, data, opts) {
    opts = opts || {};
    const { ctx, width, height } = setupCanvas(canvas, opts.width, opts.height);
    const pal = palette();
    ctx.clearRect(0, 0, width, height);
    const cx = width / 2, cy = height / 2;
    const outer = Math.min(width, height) / 2 - 10;
    const inner = opts.pie ? 0 : outer * 0.62;
    const total = data.reduce((s, d) => s + d.value, 0) || 1;
    const tip = makeTooltip(canvas);
    let angle = -Math.PI / 2;
    const slices = [];

    data.forEach((d, i) => {
      const a = (d.value / total) * Math.PI * 2;
      const color = d.color || pal[i % pal.length];
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, outer, angle, angle + a);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      slices.push({ start: angle, end: angle + a, label: d.label, value: d.value, color, pct: (d.value / total * 100) });
      angle += a;
    });

    if (inner > 0) {
      ctx.beginPath();
      ctx.arc(cx, cy, inner, 0, Math.PI * 2);
      ctx.fillStyle = cssVar('--surface-solid');
      ctx.fill();
      // center text
      if (opts.centerLabel) {
        ctx.fillStyle = cssVar('--text');
        ctx.font = 'bold 20px Inter, sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(opts.centerLabel, cx, cy - 8);
        if (opts.centerSub) {
          ctx.fillStyle = cssVar('--text-muted');
          ctx.font = '11px Inter, sans-serif';
          ctx.fillText(opts.centerSub, cx, cy + 14);
        }
      }
    }

    canvas.onmousemove = function (e) {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left - cx, my = e.clientY - r.top - cy;
      const dist = Math.sqrt(mx * mx + my * my);
      if (dist >= inner && dist <= outer) {
        let a = Math.atan2(my, mx);
        if (a < -Math.PI / 2) a += Math.PI * 2;
        let hit = null;
        for (const s of slices) {
          let sa = s.start; if (sa < -Math.PI / 2) sa += Math.PI * 2;
          let ea = s.end; if (ea < -Math.PI / 2) ea += Math.PI * 2;
          if (a >= sa && a <= ea) { hit = s; break; }
        }
        if (hit) showTip(tip, e.clientX - r.left, e.clientY - r.top, '<div class="tt-label">' + U.escapeHtml(hit.label) + '</div><div class="tt-value">' + U.fmtMoneyFull(hit.value) + ' (' + hit.pct.toFixed(1) + '%)</div>');
        else hideTip(tip);
      } else hideTip(tip);
    };
    canvas.onmouseleave = () => hideTip(tip);
  }

  // ─── Treemap ───────────────────────────────────────────────
  function treemap(canvas, data, opts) {
    opts = opts || {};
    const { ctx, width, height } = setupCanvas(canvas, opts.width, opts.height);
    const pal = palette();
    ctx.clearRect(0, 0, width, height);
    const total = data.reduce((s, d) => s + d.value, 0) || 1;
    const pad = 2;
    const tip = makeTooltip(canvas);
    const rects = [];

    function sliceAndDice(items, x, y, w, h, depth) {
      items.sort((a, b) => b.value - a.value);
      if (items.length === 0) return;
      if (items.length === 1) {
        rects.push({ x, y, w, h, label: items[0].label, value: items[0].value, color: items[0].color || pal[rects.length % pal.length] });
        return;
      }
      const horizontal = w >= h;
      let cum = 0;
      let i = 0;
      while (i < items.length) {
        let rowSum = 0;
        let j = i;
        const half = (horizontal ? w : h) / 2;
        while (j < items.length && rowSum < total * (half / (horizontal ? w : h)) * 0.01) {
          rowSum += items[j].value; j++;
          if (j - i >= 1 && rowSum / total * (horizontal ? w : h) > (horizontal ? w : h) * 0.5) break;
        }
        // simple split: first half vs rest
        break;
      }
      // simpler approach: proportional split one at a time alternating
      let pos = 0;
      for (let k = 0; k < items.length; k++) {
        const frac = items[k].value / total;
        if (horizontal) {
          const sw = w * frac;
          rects.push({ x: x + pos, y, w: sw - pad, h: h - pad, label: items[k].label, value: items[k].value, color: items[k].color || pal[k % pal.length] });
          pos += sw;
        } else {
          const sh = h * frac;
          rects.push({ x, y: y + pos, w: w - pad, h: sh - pad, label: items[k].label, value: items[k].value, color: items[k].color || pal[k % pal.length] });
          pos += sh;
        }
      }
    }
    sliceAndDice(data.slice(), 4, 4, width - 8, height - 8, 0);

    for (const r of rects) {
      ctx.fillStyle = r.color + 'cc';
      roundRect(ctx, r.x, r.y, r.w, r.h, 4);
      ctx.fill();
      // label if big enough
      if (r.w > 50 && r.h > 24) {
        ctx.fillStyle = '#fff';
        ctx.font = 'bold 11px Inter, sans-serif';
        ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        let label = String(r.label || '');
        if (label.length > 12) label = label.substring(0, 11) + '…';
        ctx.fillText(label, r.x + 6, r.y + 5);
        if (r.h > 40) {
          ctx.font = '10px Inter, sans-serif';
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.fillText(U.fmtMoney(r.value), r.x + 6, r.y + 20);
        }
      }
    }

    canvas.onmousemove = function (e) {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      let hit = null;
      for (const rc of rects) {
        if (mx >= rc.x && mx <= rc.x + rc.w && my >= rc.y && my <= rc.y + rc.h) { hit = rc; break; }
      }
      if (hit) showTip(tip, mx, my, '<div class="tt-label">' + U.escapeHtml(hit.label) + '</div><div class="tt-value">' + U.fmtMoneyFull(hit.value) + ' (' + (hit.value / total * 100).toFixed(1) + '%)</div>');
      else hideTip(tip);
    };
    canvas.onmouseleave = () => hideTip(tip);
  }

  // ─── Heatmap (calendar-style grid) ─────────────────────────
  function heatmap(container, data, opts) {
    opts = opts || {};
    container.innerHTML = '';
    const pal = palette();
    const maxV = Math.max(0, ...data.map(d => d.value), 1);
    const grid = document.createElement('div');
    grid.className = 'heatmap-grid';
    if (opts.cols) grid.style.gridTemplateColumns = 'repeat(' + opts.cols + ', 1fr)';
    else grid.style.gridTemplateColumns = 'repeat(' + Math.ceil(Math.sqrt(data.length)) + ', 1fr)';

    data.forEach((d, i) => {
      const cell = document.createElement('div');
      cell.className = 'heatmap-cell';
      const intensity = d.value / maxV;
      const color = d.color || pal[i % pal.length];
      cell.style.background = color + Math.round(intensity * 255).toString(16).padStart(2, '0');
      cell.style.aspectRatio = opts.aspect || '1.6';
      cell.style.minHeight = '28px';
      cell.textContent = d.label || '';
      cell.title = (d.label || '') + ': ' + U.fmtMoneyFull(d.value);
      grid.appendChild(cell);
    });
    container.appendChild(grid);
  }

  // ─── Heatmap 2D (day x hour) ───────────────────────────────
  function heatmap2D(container, rows, cols, getValue, opts) {
    opts = opts || {};
    container.innerHTML = '';
    const baseColor = opts.color || cssVar('--primary');
    let maxV = 0;
    const matrix = [];
    for (let r = 0; r < rows.length; r++) {
      matrix[r] = [];
      for (let c = 0; c < cols.length; c++) {
        const v = getValue(r, c);
        matrix[r][c] = v;
        if (v > maxV) maxV = v;
      }
    }
    maxV = maxV || 1;
    const wrap = document.createElement('div');
    wrap.style.display = 'grid';
    wrap.style.gridTemplateColumns = '60px repeat(' + cols.length + ', 1fr)';
    wrap.style.gap = '3px';
    // header row
    wrap.appendChild(document.createElement('div'));
    for (let c = 0; c < cols.length; c++) {
      const h = document.createElement('div');
      h.style.fontSize = '0.62rem';
      h.style.color = cssVar('--text-dim');
      h.style.textAlign = 'center';
      h.textContent = cols[c];
      wrap.appendChild(h);
    }
    for (let r = 0; r < rows.length; r++) {
      const rl = document.createElement('div');
      rl.style.fontSize = '0.68rem';
      rl.style.color = cssVar('--text-muted');
      rl.style.display = 'flex';
      rl.style.alignItems = 'center';
      rl.textContent = rows[r];
      wrap.appendChild(rl);
      for (let c = 0; c < cols.length; c++) {
        const v = matrix[r][c];
        const intensity = v / maxV;
        const cell = document.createElement('div');
        cell.className = 'heatmap-cell';
        cell.style.background = baseColor + Math.round(intensity * 230 + 25).toString(16).padStart(2, '0');
        cell.style.minHeight = '24px';
        cell.title = rows[r] + ' · ' + cols[c] + ': ' + U.fmtMoneyFull(v);
        if (v > 0 && intensity > 0.15) {
          cell.textContent = U.fmtMoney(v);
          cell.style.color = intensity > 0.5 ? '#fff' : cssVar('--text');
        }
        wrap.appendChild(cell);
      }
    }
    container.appendChild(wrap);
  }

  // ─── Stacked Bar ───────────────────────────────────────────
  function stackedBar(canvas, labels, series, opts) {
    opts = opts || {};
    const { ctx, width, height } = setupCanvas(canvas, opts.width, opts.height);
    const pal = palette();
    const pad = { t: 16, r: 16, b: 30, l: 56 };
    const cw = width - pad.l - pad.r;
    const ch = height - pad.t - pad.b;
    ctx.clearRect(0, 0, width, height);
    let maxV = 0;
    for (let i = 0; i < labels.length; i++) {
      let s = 0;
      for (const ser of series) s += ser.values[i] || 0;
      if (s > maxV) maxV = s;
    }
    maxV = niceMax(maxV || 1);
    ctx.font = '11px Inter, sans-serif';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.strokeStyle = cssVar('--grid-line');
    ctx.fillStyle = cssVar('--text-dim');
    const ticks = 5;
    for (let i = 0; i <= ticks; i++) {
      const v = (maxV * i / ticks);
      const y = pad.t + ch - (ch * i / ticks);
      ctx.beginPath(); ctx.moveTo(pad.l, y); ctx.lineTo(pad.l + cw, y); ctx.stroke();
      ctx.fillText(U.fmtMoney(v), pad.l - 8, y);
    }
    const n = labels.length;
    const slot = cw / n;
    const bw = Math.min(slot * 0.55, 36);
    const tip = makeTooltip(canvas);
    const bars = [];
    for (let i = 0; i < n; i++) {
      let yBase = pad.t + ch;
      const segs = [];
      for (let s = 0; s < series.length; s++) {
        const v = series[s].values[i] || 0;
        const bh = (v / maxV) * ch;
        const x = pad.l + slot * i + (slot - bw) / 2;
        const y = yBase - bh;
        ctx.fillStyle = series[s].color || pal[s % pal.length];
        roundRect(ctx, x, y, bw, bh, s === series.length - 1 ? 4 : 0);
        ctx.fill();
        segs.push({ name: series[s].name, value: v, color: series[s].color || pal[s % pal.length] });
        yBase = y;
      }
      bars.push({ x: pad.l + slot * i + (slot - bw) / 2, w: bw, y: pad.t, h: ch, label: labels[i], segs });
    }
    ctx.fillStyle = cssVar('--text-muted');
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.font = '10px Inter, sans-serif';
    const step = Math.max(1, Math.ceil(n / 12));
    for (let i = 0; i < n; i += step) {
      let label = String(labels[i] || '');
      if (label.length > 8) label = label.substring(0, 7) + '…';
      ctx.fillText(label, pad.l + slot * i + slot / 2, pad.t + ch + 8);
    }
    canvas.onmousemove = function (e) {
      const r = canvas.getBoundingClientRect();
      const mx = e.clientX - r.left, my = e.clientY - r.top;
      let hit = null;
      for (const b of bars) {
        if (mx >= b.x && mx <= b.x + b.w && my >= b.y && my <= b.y + b.h) { hit = b; break; }
      }
      if (hit) {
        let html = '<div class="tt-label">' + U.escapeHtml(hit.label) + '</div>';
        let total = 0;
        for (const sg of hit.segs) { html += '<div style="color:' + sg.color + '">' + U.escapeHtml(sg.name) + ': ' + U.fmtMoneyFull(sg.value) + '</div>'; total += sg.value; }
        html += '<div class="tt-value">Total: ' + U.fmtMoneyFull(total) + '</div>';
        showTip(tip, mx, my, html);
      } else hideTip(tip);
    };
    canvas.onmouseleave = () => hideTip(tip);
  }

  // ─── Radar (RFM) ───────────────────────────────────────────
  function radar(canvas, axes, values, opts) {
    opts = opts || {};
    const { ctx, width, height } = setupCanvas(canvas, opts.width, opts.height);
    const color = opts.color || cssVar('--primary');
    const cx = width / 2, cy = height / 2;
    const R = Math.min(width, height) / 2 - 36;
    ctx.clearRect(0, 0, width, height);
    const n = axes.length;
    // grid rings
    ctx.strokeStyle = cssVar('--grid-line');
    ctx.fillStyle = cssVar('--text-dim');
    ctx.font = '10px Inter, sans-serif';
    for (let ring = 1; ring <= 5; ring++) {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.PI * 2 * i / n);
        const r = R * ring / 5;
        const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.closePath(); ctx.stroke();
    }
    // axes + labels
    ctx.fillStyle = cssVar('--text-muted');
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.PI * 2 * i / n);
      ctx.strokeStyle = cssVar('--grid-line');
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
      ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(axes[i], cx + Math.cos(a) * (R + 16), cy + Math.sin(a) * (R + 16));
    }
    // data polygon
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.PI * 2 * i / n);
      const r = R * (values[i] / (opts.max || 5));
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = color + '33'; ctx.fill();
    ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.stroke();
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.PI * 2 * i / n);
      const r = R * (values[i] / (opts.max || 5));
      const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill();
    }
  }

  // ─── Gauge (score) ─────────────────────────────────────────
  function gauge(canvas, value, opts) {
    opts = opts || {};
    const { ctx, width, height } = setupCanvas(canvas, opts.width, opts.height);
    const cx = width / 2, cy = height * 0.72;
    const R = Math.min(width / 2 - 10, height - 30);
    ctx.clearRect(0, 0, width, height);
    const start = Math.PI * 0.75, end = Math.PI * 2.25;
    // track
    ctx.strokeStyle = cssVar('--surface-hover');
    ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(cx, cy, R, start, end); ctx.stroke();
    // value
    const val = Math.max(0, Math.min(100, value));
    const color = value >= 80 ? cssVar('--success') : value >= 50 ? cssVar('--warning') : cssVar('--danger');
    ctx.strokeStyle = color;
    ctx.beginPath(); ctx.arc(cx, cy, R, start, start + (end - start) * (val / 100)); ctx.stroke();
    // text
    ctx.fillStyle = cssVar('--text');
    ctx.font = 'bold 26px Inter, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(Math.round(value), cx, cy - 4);
    ctx.fillStyle = cssVar('--text-muted');
    ctx.font = '11px Inter, sans-serif';
    ctx.fillText(opts.label || '', cx, cy + 18);
  }

  function roundRect(ctx, x, y, w, h, r) {
    if (h < 0) { y += h; h = -h; }
    r = Math.min(r, w / 2, h / 2);
    if (r < 0) r = 0;
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  return {
    bar: bar,
    hbar: hbar,
    line: line,
    multiline: multiline,
    donut: donut,
    treemap: treemap,
    heatmap: heatmap,
    heatmap2D: heatmap2D,
    stackedBar: stackedBar,
    radar: radar,
    gauge: gauge,
    roundRect: roundRect,
  };
})();
