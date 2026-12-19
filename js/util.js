// Formatting and small helpers.
export const CURRENCIES = {
  INR: { symbol: '₹', label: 'INR' },
  USD: { symbol: '$', label: 'USD' },
  EUR: { symbol: '€', label: 'EUR' },
  GBP: { symbol: '£', label: 'GBP' },
  AED: { symbol: 'AED ', label: 'AED' },
  AUD: { symbol: 'A$', label: 'AUD' },
  CAD: { symbol: 'C$', label: 'CAD' },
  SGD: { symbol: 'S$', label: 'SGD' },
  SAR: { symbol: 'SAR ', label: 'SAR' },
};

export function curSymbol(code) {
  return (CURRENCIES[code] || {}).symbol || (code ? code + ' ' : '');
}

const nf0 = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 1 });
const nf2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function isNum(v) { return typeof v === 'number' && isFinite(v); }

export function fmtNum(v, dp) {
  if (!isNum(v)) return 'N/A';
  const f = dp === 0 ? nf0 : dp === 2 ? nf2 : nf1;
  return f.format(v);
}

/** Indian short form: 1.8L, 45.6k, 2.4Cr */
export function fmtCompact(v) {
  if (!isNum(v)) return 'N/A';
  const a = Math.abs(v);
  if (a >= 1e7) return nf2.format(v / 1e7).replace(/\.00$/, '') + 'Cr';
  if (a >= 1e5) return nf2.format(v / 1e5).replace(/\.00$/, '') + 'L';
  if (a >= 1000) return nf1.format(v / 1000).replace(/\.0$/, '') + 'k';
  return nf0.format(v);
}

export function fmtMoney(v, currency, opts = {}) {
  if (!isNum(v)) return 'N/A';
  const s = curSymbol(currency);
  const body = opts.compact ? fmtCompact(v) : (opts.dp === 2 ? nf2.format(v) : nf0.format(Math.round(v)));
  return s + body;
}

export function fmtPct(v, dp = 1) {
  if (!isNum(v)) return 'N/A';
  return new Intl.NumberFormat('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: dp }).format(v) + '%';
}

export function fmtX(v, dp = 2) {
  if (!isNum(v)) return 'N/A';
  return nf2.format(v) + '×';
}

export function fmtRoas(v) {
  if (!isNum(v)) return 'N/A';
  return (v >= 10 ? nf1.format(v) : nf2.format(v)) + '×';
}

export function pctChange(cur, prev) {
  if (!isNum(cur) || !isNum(prev) || prev === 0) return null;
  return ((cur - prev) / Math.abs(prev)) * 100;
}

export function clamp(v, lo, hi) { return Math.min(hi, Math.max(lo, v)); }

export function safeDiv(a, b) {
  if (!isNum(a) || !isNum(b) || b === 0) return null;
  return a / b;
}

export function sum(arr, fn) {
  let t = 0;
  for (const x of arr) t += fn(x) || 0;
  return t;
}

export function groupBy(arr, keyFn) {
  const m = new Map();
  for (const x of arr) {
    const k = keyFn(x);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(x);
  }
  return m;
}

export function fmtDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${+d} ${months[+m - 1]} ${y}`;
}

export function fmtDateShort(iso) {
  if (!iso) return '—';
  const [,, d] = iso.split('-');
  const [, m] = iso.split('-');
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${+d} ${months[+m - 1]}`;
}

export function addDays(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(from, to) {
  const a = new Date(from + 'T00:00:00Z').getTime();
  const b = new Date(to + 'T00:00:00Z').getTime();
  return Math.round((b - a) / 86400000) + 1;
}

export function escapeHtml(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function download(filename, content, mime = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 500);
}

export function toCSV(headers, rows) {
  const esc = (v) => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
}

export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

export const PALETTE = ['#3b82f6', '#8b5cf6', '#10b981', '#f59e0b', '#f472b6', '#22d3ee', '#a3e635', '#fb923c', '#818cf8', '#94a3b8'];

export function colorFor(i) { return PALETTE[i % PALETTE.length]; }
