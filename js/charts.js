// Lightweight dependency-free SVG charts.
import { colorFor, fmtCompact, escapeHtml, fmtDateShort, isNum } from './util.js';

let uidCounter = 0;
const uid = (p) => `${p}-${++uidCounter}`;

export function sparkline(values, color = '#3b82f6', w = 130, h = 34) {
  const vals = values.filter(isNum);
  if (vals.length < 2) return '';
  const min = Math.min(...vals), max = Math.max(...vals);
  const span = max - min || 1;
  const step = w / (vals.length - 1);
  const pts = vals.map((v, i) => [i * step, h - 3 - ((v - min) / span) * (h - 8)]);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
  const area = `${d} L${w},${h} L0,${h} Z`;
  const id = uid('sp');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="${id}" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0%" stop-color="${color}" stop-opacity=".28"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/>
    </linearGradient></defs>
    <path d="${area}" fill="url(#${id})"/>
    <path d="${d}" fill="none" stroke="${color}" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
  </svg>`;
}

export function gauge(score, opts = {}) {
  const size = opts.size || 168, r = size / 2 - 13, c = size / 2;
  const circ = 2 * Math.PI * r;
  const v = isNum(score) ? Math.max(0, Math.min(100, score)) : 0;
  const color = opts.color || (v >= 80 ? '#10b981' : v >= 65 ? '#34d399' : v >= 50 ? '#f59e0b' : '#f87171');
  const id = uid('g');
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="Health score ${v} of 100">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${color}" stop-opacity=".7"/><stop offset="100%" stop-color="${color}"/>
    </linearGradient></defs>
    <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="rgba(148,163,184,.16)" stroke-width="11"/>
    <circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="url(#${id})" stroke-width="11" stroke-linecap="round"
      stroke-dasharray="${(circ * v) / 100} ${circ}" transform="rotate(-90 ${c} ${c})"/>
    ${isNum(score) ? `<text x="${c}" y="${c - 2}" text-anchor="middle" fill="currentColor" font-size="${size * 0.24}" font-weight="650" font-family="inherit" letter-spacing="-1">${v}</text>
    <text x="${c}" y="${c + 19}" text-anchor="middle" fill="#8c9ab4" font-size="10.5" font-family="inherit">out of 100</text>` : `<text x="${c}" y="${c}" text-anchor="middle" fill="#8c9ab4" font-size="13">N/A</text>`}
  </svg>`;
}

export function donut(items, opts = {}) {
  const size = opts.size || 230, thickness = opts.thickness || 26, r = size / 2 - thickness / 2 - 2, c = size / 2;
  const total = items.reduce((a, b) => a + Math.max(0, b.value), 0);
  if (!total) return `<div class="empty"><b>No spend in this period</b>Nothing to chart yet.</div>`;
  const circ = 2 * Math.PI * r;
  let offset = 0;
  const arcs = items.map((it, i) => {
    const frac = Math.max(0, it.value) / total;
    const len = frac * circ;
    const el = `<circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="${it.color || colorFor(i)}" stroke-width="${thickness}"
      stroke-dasharray="${len - 1.5} ${circ - len + 1.5}" stroke-dashoffset="${-offset}"
      transform="rotate(-90 ${c} ${c})" style="cursor:pointer"><title>${escapeHtml(it.label)}: ${fmtCompact(it.value)} (${(frac * 100).toFixed(1)}%)</title></circle>`;
    offset += len;
    return el;
  }).join('');
  const center = opts.center === false ? '' : `
    <text class="chart-primary" x="${c}" y="${c - 4}" text-anchor="middle" font-size="19" font-weight="650" font-family="inherit" letter-spacing="-.5">${escapeHtml(opts.centerValue || fmtCompact(total))}</text>
    <text class="chart-muted" x="${c}" y="${c + 13}" text-anchor="middle" font-size="10" font-family="inherit">${escapeHtml(opts.centerLabel || 'total')}</text>`;
  return `<div class="chart"><svg viewBox="0 0 ${size} ${size}" width="100%" style="max-width:${size}px" role="img" aria-label="${escapeHtml(opts.aria || 'Donut chart')}">${arcs}${center}</svg></div>`;
}

export function lineChart({ labels, series, height = 300, yFmt = (v) => fmtCompact(v), area = true, zeroBase = true }) {
  const W = 720, H = height, pad = { l: 56, r: 16, t: 16, b: 30 };
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  const all = series.flatMap((s) => s.values.filter(isNum));
  if (!labels.length || !all.length) return `<div class="empty"><b>No data points</b>There is no trend to draw for this selection.</div>`;
  let max = Math.max(...all), min = zeroBase ? 0 : Math.min(...all);
  if (max === min) max = min + 1;
  const span = max - min;
  const x = (i) => pad.l + (labels.length === 1 ? iw / 2 : (i / (labels.length - 1)) * iw);
  const y = (v) => pad.t + ih - ((v - min) / span) * ih;
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const gy = pad.t + ih - f * ih;
    return `<line x1="${pad.l}" y1="${gy}" x2="${W - pad.r}" y2="${gy}" class="gridline"/>
      <text class="chart-muted" x="${pad.l - 9}" y="${gy + 3.5}" text-anchor="end">${escapeHtml(yFmt(min + f * span))}</text>`;
  }).join('');
  const step = Math.max(1, Math.ceil(labels.length / 7));
  const xLabels = labels.map((l, i) => {
    if (!(i % step === 0 || i === labels.length - 1)) return '';
    const anchor = i === 0 ? 'start' : i === labels.length - 1 ? 'end' : 'middle';
    return `<text class="chart-muted" x="${x(i)}" y="${H - 9}" text-anchor="${anchor}">${escapeHtml(fmtDateShort(l))}</text>`;
  }).join('');
  const paths = series.map((s, si) => {
    const color = s.color || colorFor(si);
    const valid = s.values.map((v, i) => (isNum(v) ? [x(i), y(v), v, i] : null)).filter(Boolean);
    if (!valid.length) return '';
    const d = valid.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
    const id = uid('ln');
    const fill = area && si === 0 ? `<path d="${d} L${valid[valid.length - 1][0]},${pad.t + ih} L${valid[0][0]},${pad.t + ih} Z" fill="url(#${id})" stroke="none"/>
      <defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity=".22"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>` : '';
    const dots = valid.length <= 45
      ? valid.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="2.6" fill="${color}" stroke="var(--surface)" stroke-width="1"><title>${escapeHtml((s.name ? s.name + ' — ' : '') + fmtDateShort(labels[p[3]]) + ': ' + yFmt(p[2]))}</title></circle>`).join('')
      : '';
    return `${fill}<path d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" stroke-dasharray="${s.dashed ? '5 4' : 'none'}"/>${dots}`;
  }).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Line chart">${grid}${xLabels}${paths}</svg></div>`;
}

export function scatter({ points, xFmt = (v) => fmtCompact(v), yFmt = (v) => (isNum(v) ? v.toFixed(1) + '×' : 'N/A'), height = 300 }) {
  const W = 720, H = height, pad = { l: 56, r: 18, t: 18, b: 40 };
  const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
  if (!points.length) return `<div class="empty"><b>No points to plot</b>ROAS needs both cost and conversion value.</div>`;
  const xs = points.map((p) => p.x), ys = points.map((p) => p.y);
  const xMax = Math.max(...xs) * 1.12 || 1;
  const yMax = Math.max(...ys, 1) * 1.15;
  const sizes = points.map((p) => p.value || 0);
  const maxSize = Math.max(...sizes, 1);
  const x = (v) => pad.l + (v / xMax) * iw;
  const y = (v) => pad.t + ih - (Math.max(0, v) / yMax) * ih;
  const grid = [0, 0.25, 0.5, 0.75, 1].map((f) => {
    const gy = pad.t + ih - f * ih;
    return `<line x1="${pad.l}" y1="${gy}" x2="${W - pad.r}" y2="${gy}" class="gridline"/>
      <text class="chart-muted" x="${pad.l - 9}" y="${gy + 3.5}" text-anchor="end">${escapeHtml(yFmt(yMax * f))}</text>`;
  }).join('');
  const avgX = xs.reduce((a, b) => a + b, 0) / xs.length;
  const avgY = ys.reduce((a, b) => a + b, 0) / ys.length;
  const dots = points.map((p, i) => {
    const r = 6 + Math.sqrt((p.value || 0) / maxSize) * 16;
    return `<circle cx="${x(p.x)}" cy="${y(p.y)}" r="${r}" fill="${p.color || colorFor(i)}" fill-opacity=".28" stroke="${p.color || colorFor(i)}" stroke-width="1.4" style="cursor:pointer">
      <title>${escapeHtml(p.label)}: spend ${escapeHtml(xFmt(p.x))}, ROAS ${escapeHtml(yFmt(p.y))}</title></circle>
      <text class="chart-muted" x="${x(p.x)}" y="${y(p.y) - r - 3}" text-anchor="middle" font-size="9.5">${escapeHtml(p.short || '')}</text>`;
  }).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Spend versus ROAS scatter plot">
    ${grid}
    <line x1="${x(avgX)}" y1="${pad.t}" x2="${x(avgX)}" y2="${pad.t + ih}" stroke="rgba(148,163,184,.3)" stroke-dasharray="4 4"/>
    <line x1="${pad.l}" y1="${y(avgY)}" x2="${W - pad.r}" y2="${y(avgY)}" stroke="rgba(148,163,184,.3)" stroke-dasharray="4 4"/>
    ${dots}
    <text class="chart-muted" x="${W - pad.r}" y="${H - 8}" text-anchor="end" font-size="10">Spend →</text>
    <text class="chart-muted" x="12" y="${pad.t + 10}" font-size="10" transform="rotate(-90 12 ${pad.t + 10})">ROAS →</text>
  </svg></div>`;
}

export function barRows(items, opts = {}) {
  const total = opts.total ?? items.reduce((a, b) => a + b.value, 0);
  const max = Math.max(...items.map((i) => i.value), 1);
  return items.map((it, i) => {
    const pct = total ? (it.value / total) * 100 : 0;
    return `<div class="bar-row">
      <span class="lab" title="${escapeHtml(it.label)}">${escapeHtml(it.label)}</span>
      <span class="bar-track"><i style="width:${Math.max(2, (it.value / max) * 100)}%;background:${it.color || colorFor(i)}"></i></span>
      <span class="val">${escapeHtml(opts.fmt ? opts.fmt(it) : fmtCompact(it.value) + ' · ' + pct.toFixed(0) + '%')}</span>
    </div>`;
  }).join('');
}

export function legend(items) {
  return `<div class="legend">${items.map((it, i) => `<span><i style="background:${it.color || colorFor(i)}"></i>${escapeHtml(it.label)}</span>`).join('')}</div>`;
}
