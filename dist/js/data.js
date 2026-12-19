// CSV parsing, flexible column mapping, validation and normalization.
import { parseNum, parseISODate } from './parse.js';

export const FIELDS = [
  { key: 'date', label: 'Date', required: true, aliases: ['date', 'day', 'reporting date', 'date utc', 'date (utc)', 'start date'] },
  { key: 'campaign', label: 'Campaign', required: true, aliases: ['campaign', 'campaign name', 'campaigns', 'campaign names'] },
  { key: 'impressions', label: 'Impressions', required: true, aliases: ['impressions', 'impr', 'impr.', 'impressions count'] },
  { key: 'clicks', label: 'Clicks', required: true, aliases: ['clicks', 'clicks count'] },
  { key: 'cost', label: 'Cost / Spend', required: true, aliases: ['cost', 'cost (inr)', 'cost (usd)', 'spend', 'amount spent', 'cost inr', 'ad spend', 'total cost'] },
  { key: 'currency', label: 'Currency', required: true, aliases: ['currency', 'currency code', 'currency symbol'] },
  { key: 'conversions', label: 'Conversions', required: false, aliases: ['conversions', 'conv', 'conv.', 'all conversions', 'conversion count'] },
  { key: 'conversionValue', label: 'Conversion Value', required: false, aliases: ['conversion value', 'conversion value (inr)', 'conversion value (usd)', 'revenue', 'conv. value', 'conv value', 'total conversion value'] },
  { key: 'campaignType', label: 'Campaign Type', required: false, aliases: ['campaign type', 'type', 'advertising channel type', 'campaign advertising channel type', 'channel type'] },
  { key: 'objective', label: 'Campaign Objective', required: false, aliases: ['campaign objective', 'objective', 'goal', 'campaign goal'] },
  { key: 'adGroup', label: 'Ad Group', required: false, aliases: ['ad group', 'adgroup', 'ad group name', 'ad group name'] },
  { key: 'network', label: 'Network', required: false, aliases: ['network', 'advertising network', 'network (with search partners)', 'campaign network'] },
  { key: 'device', label: 'Device', required: false, aliases: ['device', 'device type', 'devices'] },
  { key: 'status', label: 'Campaign Status', required: false, aliases: ['campaign status', 'status', 'advertising status'] },
  { key: 'dataStatus', label: 'Data Status', required: false, aliases: ['data status', 'data classification', 'source data status'] },
  { key: 'conversionAction', label: 'Conversion Action', required: false, aliases: ['conversion action', 'conversion action name', 'conversion actions', 'conversion event'] },
  // imported derived columns: used only to cross-check recalculated values
  { key: '_ctr', label: 'CTR (%) — as imported', required: false, aliases: ['ctr', 'ctr (%)', 'ctr %', 'click through rate', 'click-through rate'] },
  { key: '_cpc', label: 'Avg. CPC — as imported', required: false, aliases: ['avg cpc', 'avg. cpc', 'avg cpc (inr)', 'average cpc', 'avg cpc (usd)', 'avg. cpc (inr)'] },
  { key: '_cvr', label: 'Conversion Rate (%) — as imported', required: false, aliases: ['conversion rate', 'conversion rate (%)', 'conv rate', 'conv. rate'] },
  { key: '_cpa', label: 'Cost / Conversion — as imported', required: false, aliases: ['cost / conversion', 'cost / conversion (inr)', 'cost per conversion', 'cpa', 'cost/conversion'] },
  { key: '_roas', label: 'ROAS — as imported', required: false, aliases: ['roas', 'return on ad spend', 'roas (inr)'] },
];

const REQUIRED_KEYS = FIELDS.filter((f) => f.required).map((f) => f.key);

const normHeader = (s) => String(s || '')
  .toLowerCase()
  .replace(/[₹$€£]/g, ' ')
  .replace(/[()]/g, ' ')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim();

export function parseCSV(text) {
  let s = String(text).replace(/^\uFEFF/, '');
  const firstLine = s.slice(0, s.indexOf('\n') === -1 ? s.length : s.indexOf('\n'));
  const counts = { ',': (firstLine.match(/,/g) || []).length, ';': (firstLine.match(/;/g) || []).length, '\t': (firstLine.match(/\t/g) || []).length };
  const delim = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0] || ',';
  const rows = [];
  let row = [], field = '', inQ = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (inQ) {
      if (c === '"') {
        if (s[i + 1] === '"') { field += '"'; i++; } else inQ = false;
      } else field += c;
    } else if (c === '"') inQ = true;
    else if (c === delim) { row.push(field); field = ''; }
    else if (c === '\n') { row.push(field); rows.push(row); row = []; field = ''; }
    else if (c === '\r') { /* skip */ }
    else field += c;
  }
  if (field.length || row.length) { row.push(field); rows.push(row); }
  const clean = rows.filter((r) => r.some((v) => String(v).trim() !== ''));
  if (!clean.length) return { headers: [], rows: [], records: [] };
  const headers = clean[0].map((h, i) => (String(h).trim() || `Column ${i + 1}`));
  const body = clean.slice(1).map((r) => {
    const o = {};
    headers.forEach((h, i) => { o[h] = r[i] == null ? '' : String(r[i]).trim(); });
    return o;
  });
  return { headers, rows: body, records: body };
}

/** Suggest mapping: header -> field */
export function suggestMapping(headers) {
  const used = new Set();
  const mapping = {};
  const normed = headers.map((h) => ({ h, n: normHeader(h) }));
  // pass 1: exact alias match
  for (const f of FIELDS) {
    const hit = normed.find((x) => !used.has(x.h) && f.aliases.some((a) => normHeader(a) === x.n));
    if (hit) { mapping[f.key] = hit.h; used.add(hit.h); }
  }
  // pass 2: header contains alias (or alias contains header) — avoid collisions
  for (const f of FIELDS) {
    if (mapping[f.key]) continue;
    const hit = normed.find((x) => {
      if (used.has(x.h)) return false;
      return f.aliases.some((a) => {
        const al = normHeader(a);
        if (!al || al.length < 4) return false;
        return x.n === al || x.n.startsWith(al + ' ') || al.startsWith(x.n + ' ') || (x.n.length > 5 && al.includes(x.n));
      });
    });
    if (hit) { mapping[f.key] = hit.h; used.add(hit.h); }
  }
  return { mapping, unmatched: headers.filter((h) => !used.has(h)) };
}

const isBlank = (v) => v == null || String(v).trim() === '';

function detectCurrency(raw, currencyCells) {
  const cells = (currencyCells || []).map((c) => String(c || '').trim().toUpperCase()).filter(Boolean);
  if (cells.length) {
    const counts = new Map();
    cells.forEach((c) => counts.set(c, (counts.get(c) || 0) + 1));
    const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0][0];
    const code = best.replace(/[^A-Z]/g, '').slice(0, 3);
    if (code) return { code, note: counts.size > 1 ? `Mixed currencies found (${[...counts.keys()].join(', ')}); ${code} used for totals.` : null };
  }
  return { code: 'INR', note: 'No currency value found; INR assumed. Confirm before sharing results.' };
}

export function validateMapping(mapping, headers) {
  const missing = REQUIRED_KEYS.filter((k) => !mapping[k] || !headers.includes(mapping[k]));
  return { ok: missing.length === 0, missing };
}

/** Build the normalized dataset from parsed rows + confirmed mapping. */
export function buildDataset(parsed, mapping, meta = {}) {
  const { rows } = parsed;
  const issues = [];
  const note = (type, severity, message, example) => issues.push({ type, severity, message, example, count: 1 });
  const excluded = [];
  const seen = new Set();
  const records = [];
  let duplicates = 0, inconsistent = 0;
  const get = (row, key) => (mapping[key] ? row[mapping[key]] : '');
  const num = (row, key) => {
    if (!mapping[key]) return null;
    return parseNum(get(row, key), { percent: /%/.test(mapping[key]) || key === '_ctr' || key === '_cvr' });
  };

  const missingOptional = ['conversions', 'conversionValue', 'campaignType', 'device', 'network', 'adGroup'].filter((k) => !mapping[k]);
  const missingRequired = REQUIRED_KEYS.filter((k) => !mapping[k]);
  if (missingRequired.length) {
    return { error: `Required columns are not mapped: ${missingRequired.join(', ')}.` };
  }

  const currencyCells = rows.map((r) => get(r, 'currency'));
  const currencyDetected = detectCurrency(meta.currencyHint, currencyCells);

  const campaignTypes = new Set();
  const devices = new Set();
  const networks = new Set();

  rows.forEach((row, idx) => {
    const rowNo = idx + 2;
    const campaign = String(get(row, 'campaign') || '').trim();
    const dateRaw = String(get(row, 'date') || '').trim();
    const date = parseISODate(dateRaw);
    const impressions = num(row, 'impressions');
    const clicks = num(row, 'clicks');
    const cost = num(row, 'cost');

    if (!campaign) { excluded.push({ rowNo, reason: 'Missing campaign name' }); return; }
    if (!date) { excluded.push({ rowNo, reason: `Unreadable date "${dateRaw}"` }); return; }
    if (impressions == null || clicks == null || cost == null) {
      excluded.push({ rowNo, reason: 'Non-numeric required metric' }); return;
    }
    if (impressions < 0 || clicks < 0 || cost < 0) {
      excluded.push({ rowNo, reason: 'Negative impression, click or cost value' }); return;
    }
    if (clicks > impressions) {
      excluded.push({ rowNo, reason: `Clicks (${clicks}) exceed impressions (${impressions})` }); return;
    }

    const conversions = mapping.conversions ? num(row, 'conversions') : null;
    const conversionValueRaw = mapping.conversionValue ? num(row, 'conversionValue') : null;
    const conversionValue = conversionValueRaw == null ? null : conversionValueRaw;
    const device = String(get(row, 'device') || '').trim();
    const network = String(get(row, 'network') || '').trim();
    const adGroup = String(get(row, 'adGroup') || '').trim();
    const campaignType = String(get(row, 'campaignType') || '').trim() || 'Not specified';

    const dupKey = [date, campaign, adGroup, network, device].join('|').toLowerCase();
    if (seen.has(dupKey)) { duplicates++; excluded.push({ rowNo, reason: 'Duplicate record (same date, campaign, ad group, network and device)' }); return; }
    seen.add(dupKey);

    if (campaignType) campaignTypes.add(campaignType);
    if (device) devices.add(device);
    if (network) networks.add(network);

    const rec = {
      rowNo, date, campaign,
      campaignType,
      objective: String(get(row, 'objective') || '').trim(),
      adGroup,
      network: network || 'Not specified',
      device: device || 'Not specified',
      currency: (String(get(row, 'currency') || '').trim().toUpperCase() || currencyDetected.code),
      impressions, clicks, cost,
      conversions,
      conversionValue,
      status: String(get(row, 'status') || '').trim(),
      dataStatus: String(get(row, 'dataStatus') || '').trim(),
      conversionAction: String(get(row, 'conversionAction') || '').trim(),
      imported: {},
    };

    // derived values, zero-safe
    const derived = {
      ctr: impressions > 0 ? (clicks / impressions) * 100 : null,
      cpc: clicks > 0 ? cost / clicks : null,
      cvr: conversions != null && clicks > 0 ? (conversions / clicks) * 100 : null,
      cpa: conversions != null && conversions > 0 ? cost / conversions : null,
      roas: conversionValue != null && cost > 0 ? conversionValue / cost : null,
    };
    rec.derived = derived;

    // compare imported derived metrics against recalculation
    const pairs = [
      ['_ctr', derived.ctr, 0.08, '%'],
      ['_cpc', derived.cpc, 0.06, 'cost/click'],
      ['_cvr', derived.cvr, 0.08, '%'],
      ['_cpa', derived.cpa, 0.06, 'cost/conv'],
      ['_roas', derived.roas, 0.06, '×'],
    ];
    pairs.forEach(([key, calc, tol]) => {
      if (!mapping[key]) return;
      const imp = num(row, key);
      if (imp == null || calc == null) return;
      rec.imported[key] = imp;
      const denom = Math.max(Math.abs(calc), 0.5);
      if (Math.abs(imp - calc) / denom > tol) inconsistent++;
    });

    records.push(rec);
  });

  const dateList = records.map((r) => r.date).sort();
  const dateFrom = dateList[0] || null;
  const dateTo = dateList[dateList.length - 1] || null;

  const dims = {
    campaignType: new Set(records.map((r) => r.campaignType).filter(Boolean)).size > 1 || [...campaignTypes].some((v) => v !== 'Not specified'),
    device: [...devices].filter((d) => d && d !== 'Not specified').length > 0,
    network: [...networks].filter((n) => n && n !== 'Not specified').length > 0,
    adGroup: records.some((r) => r.adGroup),
    conversions: !!mapping.conversions && records.some((r) => r.conversions != null),
    conversionValue: !!mapping.conversionValue && records.some((r) => r.conversionValue != null),
    trend: new Set(records.map((r) => r.date)).size > 1,
  };

  if (duplicates) note('duplicate', 'warning', `${duplicates} duplicate record${duplicates > 1 ? 's' : ''} detected and excluded.`);
  if (inconsistent) note('inconsistent', 'warning', `${inconsistent} row${inconsistent > 1 ? 's' : ''} had imported rate metrics that differ from recalculated values. Recalculated values are used for analysis.`);
  if (missingOptional.length) note('missing', 'info', `Optional columns not supplied: ${missingOptional.map((k) => FIELDS.find((f) => f.key === k).label).join(', ')}. Related modules use fewer dimensions.`);
  if (currencyDetected.note) note('currency', 'info', currencyDetected.note);
  const emptyRows = parsed.rows.length - records.length;
  if (emptyRows > duplicates) note('excluded', 'warning', `${emptyRows - duplicates} row${emptyRows - duplicates > 1 ? 's' : ''} excluded during validation.`);

  const badCampaigns = records.filter((r) => !String(r.campaign).trim()).length;
  const unknownTypes = records.filter((r) => !['search', 'display', 'shopping', 'video', 'performance max', 'discovery', 'demand gen', 'app', 'smart', 'not specified'].some((t) => r.campaignType.toLowerCase().includes(t)));
  if (unknownTypes.length) note('classification', 'info', `${new Set(unknownTypes.map((r) => r.campaignType)).size} campaign type label(s) are outside common Google Ads types. They are grouped as reported.`);
  const unknownDevices = records.filter((r) => !['desktop', 'mobile', 'tablet', 'tv', 'other', 'not specified'].some((t) => r.device.toLowerCase().includes(t)));
  if (unknownDevices.length) note('classification', 'info', `${unknownDevices.length} record(s) use an unrecognised device label. They are shown as supplied.`);

  const qualityScore = Math.round(Math.max(0, Math.min(100,
    100
    - Math.min(30, (excluded.length / Math.max(1, rows.length)) * 100 * 1.5)
    - (duplicates ? Math.min(12, duplicates * 1.2) : 0)
    - Math.min(10, inconsistent * 0.4)
    - missingOptional.length * 2.5
  )));

  const totalCost = records.reduce((a, r) => a + r.cost, 0);
  const totalClips = records.reduce((a, r) => a + r.clicks, 0);

  return {
    dataset: {
      id: meta.id || ('ds-' + Math.random().toString(36).slice(2, 8)),
      name: meta.name || (meta.fileName || 'Uploaded dataset').replace(/\.csv$/i, ''),
      fileName: meta.fileName || 'uploaded.csv',
      source: meta.source || 'upload',
      addedAt: new Date().toISOString(),
      currency: currencyDetected.code,
      currencyDetectedFrom: mapping.currency ? 'Currency column' : 'Default',
      records,
      headers: parsed.headers,
      mapping,
      unmatched: parsed.headers.filter((h) => !Object.values(mapping).includes(h)),
      dateFrom, dateTo,
      dims,
      quality: {
        rowsInFile: rows.length,
        imported: records.length,
        excluded: excluded.length,
        duplicates,
        inconsistent,
        missingColumns: missingOptional.map((k) => FIELDS.find((f) => f.key === k).label),
        missingRequired: [],
        excludedExamples: excluded.slice(0, 6),
        issues,
        score: qualityScore,
        totalCost, totalClicks: totalClips,
        badCampaigns,
      },
    },
  };
}

/** Build a search-terms dataset from parsed rows + mapping. */
export const TERM_FIELDS = [
  { key: 'searchTerm', label: 'Search Term', required: true, aliases: ['search term', 'search terms', 'query', 'search query', 'matched search query'] },
  { key: 'campaign', label: 'Campaign', required: false, aliases: ['campaign', 'campaign name'] },
  { key: 'adGroup', label: 'Ad Group', required: false, aliases: ['ad group', 'adgroup'] },
  { key: 'impressions', label: 'Impressions', required: false, aliases: ['impressions', 'impr'] },
  { key: 'clicks', label: 'Clicks', required: false, aliases: ['clicks'] },
  { key: 'cost', label: 'Cost', required: false, aliases: ['cost', 'cost (inr)', 'spend'] },
  { key: 'conversions', label: 'Conversions', required: false, aliases: ['conversions', 'conv', 'conv.'] },
  { key: 'conversionValue', label: 'Conversion Value', required: false, aliases: ['conversion value', 'conversion value (inr)', 'revenue', 'conv. value'] },
  { key: 'keyword', label: 'Keyword', required: false, aliases: ['keyword', 'targeting', 'keyword text'] },
  { key: 'matchType', label: 'Match Type', required: false, aliases: ['match type', 'keyword match type'] },
  { key: 'network', label: 'Network', required: false, aliases: ['network', 'advertising network'] },
  { key: 'date', label: 'Date', required: false, aliases: ['date', 'day', 'reporting date'] },
];

export function suggestTermMapping(headers) {
  const normed = headers.map((h) => ({ h, n: normHeader(h) }));
  const used = new Set();
  const mapping = {};
  for (const f of TERM_FIELDS) {
    const hit = normed.find((x) => !used.has(x.h) && f.aliases.some((a) => normHeader(a) === x.n));
    if (hit) { mapping[f.key] = hit.h; used.add(hit.h); }
  }
  return mapping;
}

export function buildTerms(parsed, mapping) {
  if (!mapping.searchTerm) return { error: 'A search term column is required.' };
  const rows = [];
  let excluded = 0;
  for (const row of parsed.rows) {
    const term = String(row[mapping.searchTerm] || '').trim();
    if (!term) { excluded++; continue; }
    const n = (k, pct) => (mapping[k] ? parseNum(row[mapping[k]], { percent: pct }) : null);
    const clicks = n('clicks') || 0;
    const cost = n('cost') || 0;
    const impressions = n('impressions') || 0;
    if (clicks < 0 || cost < 0) { excluded++; continue; }
    rows.push({
      searchTerm: term,
      campaign: String(row[mapping.campaign] || 'Not specified').trim() || 'Not specified',
      adGroup: String(row[mapping.adGroup] || '').trim(),
      impressions, clicks, cost,
      conversions: mapping.conversions ? (n('conversions') ?? 0) : null,
      conversionValue: mapping.conversionValue ? (n('conversionValue') ?? 0) : null,
      keyword: String(row[mapping.keyword] || '').trim(),
      matchType: String(row[mapping.matchType] || '').trim(),
      network: String(row[mapping.network] || '').trim(),
      date: mapping.date ? parseISODate(row[mapping.date]) : null,
    });
  }
  if (!rows.length) return { error: 'No usable search-term rows were found in this file.' };
  return { terms: rows, excluded };
}

export { REQUIRED_KEYS };
