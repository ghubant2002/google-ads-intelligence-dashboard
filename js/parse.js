// Value parsers with zero/blank safety.

export function parseNum(value, opts = {}) {
  if (value == null) return null;
  if (typeof value === 'number') return isFinite(value) ? value : null;
  let s = String(value).trim();
  if (!s) return null;
  if (/^(n\/?a|na|null|none|-|–|—|)$/i.test(s)) return null;
  s = s.replace(/\u00a0/g, ' ');
  const negative = /^\(.*\)$/.test(s);
  if (negative) s = s.slice(1, -1);
  s = s.replace(/[₹$€£¥]/g, '')
    .replace(/\b(INR|USD|EUR|GBP|AED|AUD|CAD|SGD|SAR)\b/gi, '')
    .replace(/%/g, '')
    .replace(/,/g, '')
    .replace(/\s+/g, '');
  if (!s || !/^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(s)) return null;
  let n = parseFloat(s);
  if (!isFinite(n)) return null;
  if (negative) n = -Math.abs(n);
  return n;
}

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };

function iso(y, m, d) {
  if (!y || !m || !d) return null;
  y = +y; m = +m; d = +d;
  if (y < 100) y += 2000;
  if (y < 2000 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

export function parseISODate(value) {
  if (!value) return null;
  const s = String(value).trim();
  if (!s) return null;
  let m;
  // 2024-01-31 | 2024/01/31 | 2024.01.31  (also handles timestamps)
  if ((m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[ T].*)?$/))) return iso(m[1], m[2], m[3]);
  // 31 Jan 2024 | 31-Jan-2024 | Jan 31, 2024 | Jan 31 2024
  if ((m = s.match(/^(\d{1,2})[\s\-/]+([A-Za-z]{3,9})[\s,\-/]+(\d{2,4})$/))) {
    const mo = MONTHS[m[2].slice(0, 3).toLowerCase()];
    if (mo) return iso(m[3], mo, m[1]);
  }
  if ((m = s.match(/^([A-Za-z]{3,9})[\s\-/.]+(\d{1,2}),?[\s\-/.]*(\d{2,4})$/))) {
    const mo = MONTHS[m[1].slice(0, 3).toLowerCase()];
    if (mo) return iso(m[3], mo, m[2]);
  }
  // 31/01/2024, 01/31/2024, 31-01-24
  if ((m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})$/))) {
    let a = +m[1], b = +m[2], y = m[3];
    if (a > 12 && b <= 12) return iso(y, b, a);
    if (b > 12 && a <= 12) return iso(y, a, b);
    // ambiguous: Google Ads exports in most locales use day-first
    return iso(y, b, a);
  }
  // 20240131
  if ((m = s.match(/^(\d{4})(\d{2})(\d{2})$/))) return iso(m[1], m[2], m[3]);
  // last resort: Date.parse (no timezone surprises for date-only strings)
  const t = Date.parse(s);
  if (!isNaN(t)) {
    const d = new Date(t);
    return iso(d.getFullYear(), d.getMonth() + 1, d.getDate());
  }
  return null;
}
