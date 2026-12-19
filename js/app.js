// Google Ads Intelligence — application shell and views.
import { parseCSV, suggestMapping, suggestTermMapping, buildDataset, buildTerms, validateMapping, FIELDS, TERM_FIELDS } from './data.js';
import { buildSampleDataset, sampleCSV, sampleTermsCSV, buildSampleTerms } from './sample.js';
import {
  filterRecords, totals, derive, byCampaign, dailySeries, groupTotals,
  rangeFor, PERIODS, resolveTargets, healthScore, assessCampaign, rankPerformers,
  buildAlerts, detectAnomalies, roasOpportunities, recommendAllocation, estimateScenario,
  initBudgets, findTermCandidates, performanceSummary, dataLimitations, scoreStatus, DEFAULT_TARGETS,
} from './analytics.js';
import { gauge, donut, lineChart, scatter, barRows, sparkline, legend } from './charts.js';
import {
  fmtNum, fmtMoney, fmtPct, fmtRoas, fmtDate, fmtDateShort, pctChange, clamp,
  escapeHtml as esc, download, toCSV, colorFor, curSymbol, fmtCompact, isNum, PALETTE,
} from './util.js';

/* ------------------------------------------------------------------ icons */
const ICONS = {
  pulse: '<path d="M3 12h4l2.5-7 4 14L16 12h5"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
  pie: '<path d="M21 12A9 9 0 1 1 12 3v9h9Z"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  bell: '<path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  sliders: '<path d="M4 7h8M18 7h2M4 17h2M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  filter: '<path d="M4 5h16l-6 7v5l-4 2v-7L4 5Z"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>',
  database: '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6"/><path d="M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>',
  gear: '<path d="M12.2 2h-.4a2 2 0 0 0-2 2v.2a2 2 0 0 1-1 1.7l-.4.3a2 2 0 0 1-2 0l-.2-.1a2 2 0 0 0-2.7.7l-.2.4a2 2 0 0 0 .7 2.7l.2.1a2 2 0 0 1 1 1.7v.5a2 2 0 0 1-1 1.7l-.2.1a2 2 0 0 0-.7 2.7l.2.4a2 2 0 0 0 2.7.7l.2-.1a2 2 0 0 1 2 0l.4.3a2 2 0 0 1 1 1.7V20a2 2 0 0 0 2 2h.4a2 2 0 0 0 2-2v-.2a2 2 0 0 1 1-1.7l.4-.3a2 2 0 0 1 2 0l.2.1a2 2 0 0 0 2.7-.7l.2-.4a2 2 0 0 0-.7-2.7l-.2-.1a2 2 0 0 1-1-1.7v-.5a2 2 0 0 1 1-1.7l.2-.1a2 2 0 0 0 .7-2.7l-.2-.4a2 2 0 0 0-2.7-.7l-.2.1a2 2 0 0 1-2 0l-.4-.3a2 2 0 0 1-1-1.7V4a2 2 0 0 0-2-2Z"/><circle cx="12" cy="12" r="3"/>',
  collapse: '<path d="M15 6l-6 6 6 6"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  upload: '<path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  download: '<path d="M12 4v12M7 11l5 5 5-5"/><path d="M4 18v1a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  sparkles: '<path d="M12 3l1.8 4.6L18 9.4l-4.2 1.8L12 16l-1.8-4.8L6 9.4l4.2-1.8L12 3Z"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/>',
  alert: '<path d="M12 4 2.8 20h18.4L12 4Z"/><path d="M12 10v4M12 17h.01"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  arrowup: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  arrowdown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  external: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
};
const icon = (name, size = 16) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ''}</svg>`;
function paintIcons(root = document) {
  root.querySelectorAll('[data-icon]').forEach((el) => {
    if (!el.dataset.painted) { el.innerHTML = icon(el.dataset.icon); el.dataset.painted = '1'; }
  });
}

/* ------------------------------------------------------------------ state */
const LS_KEY = 'ads-intel:v1';
const store = (() => {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '{}'); } catch { return {}; }
})();
function persist() {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({
      theme: state.theme, targets: state.targets, alertStatus: state.alertStatus,
      termStatus: state.termStatus, termOpts: state.termOpts, collapsed: state.collapsed,
    }));
  } catch { /* storage may be blocked */ }
}

const state = {
  datasets: [], activeId: null,
  searchTerms: {}, // dsId -> {rows, fileName, source}
  period: '30', customRange: null,
  view: 'overview',
  themes: ['dark', 'light'],
  theme: store.theme || 'dark',
  collapsed: !!store.collapsed,
  targets: { roas: store.targets?.roas ?? DEFAULT_TARGETS.roas, cpa: store.targets?.cpa ?? null, ctr: store.targets?.ctr ?? DEFAULT_TARGETS.ctr },
  alertStatus: store.alertStatus || {},
  termStatus: store.termStatus || {},
  termOpts: store.termOpts || { minClicks: 15, minSpend: 300 },
  table: { sort: 'cost', dir: 'desc', q: '', type: 'all', expanded: null },
  trends: { metric: 'cost', campaign: 'all', compare: true },
  spending: { campaign: 'all' },
  sim: { sig: null, budgets: {}, ai: {}, total: 0, objective: 'roas' },
  pending: null,
  viewTab: 'open',
};
document.documentElement.dataset.theme = state.theme;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const activeDataset = () => state.datasets.find((d) => d.id === state.activeId) || null;
const todayISO = () => new Date().toISOString().slice(0, 10);

function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => t.classList.remove('show'), 2600);
}

const TITLES = {
  overview: ['Overview', 'Health, waste and the next best action'],
  campaigns: ['Campaign Performance', 'Top and worst performers, with reasons'],
  simulator: ['Budget Simulator', 'Move money between campaigns and see the estimate'],
  keywords: ['Negative Keyword Finder', 'Search terms that may be wasting spend'],
  roas: ['ROAS Planner', 'Close the gap to your target return'],
  spending: ['Where Money Is Going', 'Spend by campaign, device and network'],
  trends: ['Trend Comparison', 'Daily performance, comparison and anomalies'],
  alerts: ['Action Alerts', 'A prioritised list of decisions'],
  data: ['Data Sources', 'Import, mapping and data quality'],
  settings: ['Settings', 'Targets, scoring and preferences'],
};

/* ------------------------------------------------------------------ context */
function context() {
  const ds = activeDataset();
  if (!ds) return null;
  let range;
  if (state.period === 'custom' && state.customRange) {
    const from = state.customRange.from, to = state.customRange.to;
    const days = Math.round((new Date(to) - new Date(from)) / 86400000) + 1;
    const prevTo = shiftDate(from, -1);
    const prevFrom = shiftDate(prevTo, -(days - 1));
    range = { from, to, days, prevFrom: prevFrom < ds.dateFrom ? null : prevFrom, prevTo, clipped: prevFrom < ds.dateFrom };
  } else {
    range = rangeFor(ds, state.period);
    if (range.from < ds.dateFrom) range.from = ds.dateFrom;
  }
  const curRecs = filterRecords(ds.records, { from: range.from, to: range.to });
  const prevRecs = range.prevFrom ? filterRecords(ds.records, { from: range.prevFrom, to: range.prevTo }) : [];
  const cur = derive(totals(curRecs));
  const prev = derive(totals(prevRecs));
  const campaigns = byCampaign(curRecs);
  const prevCampaigns = byCampaign(prevRecs);
  const targets = resolveTargets(ds, cur, state.targets);
  const health = healthScore(cur, campaigns, targets, ds.quality.score);
  const ranked = rankPerformers(campaigns, { ...cur, currency: ds.currency }, targets);
  const daily = dailySeries(curRecs);
  const prevDaily = dailySeries(prevRecs);
  const termsEntry = state.searchTerms[ds.id];
  const termCandidates = termsEntry ? findTermCandidates(termsEntry.rows, { ...state.termOpts, currency: ds.currency }, campaigns, targets) : [];
  const alerts = buildAlerts({
    ds, curRecs, prevRecs, cur, prev, campaigns, prevCampaigns, targets,
    quality: ds.quality, termCandidates, period: range,
  }).map((a) => ({ ...a, status: state.alertStatus[a.id] || 'open' }));
  return { ds, range, curRecs, prevRecs, cur, prev, campaigns, prevCampaigns, targets, health, ranked, daily, prevDaily, termsEntry, termCandidates, alerts };
}

function shiftDate(iso, n) {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function seriesFor(recs, metric) {
  return dailySeries(recs).map((d) => d[metric]);
}

/* ------------------------------------------------------------------ header */
function renderChrome() {
  const ds = activeDataset();
  const c = ds ? context() : null;
  const [title, sub] = TITLES[state.view] || TITLES.overview;
  $('#pageTitle').textContent = title;
  $('#pageSub').textContent = c
    ? `${fmtDate(c.range.from)} – ${fmtDate(c.range.to)} · ${c.campaigns.length} campaign${c.campaigns.length === 1 ? '' : 's'} · ${c.range.prevFrom ? 'compared with the previous ' + c.range.days + ' days' : 'no earlier data to compare'}${ds.source === 'sample' ? ' · sample' : ''}`
    : sub;

  const dsSel = $('#datasetSelect');
  dsSel.innerHTML = state.datasets.length
    ? state.datasets.map((d) => `<option value="${d.id}" ${d.id === state.activeId ? 'selected' : ''}>${esc(d.name)}${d.source === 'sample' ? ' (sample)' : ''}</option>`).join('')
    : '<option>No dataset</option>';

  const per = $('#periodSelect');
  per.innerHTML = PERIODS.map((p) => `<option value="${p.key}" ${state.period === p.key ? 'selected' : ''}>${p.label}</option>`).join('')
    + `<option value="custom" ${state.period === 'custom' ? 'selected' : ''}>Custom range…</option>`;
  per.disabled = !ds;
  dsSel.disabled = !state.datasets.length;

  $('#currencyChip').textContent = `${curSymbol(ds?.currency || 'INR')} ${ds?.currency || 'INR'}`;

  const openAlerts = c ? c.alerts.filter((a) => a.status === 'open' && (a.priority === 'Critical' || a.priority === 'High')).length : 0;
  const badge = $('#alertBadge');
  badge.textContent = openAlerts;
  badge.classList.toggle('hidden', openAlerts === 0);

  $$('#nav a').forEach((a) => a.classList.toggle('active', a.dataset.view === state.view));
  syncSidebar();
  $('#view').scrollTop = 0;
}

/** Keep the rail, its labels and the icon buttons in step with state. */
function syncSidebar() {
  const app = $('#app');
  const btn = $('#collapseBtn');
  const themeBtn = $('#themeBtn');
  const narrow = window.innerWidth <= 960;
  if (!narrow) app.classList.toggle('collapsed', state.collapsed);
  if (btn) {
    btn.setAttribute('aria-expanded', String(!state.collapsed));
    btn.title = state.collapsed ? 'Expand sidebar' : 'Collapse sidebar';
    btn.setAttribute('aria-label', btn.title);
  }
  if (themeBtn) {
    const label = state.theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
    themeBtn.title = label;
    themeBtn.setAttribute('aria-label', label);
    themeBtn.innerHTML = icon(state.theme === 'dark' ? 'sun' : 'moon');
  }
  $$('#nav a').forEach((a) => {
    const text = a.querySelector('span:not(.ico):not(.badge)')?.textContent.trim() || a.dataset.view;
    if (state.collapsed && !narrow) { a.title = text; a.setAttribute('aria-label', text); }
    else { a.removeAttribute('title'); a.removeAttribute('aria-label'); }
  });
}

/* ------------------------------------------------------------------ small UI bits */
function changeChip(ch, opts = {}) {
  if (ch == null) return `<span class="trend flat">no comparison</span>`;
  const up = ch >= 0;
  if (opts.neutral) return `<span class="trend flat">${up ? '↑' : '↓'} ${Math.abs(ch).toFixed(1)}%</span>`;
  const good = opts.invert ? !up : up;
  return `<span class="trend ${good ? 'up' : 'down'}">${up ? '↑' : '↓'} ${Math.abs(ch).toFixed(1)}%</span>`;
}

function priorityChip(p) {
  const tone = p === 'Critical' ? 'red' : p === 'High' ? 'amber' : 'blue';
  return `<span class="chip ${tone}">${p}</span>`;
}

function labelChip(tone, label) {
  return `<span class="chip ${tone === 'neutral' ? '' : tone}">${esc(label)}</span>`;
}

function emptyState(iconName, title, body, actions = '') {
  return `<div class="card"><div class="gate">${icon(iconName, 26)}<div><b>${esc(title)}</b></div><p class="small muted" style="max-width:460px">${body}</p>${actions ? `<div class="toolbar" style="justify-content:center">${actions}</div>` : ''}</div></div>`;
}

function sampleBanner(ds) {
  if (ds.source !== 'sample') return '';
  return `<div class="banner amber">${icon('info', 16)}<div><div class="banner-title">Sample dataset</div>
    <div class="small muted">This is synthetic demo data, not a real Google Ads account. Upload your own CSV to analyse your numbers. All amounts in ${ds.currency}.</div></div></div>`;
}

function limitationNote(c) {
  const lims = dataLimitations(c.ds);
  if (!lims.length) return '';
  return `<div class="banner amber" style="margin-top:10px">${icon('info', 16)}<div><div class="banner-title">Limited data</div>
    <div class="small muted">${lims.map(esc).join(' ')}</div></div></div>`;
}

/* ------------------------------------------------------------------ overview */
function viewOverview() {
  const c = context();
  const ds = c.ds;
  const sym = ds.currency;
  const money = (v, o) => fmtMoney(v, sym, o);
  const kpiMoney = (v) => fmtMoney(v, sym, { compact: Math.abs(v) >= 1e6 });
  const isCurrent = ds.dateTo === todayISO();

  const spendCh = pctChange(c.cur.cost, c.prev.cost);
  const valueCh = pctChange(c.cur.value, c.prev.value);
  const convCh = pctChange(c.cur.conversions, c.prev.conversions);
  const roasCh = pctChange(c.cur.roas, c.prev.roas);
  const cpcCh = pctChange(c.cur.cpc, c.prev.cpc);
  const cvrCh = pctChange(c.cur.cvr, c.prev.cvr);
  const sDaily = seriesFor(c.curRecs, 'cost');
  const vDaily = seriesFor(c.curRecs, 'value');
  const cDaily = seriesFor(c.curRecs, 'conversions');

  const kpis = [
    { key: 'spend', label: 'Total spend', value: kpiMoney(c.cur.cost), raw: c.cur.cost, ch: spendCh, neutral: true, spark: sDaily, color: '#3b82f6', note: `${fmtNum(c.cur.clicks, 0)} clicks at ${c.cur.cpc != null ? money(c.cur.cpc, { compact: true }) : 'N/A'} average CPC.`, goto: 'spending' },
    { key: 'value', label: 'Conv. value', value: c.cur.hasValue ? kpiMoney(c.cur.value) : 'N/A', ch: valueCh, spark: vDaily, color: '#10b981', note: c.cur.hasValue ? `${c.cur.hasConv ? fmtNum(c.cur.conversions, 0) + ' conversions' : 'conversion data only'}; value returned per unit spent is ${fmtRoas(c.cur.roas)}.` : 'Add a conversion value column to enable ROAS analysis.', goto: 'campaigns' },
    { key: 'conv', label: 'Conversions', value: c.cur.hasConv ? fmtNum(c.cur.conversions, 0) : 'N/A', ch: convCh, spark: cDaily, color: '#8b5cf6', note: c.cur.hasConv ? `Conversion rate ${fmtPct(c.cur.cvr)} · CPA ${c.cur.cpa != null ? money(c.cur.cpa, { compact: true }) : 'N/A'}.` : 'Conversions column not supplied.', goto: 'campaigns' },
    { key: 'roas', label: 'ROAS', value: c.cur.roas != null ? fmtRoas(c.cur.roas) : 'N/A', ch: roasCh, spark: seriesFor(c.curRecs, 'roas'), color: '#22d3ee', note: `Target ${fmtRoas(c.targets.roas)}. ${c.cur.roas != null ? (c.cur.roas >= c.targets.roas ? 'Above target.' : 'Below target by ' + (100 - (c.cur.roas / c.targets.roas) * 100).toFixed(0) + '%.') : 'Needs cost and conversion value.'}`, goto: 'roas' },
    { key: 'cpc', label: 'Avg. CPC', value: c.cur.cpc != null ? kpiMoney(c.cur.cpc) : 'N/A', ch: cpcCh, neutral: true, spark: seriesFor(c.curRecs, 'cpc'), color: '#f59e0b', note: `Cost per click across ${fmtNum(c.cur.clicks, 0)} clicks. Lower is better at equal conversion rate.`, goto: 'campaigns' },
    { key: 'cvr', label: 'Conv. rate', value: c.cur.cvr != null ? fmtPct(c.cur.cvr, 2) : 'N/A', ch: cvrCh, spark: seriesFor(c.curRecs, 'cvr'), color: '#f472b6', note: c.cur.cvr != null ? `${fmtNum(c.cur.conversions, 0)} conversions from ${fmtNum(c.cur.clicks, 0)} clicks.` : 'Needs clicks and conversions.', goto: 'campaigns' },
  ];

  const kpiHtml = kpis.map((k) => `
    <div class="card kpi" data-goto="${k.goto}" title="Open ${TITLES[k.goto][0]}">
      <div class="kpi-top"><span class="kpi-label">${k.label}</span>${changeChip(k.ch, { invert: k.invert, neutral: k.neutral })}</div>
      <div class="kpi-value num">${k.value}</div>
      <div class="kpi-foot"><span>${k.note}</span></div>
      ${k.spark.length > 1 ? sparkline(k.spark, k.color) : ''}
    </div>`).join('');

  const summary = performanceSummary({ ds, cur: c.cur, prev: c.prev, campaigns: c.campaigns, targets: c.targets, top: c.ranked.top, worst: c.ranked.worst });
  const closest = [...c.campaigns].filter((x) => x.conversions >= 3).sort((a, b) => (b.roas || 0) - (a.roas || 0))[0];
  const weakest = [...c.campaigns].filter((x) => x.cost > 0).sort((a, b) => (a.roas ?? -1) - (b.roas ?? -1))[0];
  const aiExtras = [];
  if (c.cur.hasValue && closest) aiExtras.push(`${closest.name} is the strongest return on record (${fmtRoas(closest.roas)}) on ${money(closest.cost, { compact: true })} spend.`);
  if (c.cur.hasValue && weakest && weakest.roas != null && weakest.roas < c.targets.roas) aiExtras.push(`${weakest.name} is the weakest (${fmtRoas(weakest.roas)}). ${weakest.conversions === 0 ? 'It produced no conversions in this period.' : 'It still produced ' + fmtNum(weakest.conversions, 0) + ' conversions, so review it before pausing.'}`);
  if (c.cur.conversions === 0 && c.cur.hasConv) aiExtras.push('No conversions were recorded in this period. Check conversion tracking before changing budgets.');
  if (!c.range.prevFrom) aiExtras.push('No comparable previous period exists inside this dataset, so change figures are unavailable.');

  const healthCard = `
    <div class="card">
      <div class="card-head"><div>
        <div class="card-title"><span class="dot"></span>Campaign Health Score</div>
        <div class="card-sub">Rule-based, ${c.health.coverage < 1 ? `using ${Math.round(c.health.coverage * 100)}% of the possible evidence` : 'all five components available'}</div>
      </div>${labelChip(c.health.status.tone, c.health.status.label)}</div>
      <div class="score-wrap">
        <div class="score-gauge">${gauge(c.health.score)}</div>
        <div style="flex:1;min-width:210px">
          <p class="small" style="line-height:1.6">${c.health.status.text} ${healthFocus(c.health)}</p>
          <div style="margin-top:12px">
            ${c.health.components.map((comp) => componentRow(comp)).join('')}
          </div>
        </div>
      </div>
      <div class="divider"></div>
      <div class="small"><b>To raise the score</b>${healthActions(c.health)}</div>
      <div class="divider"></div>
      <div class="small muted">Benchmarks this period: ROAS ${fmtRoas(c.targets.roas)}, CPA ${c.targets.cpa != null ? money(c.targets.cpa, { compact: true }) : 'N/A'}, CTR ${fmtPct(c.targets.ctr)}. This score is an interpretation of your data, not a Google Ads metric. <a href="#settings" data-goto="settings">Adjust targets</a>.</div>
    </div>`;

  const topList = (list, emptyText) => list.length ? list.map((p, i) => `
    <div class="perf-item">
      <div class="rank">${i + 1}</div>
      <div class="perf-main">
        <div class="perf-top"><span>${esc(p.campaign)}</span><span class="num">${p.roas != null ? fmtRoas(p.roas) : p.conversions != null ? fmtNum(p.conversions, 0) + ' conv' : '—'}</span></div>
        <div class="perf-meta">${p.reason}</div>
        <div class="perf-reason">${esc(p.recommendation || '')}</div>
      </div>
    </div>`).join('') : `<div class="empty"><b>Nothing to rank yet</b>${emptyText}</div>`;

  const alertPreview = c.alerts.filter((a) => a.status !== 'dismissed' && a.status !== 'completed').slice(0, 3);
  const mix = [...c.campaigns].sort((a, b) => b.cost - a.cost);
  const topMix = mix.slice(0, 6);
  const otherSpend = mix.slice(6).reduce((a, x) => a + x.cost, 0);
  const mixItems = topMix.map((x, i) => ({ label: x.name, value: x.cost, color: colorFor(i) }));
  if (otherSpend > 0) mixItems.push({ label: 'Other campaigns', value: otherSpend, color: '#475569' });
  const trendSeries = [{ name: 'Spend', values: c.daily.map((d) => d.cost), color: '#3b82f6' }];

  return `<div class="stack">
    ${sampleBanner(ds)}
    <div class="section-head">
      <div>
        <div class="section-title">${isCurrent ? 'Today at a Glance' : 'Latest Available Performance'}</div>
        <div class="section-sub">Latest record: ${fmtDate(ds.dateTo)} · ${c.range.days} days · ${c.range.prevFrom ? `compared with ${fmtDate(c.range.prevFrom)} – ${fmtDate(c.range.prevTo)}` : 'no earlier period in this dataset'}</div>
      </div>
      <div class="toolbar">
        <button class="btn sm" data-action="export-report">${icon('download', 14)} Download report</button>
      </div>
    </div>
    <div class="kpi-grid">${kpiHtml}</div>
    <div class="split">
      ${healthCard}
      <div class="card">
        <div class="card-head"><div class="card-title"><span style="color:#c4b5fd">${icon('sparkles', 15)}</span>Performance summary</div><span class="pill">from your data</span></div>
        <div class="ai-box">
          <div class="ai-tag">${icon('sparkles', 12)} Analysis</div>
          ${summary.body.map((p) => `<p>${esc(p)}</p>`).join('')}
          ${aiExtras.map((p) => `<p class="small muted">${esc(p)}</p>`).join('')}
        </div>
        ${limitationNote(c)}
        <div class="divider"></div>
        <div class="small muted">This summary is generated from the uploaded rows with fixed rules. It does not invent metrics and does not change your Google Ads account.</div>
      </div>
    </div>
    <div class="split-eq">
      <div class="card">
        <div class="card-head"><div class="card-title">Top performers</div><span class="pill">ROAS · value · volume · CPA</span></div>
        ${topList(c.ranked.top, 'Campaigns need conversions before they can be ranked.')}
      </div>
      <div class="card">
        <div class="card-head"><div class="card-title">Worst performers</div><span class="pill">spend-weighted</span></div>
        ${topList(c.ranked.worst, 'No campaign with spend needs attention right now.')}
      </div>
    </div>
    <div class="split">
      <div class="card">
        <div class="card-head"><div><div class="card-title">Daily spend</div><div class="card-sub">Selected period, aggregated by day</div></div><button class="btn sm ghost" data-goto="trends">Trends ${icon('external', 12)}</button></div>
        ${lineChart({ labels: c.daily.map((d) => d.date), series: trendSeries, height: 250, yFmt: (v) => money(v, { compact: true }) })}
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-title">Spend by campaign</div><div class="card-sub">Click a segment to open the campaign table</div></div><button class="btn sm ghost" data-goto="spending">Details ${icon('external', 12)}</button></div>
        <div class="mix-split">
          ${donut(mixItems, { size: 190, centerValue: money(c.cur.cost, { compact: true }), centerLabel: 'spend' })}
          <div>${mixItems.map((x, i) => `<div class="bar-row" style="grid-template-columns:1fr auto;padding:3px 0"><span class="lab">${esc(x.label)}</span><span class="val">${((x.value / Math.max(c.cur.cost, 1)) * 100).toFixed(0)}%</span></div>`).join('')}</div>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><div><div class="card-title">Action alerts</div><div class="card-sub">${c.alerts.filter((a) => a.status === 'open').length} open · generated from measured changes</div></div><button class="btn sm" data-goto="alerts">All alerts ${icon('external', 12)}</button></div>
      ${alertPreview.length ? alertPreview.map((a) => `
        <div class="alert-item ${a.priority.toLowerCase()}" style="margin-bottom:8px">
          <div class="alert-top">${priorityChip(a.priority)}<span class="alert-title">${esc(a.title)}</span><span class="alert-camp">${esc(a.campaign)}</span></div>
          <div class="small muted">${esc(a.explanation)}</div>
          <div class="alert-action"><b>Next:</b> ${esc(a.action)}</div>
        </div>`).join('') : `<div class="empty"><b>No material issues found</b>Alerts appear only when measured rules are met.</div>`}
      <div class="footer-note">Freshness: latest data is ${fmtDate(ds.dateTo)}${ds.dateTo !== todayISO() ? ' — not today. Figures are labelled as the latest available period.' : ''}</div>
    </div>
  </div>`;
}

function healthActions(health) {
  const tips = {
    roas: 'Cut spend in campaigns below the ROAS target, then fix the weakest conversion path.',
    cpa: 'Review high-CPC keywords, search-term relevance and landing-page conversion rate.',
    ctr: 'Refresh ad copy and tighten keyword-to-ad relevance.',
    budget: 'Move budget from campaigns below target to campaigns at or above it, in small steps.',
    data: 'Fix excluded rows and inconsistent metrics so the score rests on clean data.',
  };
  const ranked = health.components.filter((x) => x.score != null).sort((a, b) => a.score - b.score).slice(0, 2);
  if (!ranked.length) return '<div class="small muted" style="margin-top:4px">Not enough data to suggest a focus area.</div>';
  return ranked.map((x) => `<div class="small muted" style="margin-top:4px">${esc(tips[x.key] || '')} <span class="tiny">(${Math.round(x.score)}/100)</span></div>`).join('');
}

function healthFocus(health) {
  const usable = health.components.filter((x) => x.score != null);
  if (!usable.length) return 'Not enough data is available to score the account.';
  const weakest = [...usable].sort((a, b) => a.score - b.score)[0];
  const strongest = [...usable].sort((a, b) => b.score - a.score)[0];
  const parts = [];
  parts.push(`${strongest.label} is the strongest signal (${Math.round(strongest.score)}/100).`);
  parts.push(`${weakest.label} needs attention first (${Math.round(weakest.score)}/100).`);
  const missing = health.components.filter((x) => x.score == null);
  if (missing.length) parts.push(`${missing.map((m) => m.label).join(' and ')} cannot be scored from this dataset.`);
  return parts.join(' ');
}

function componentRow(comp) {
  if (comp.score == null) {
    return `<div class="comp-row"><span class="comp-name">${esc(comp.label)} <span class="tiny muted">(${comp.weight}%)</span></span><span class="comp-bar"></span><span class="comp-val muted">N/A</span></div>`;
  }
  const color = comp.score >= 80 ? '#10b981' : comp.score >= 65 ? '#34d399' : comp.score >= 50 ? '#f59e0b' : '#f87171';
  return `<div class="comp-row" title="${esc(comp.detail || '')}">
    <span class="comp-name">${esc(comp.label)} <span class="tiny muted">(${comp.weight}%)</span></span>
    <span class="comp-bar"><i style="width:${comp.score}%;background:${color}"></i></span>
    <span class="comp-val num">${Math.round(comp.score)}</span>
  </div>`;
}

/* ------------------------------------------------------------------ campaigns */
function viewCampaigns() {
  const c = context();
  const ds = c.ds;
  const sym = ds.currency;
  const money = (v, o) => fmtMoney(v, sym, o);

  const types = [...new Set(c.campaigns.map((x) => x.type))].sort();
  const assessed = c.campaigns.map((x) => ({ ...x, ...assessCampaign(x, { ...c.cur, currency: sym }, c.targets, c.cur.cost) }));
  const q = state.table.q.trim().toLowerCase();
  let rows = assessed.filter((x) => (state.table.type === 'all' || x.type === state.table.type) && (!q || x.name.toLowerCase().includes(q) || x.label.toLowerCase().includes(q)));
  const sortKey = state.table.sort, dir = state.table.dir === 'asc' ? 1 : -1;
  const val = (x) => {
    if (sortKey === 'name') return x.name.toLowerCase();
    if (sortKey === 'label') return x.label;
    const v = x[sortKey];
    return v == null ? -Infinity : v;
  };
  rows = rows.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * dir);

  const th = (key, label, cls = '') => `<th class="sortable ${cls}" data-sort="${key}">${label}${state.table.sort === key ? `<span class="arrow">${state.table.dir === 'asc' ? '▲' : '▼'}</span>` : ''}</th>`;

  const tableRows = rows.map((x) => {
    const expanded = state.table.expanded === x.name;
    return `<tr data-camp="${esc(x.name)}" class="${expanded ? 'expanded' : ''}">
      <td class="name"><div class="t-name">${esc(x.name)}</div><div class="t-sub">${esc(x.type)}${x.status ? ' · ' + esc(x.status) : ''}</div></td>
      <td class="r num">${money(x.cost)}</td>
      <td class="r num">${x.conversions != null ? fmtNum(x.conversions, 0) : 'N/A'}</td>
      <td class="r num">${x.value != null && x.hasValue ? money(x.value) : 'N/A'}</td>
      <td class="r num">${x.cpa != null ? money(x.cpa) : 'N/A'}</td>
      <td class="r num">${x.roas != null ? fmtRoas(x.roas) : 'N/A'}</td>
      <td>${labelChip(x.tone, x.label)}</td>
      <td class="small muted" style="max-width:280px">${esc(x.recommendation)}</td>
    </tr>
    ${expanded ? `<tr class="camp-detail"><td colspan="8"><div class="inner">
      <div>
        <div class="detail-stat"><div class="k">Why this label</div><div class="small" style="margin-top:4px">${esc(x.reason)}</div></div>
        <div class="detail-stat" style="margin-top:8px"><div class="k">Next step</div><div class="small" style="margin-top:4px">${esc(x.recommendation)}</div></div>
        <div class="toolbar" style="margin-top:8px">
          <button class="btn sm" data-action="sim-campaign" data-name="${esc(x.name)}">${icon('sliders', 13)} Simulate budget</button>
          <button class="btn sm ghost" data-goto="roas">${icon('target', 13)} ROAS plan</button>
        </div>
      </div>
      <div class="grid g2" style="gap:8px">
        <div class="detail-stat"><div class="k">Impressions</div><div class="v num">${fmtNum(x.impressions, 0)}</div></div>
        <div class="detail-stat"><div class="k">Clicks</div><div class="v num">${fmtNum(x.clicks, 0)}</div></div>
        <div class="detail-stat"><div class="k">CTR</div><div class="v num">${fmtPct(x.ctr)}</div></div>
        <div class="detail-stat"><div class="k">Avg. CPC</div><div class="v num">${x.cpc != null ? money(x.cpc) : 'N/A'}</div></div>
        <div class="detail-stat"><div class="k">Conv. rate</div><div class="v num">${fmtPct(x.cvr)}</div></div>
        <div class="detail-stat"><div class="k">Spend share</div><div class="v num">${(x.spendShare * 100).toFixed(1)}%</div></div>
      </div>
      <div>
        <div class="detail-stat"><div class="k">Spend, conversions, value</div>
          <div class="v num" style="font-size:13px">${money(x.cost)} · ${x.conversions != null ? fmtNum(x.conversions, 0) : 'N/A'} conv · ${x.hasValue ? money(x.value) : 'N/A'}</div>
        </div>
        <div class="detail-stat" style="margin-top:8px"><div class="k">Conversion action</div><div class="small" style="margin-top:3px">${esc(x.rows[0]?.conversionAction || 'Not supplied')}</div></div>
      </div>
    </div></td></tr>` : ''}`;
  }).join('');

  return `<div class="stack">
    ${sampleBanner(ds)}
    <div class="card">
      <div class="card-head">
        <div><div class="card-title">Campaign table</div><div class="card-sub">${rows.length} of ${assessed.length} campaigns · click a row for detail</div></div>
        <div class="toolbar">
          <div style="position:relative">
            <span style="position:absolute;left:8px;top:7px;color:var(--muted-2)">${icon('search', 13)}</span>
            <input type="search" id="campSearch" placeholder="Search campaigns" value="${esc(state.table.q)}" style="padding-left:27px;width:180px" aria-label="Search campaigns">
          </div>
          <select id="typeFilter" aria-label="Filter by campaign type">
            <option value="all">All types</option>
            ${types.map((t) => `<option value="${esc(t)}" ${state.table.type === t ? 'selected' : ''}>${esc(t)}</option>`).join('')}
          </select>
          <button class="btn sm" data-action="export-campaigns">${icon('download', 13)} CSV</button>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr>
            ${th('name', 'Campaign')}${th('cost', 'Spend', 'r')}${th('conversions', 'Conv.', 'r')}${th('value', 'Conv. value', 'r')}
            ${th('cpa', 'CPA', 'r')}${th('roas', 'ROAS', 'r')}${th('label', 'Health')}<th>Recommendation</th>
          </tr></thead>
          <tbody>${tableRows || `<tr><td colspan="8"><div class="empty"><b>No campaigns match</b>Change the search or type filter.</div></td></tr>`}</tbody>
        </table>
      </div>
      <div class="footer-note">Health labels use your ROAS target (${fmtRoas(c.targets.roas)}) and CPA target (${c.targets.cpa != null ? money(c.targets.cpa) : 'N/A'}). A low-volume campaign is labelled "Insufficient data" instead of "Underperforming".</div>
    </div>
    <div class="grid g3">
      <div class="stat-box"><div class="k">Campaigns</div><div class="v num">${assessed.length}</div><div class="s">${types.length} campaign types</div></div>
      <div class="stat-box"><div class="k">Above ROAS target</div><div class="v num">${assessed.filter((x) => x.roas != null && x.roas >= c.targets.roas).length}</div><div class="s">of ${assessed.filter((x) => x.roas != null).length} measurable</div></div>
      <div class="stat-box"><div class="k">Zero-conversion spend</div><div class="v num">${money(assessed.filter((x) => x.conversions === 0 && c.cur.hasConv).reduce((a, x) => a + x.cost, 0), { compact: true })}</div><div class="s">across ${assessed.filter((x) => x.conversions === 0 && c.cur.hasConv).length} campaigns</div></div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ spending */
function viewSpending() {
  const c = context();
  const ds = c.ds;
  const sym = ds.currency;
  const money = (v, o) => fmtMoney(v, sym, o);
  const filtered = state.spending.campaign === 'all' ? c.curRecs : filterRecords(c.curRecs, { campaign: state.spending.campaign });
  const t = derive(totals(filtered));
  const camps = byCampaign(filtered).sort((a, b) => b.cost - a.cost);
  const byDevice = groupTotals(filtered, (r) => r.device).sort((a, b) => b.cost - a.cost);
  const byNetwork = groupTotals(filtered, (r) => r.network).sort((a, b) => b.cost - a.cost);

  const mixItems = camps.slice(0, 7).map((x, i) => ({ label: x.name, value: x.cost, color: colorFor(i) }));
  const other = camps.slice(7).reduce((a, x) => a + x.cost, 0);
  if (other > 0) mixItems.push({ label: 'Other campaigns', value: other, color: '#475569' });

  const deviceBars = barRows(byDevice.map((d, i) => ({ label: d.key, value: d.cost, color: colorFor(i) })), { total: t.cost });
  const networkBars = barRows(byNetwork.map((d, i) => ({ label: d.key, value: d.cost, color: colorFor(i + 1) })), { total: t.cost });

  const scatterPoints = c.campaigns.filter((x) => x.roas != null && x.cost > 0).map((x, i) => ({
    x: x.cost, y: x.roas, value: x.value, label: x.name,
    short: x.name.length > 22 ? x.name.slice(0, 20) + '…' : x.name, color: colorFor(i),
  }));

  const deviceTable = byDevice.map((d) => `<tr>
    <td class="name">${esc(d.key)}</td>
    <td class="r num">${money(d.cost)}</td>
    <td class="r num">${t.cost ? ((d.cost / t.cost) * 100).toFixed(1) + '%' : '—'}</td>
    <td class="r num">${fmtNum(d.conversions, 0)}</td>
    <td class="r num">${d.roas != null ? fmtRoas(d.roas) : 'N/A'}</td>
    <td class="r num">${d.cpa != null ? money(d.cpa) : 'N/A'}</td>
  </tr>`).join('');

  const bestDevice = byDevice.filter((d) => d.roas != null).sort((a, b) => b.roas - a.roas)[0];
  const biggestDevice = byDevice[0];
  const note = [];
  if (biggestDevice && t.cost) note.push(`${biggestDevice.key} takes ${Math.round((biggestDevice.cost / t.cost) * 100)}% of spend${biggestDevice.roas != null ? ` at ${fmtRoas(biggestDevice.roas)} ROAS` : ''}.`);
  if (bestDevice && biggestDevice && bestDevice.key !== biggestDevice.key) note.push(`${bestDevice.key} delivers the strongest return (${fmtRoas(bestDevice.roas)}). Investigate the difference before moving budget between devices.`);
  if (camps.length && camps[0].cost / Math.max(t.cost, 1) > 0.35) note.push(`${camps[0].name} alone takes ${Math.round((camps[0].cost / t.cost) * 100)}% of budget, so account results depend heavily on it.`);
  if (!note.length) note.push('Not enough dimensional data to interpret the spend mix.');

  return `<div class="stack">
    ${sampleBanner(ds)}
    <div class="section-head">
      <div><div class="section-title">Spend allocation</div><div class="section-sub">${fmtDate(c.range.from)} – ${fmtDate(c.range.to)} · ${money(t.cost)} total</div></div>
      <div class="toolbar">
        <select id="spendCampaign" aria-label="Filter campaign">
          <option value="all">All campaigns</option>
          ${c.campaigns.map((x) => `<option value="${esc(x.name)}" ${state.spending.campaign === x.name ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}
        </select>
      </div>
    </div>
    <div class="grid g2">
      <div class="card">
        <div class="card-head"><div><div class="card-title">Spend by campaign</div><div class="card-sub">Hover a segment for the value</div></div></div>
        <div class="mix-split">
          ${donut(mixItems, { size: 210, centerValue: money(t.cost, { compact: true }), centerLabel: 'total spend', aria: 'Spend by campaign' })}
          <div>${mixItems.map((x) => `<div class="bar-row" style="grid-template-columns:1fr auto;padding:3px 0">
            <span class="lab"><span class="legend-dot" style="background:${x.color}"></span>${esc(x.label)}</span>
            <span class="val num">${money(x.value, { compact: true })} · ${((x.value / Math.max(t.cost, 1)) * 100).toFixed(0)}%</span></div>`).join('')}</div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-title">Spend by network</div><div class="card-sub">As supplied in the CSV</div></div></div>
        ${networkBars}
        <div class="divider"></div>
        <table><thead><tr><th>Network</th><th class="r">Conversions</th><th class="r">ROAS</th></tr></thead>
          <tbody>${byNetwork.map((n) => `<tr><td class="name">${esc(n.key)}</td><td class="r num">${fmtNum(n.conversions, 0)}</td><td class="r num">${n.roas != null ? fmtRoas(n.roas) : 'N/A'}</td></tr>`).join('')}</tbody></table>
      </div>
    </div>
    <div class="grid g2">
      <div class="card">
        <div class="card-head"><div><div class="card-title">Spend by device</div><div class="card-sub">Bar length is share of spend</div></div></div>
        ${deviceBars}
        <div class="table-wrap" style="margin-top:10px">
          <table><thead><tr><th>Device</th><th class="r">Spend</th><th class="r">Share</th><th class="r">Conv.</th><th class="r">ROAS</th><th class="r">CPA</th></tr></thead>
          <tbody>${deviceTable}</tbody></table>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-title">Spend efficiency</div><div class="card-sub">Bubble size = conversion value. Lines mark averages.</div></div></div>
        ${scatter({ points: scatterPoints, xFmt: (v) => money(v, { compact: true }), yFmt: (v) => fmtRoas(v) })}
        <div class="small muted" style="margin-top:8px">Points to the right of the vertical line spend more than average. Points below the horizontal line return less ROAS than average. High spend with low return is the group to review first.</div>
      </div>
    </div>
    <div class="ai-box">
      <div class="ai-tag">${icon('sparkles', 12)} Interpretation</div>
      ${note.map((n) => `<p>${esc(n)}</p>`).join('')}
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ trends */
const TREND_METRICS = [
  { key: 'cost', label: 'Spend', fmt: (v, s) => fmtMoney(v, s, { compact: true }) },
  { key: 'value', label: 'Conversion value', fmt: (v, s) => fmtMoney(v, s, { compact: true }) },
  { key: 'roas', label: 'ROAS', fmt: (v) => fmtRoas(v) },
  { key: 'conversions', label: 'Conversions', fmt: (v) => fmtNum(v, 0) },
  { key: 'ctr', label: 'CTR', fmt: (v) => fmtPct(v) },
  { key: 'cpa', label: 'CPA', fmt: (v, s) => fmtMoney(v, s, { compact: true }) },
  { key: 'cpc', label: 'Avg. CPC', fmt: (v, s) => fmtMoney(v, s, { compact: true }) },
];

function viewTrends() {
  const c = context();
  const ds = c.ds;
  const sym = ds.currency;
  const metric = TREND_METRICS.find((m) => m.key === state.trends.metric) || TREND_METRICS[0];
  const recs = state.trends.campaign === 'all' ? c.curRecs : filterRecords(c.curRecs, { campaign: state.trends.campaign });
  const prevRecs = state.trends.campaign === 'all' ? c.prevRecs : filterRecords(c.prevRecs, { campaign: state.trends.campaign });
  const daily = dailySeries(recs);
  const prevDaily = dailySeries(prevRecs);
  const curVals = daily.map((d) => d[metric.key]);
  const prevVals = prevDaily.map((d) => d[metric.key]);
  const labels = daily.map((d) => d.date);
  const series = [{ name: 'Selected period', values: curVals, color: '#3b82f6' }];
  if (state.trends.compare && prevVals.length === curVals.length) {
    series.push({ name: 'Previous period', values: prevVals, color: '#8b5cf6', dashed: true });
  }

  const tCur = derive(totals(recs)), tPrev = derive(totals(prevRecs));
  const compareRows = [
    { label: 'Spend', cur: tCur.cost, prev: tPrev.cost, fmt: (v) => fmtMoney(v, sym, { compact: true }), invert: true },
    { label: 'Conversion value', cur: tCur.value, prev: tPrev.value, fmt: (v) => fmtMoney(v, sym, { compact: true }) },
    { label: 'Conversions', cur: tCur.conversions, prev: tPrev.conversions, fmt: (v) => fmtNum(v, 0) },
    { label: 'ROAS', cur: tCur.roas, prev: tPrev.roas, fmt: (v) => fmtRoas(v) },
    { label: 'CPA', cur: tCur.cpa, prev: tPrev.cpa, fmt: (v) => fmtMoney(v, sym, { compact: true }), invert: true },
    { label: 'CTR', cur: tCur.ctr, prev: tPrev.ctr, fmt: (v) => fmtPct(v), invert: false },
  ];

  const anomalies = detectAnomalies(recs, ds);
  const anomalyText = (a) => {
    const amt = (v) => (a.metric === 'CTR' ? fmtPct(v) : a.metric === 'ROAS' ? fmtRoas(v) : a.metric === 'spend' || a.metric === 'CPC' ? fmtMoney(v, sym, { compact: true }) : fmtNum(v, 1));
    return `${a.campaign} had an unusual ${a.direction} in ${a.metric} on ${fmtDate(a.date)}: ${amt(a.value)} against a recent average of ${amt(a.expected)} (${Math.abs(a.change * 100).toFixed(0)}% ${a.direction}).`;
  };

  return `<div class="stack">
    ${sampleBanner(ds)}
    <div class="card">
      <div class="card-head">
        <div><div class="card-title">Daily performance</div><div class="card-sub">${metric.label} by day${state.trends.compare ? ' · previous period dashed' : ''}</div></div>
        <div class="toolbar">
          <select id="trendMetric" aria-label="Metric">
            ${TREND_METRICS.map((m) => `<option value="${m.key}" ${m.key === metric.key ? 'selected' : ''}>${m.label}</option>`).join('')}
          </select>
          <select id="trendCampaign" aria-label="Campaign">
            <option value="all">All campaigns</option>
            ${c.campaigns.map((x) => `<option value="${esc(x.name)}" ${state.trends.campaign === x.name ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}
          </select>
          <button class="btn sm ${state.trends.compare ? '' : 'ghost'}" data-action="toggle-compare">${state.trends.compare ? 'Compare on' : 'Compare off'}</button>
        </div>
      </div>
      ${lineChart({ labels, series, height: 300, yFmt: (v) => metric.fmt(v, sym), zeroBase: false })}
      ${series.length > 1 ? legend([{ label: 'Selected period', color: '#3b82f6' }, { label: 'Previous period', color: '#8b5cf6' }]) : ''}
      <div class="footer-note">The previous-period line is aligned by day number, not by calendar date.</div>
    </div>
    <div class="grid g2">
      <div class="card">
        <div class="card-head"><div><div class="card-title">Period comparison</div><div class="card-sub">${fmtDate(c.range.from)} – ${fmtDate(c.range.to)} vs ${c.range.prevFrom ? fmtDate(c.range.prevFrom) + ' – ' + fmtDate(c.range.prevTo) : 'no comparable period'}</div></div></div>
        <table><thead><tr><th>Metric</th><th class="r">Selected</th><th class="r">Previous</th><th class="r">Change</th></tr></thead>
        <tbody>${compareRows.map((r) => `<tr>
          <td class="name">${r.label}</td>
          <td class="r num">${r.fmt(r.cur)}</td>
          <td class="r num">${r.fmt(r.prev)}</td>
          <td class="r">${changeChip(pctChange(r.cur, r.prev), { invert: r.invert })}</td>
        </tr>`).join('')}</tbody></table>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-title">Unusual changes</div><div class="card-sub">Detected against a 14-day rolling baseline</div></div></div>
        <div class="scroll-y" style="max-height:330px">
          ${anomalies.length ? anomalies.map((a) => `<div class="perf-item">
            <div class="rank" style="background:${a.direction === 'increase' ? 'var(--red-soft)' : 'var(--green-soft)'};color:${a.direction === 'increase' ? '#fca5a5' : '#34d399'}">${a.direction === 'increase' ? '▲' : '▼'}</div>
            <div class="perf-main"><div class="perf-top"><span>${esc(a.campaign)}</span><span class="num">${a.metric}</span></div>
              <div class="perf-meta">${esc(anomalyText(a))}</div></div>
          </div>`).join('') : `<div class="empty"><b>No unusual changes found</b>Day-to-day variation stayed within the expected range for the metrics with enough volume.</div>`}
        </div>
        <div class="footer-note">Low-volume days are excluded. An anomaly is a signal to investigate, not proof of a cause.</div>
      </div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ alerts */
function viewAlerts() {
  const c = context();
  const ds = c.ds;
  const tab = state.viewTab;
  const counts = {
    open: c.alerts.filter((a) => ['open', 'reviewed', 'saved'].includes(a.status)).length,
    completed: c.alerts.filter((a) => a.status === 'completed').length,
    dismissed: c.alerts.filter((a) => a.status === 'dismissed').length,
  };
  let list = c.alerts;
  if (tab === 'open') list = list.filter((a) => ['open', 'reviewed', 'saved'].includes(a.status));
  else list = list.filter((a) => a.status === tab);
  const priorityFilter = state.alertPriority || 'all';
  if (priorityFilter !== 'all') list = list.filter((a) => a.priority === priorityFilter);
  const categories = [...new Set(c.alerts.map((a) => a.category))].sort();
  const catFilter = state.alertCategory || 'all';
  if (catFilter !== 'all') list = list.filter((a) => a.category === catFilter);

  const body = list.length ? list.map((a) => {
    const statusChip = a.status === 'completed' ? '<span class="chip green">Completed</span>' : a.status === 'reviewed' ? '<span class="chip blue">Reviewed</span>' : a.status === 'dismissed' ? '<span class="chip">Dismissed</span>' : a.status === 'saved' ? '<span class="chip violet">Saved</span>' : '';
    return `<div class="alert-item ${a.priority.toLowerCase()} ${a.status === 'completed' || a.status === 'dismissed' ? 'done' : ''}">
      <div class="alert-top">${priorityChip(a.priority)}<span class="alert-title">${esc(a.title)}</span>${statusChip}<span class="alert-camp">${esc(a.category)} · ${esc(a.campaign)} · ${fmtDate(a.detectedAt)}</span></div>
      <div class="small">${esc(a.explanation)}</div>
      <div class="alert-action"><b>Recommended action:</b> ${esc(a.action)}</div>
      <div class="alert-meta"><span>Evidence: ${esc(a.evidence)}</span></div>
      <div class="alert-tools">
        <button class="btn sm" data-action="alert-status" data-alert="${a.id}" data-status="reviewed">${icon('check', 12)} Mark reviewed</button>
        <button class="btn sm" data-action="alert-status" data-alert="${a.id}" data-status="completed">Complete</button>
        <button class="btn sm ghost" data-action="alert-status" data-alert="${a.id}" data-status="saved">Save for later</button>
        <button class="btn sm ghost" data-action="alert-status" data-alert="${a.id}" data-status="dismissed">Dismiss</button>
      </div>
    </div>`;
  }).join('') : `<div class="empty"><b>Nothing here</b>No alerts match these filters. Alerts are created only when a rule threshold is met.</div>`;

  return `<div class="stack">
    ${sampleBanner(ds)}
    <div class="card">
      <div class="card-head">
        <div><div class="card-title">Prioritised actions</div><div class="card-sub">${counts.open} open · ${counts.completed} completed · ${counts.dismissed} dismissed</div></div>
        <div class="toolbar">
          <select id="alertPriority" aria-label="Filter priority">
            <option value="all">All priorities</option>
            ${['Critical', 'High', 'Moderate'].map((p) => `<option value="${p}" ${priorityFilter === p ? 'selected' : ''}>${p}</option>`).join('')}
          </select>
          <select id="alertCategory" aria-label="Filter category">
            <option value="all">All categories</option>
            ${categories.map((x) => `<option value="${esc(x)}" ${catFilter === x ? 'selected' : ''}>${esc(x)}</option>`).join('')}
          </select>
        </div>
      </div>
      <div class="tabs" style="margin-bottom:12px">
        ${[['open', `Open (${counts.open})`], ['completed', `Completed (${counts.completed})`], ['dismissed', `Dismissed (${counts.dismissed})`]].map(([k, l]) => `<button class="tab ${tab === k ? 'active' : ''}" data-action="alert-tab" data-tab="${k}">${l}</button>`).join('')}
      </div>
      <div class="stack" style="gap:9px">${body}</div>
      <div class="footer-note">Statuses are saved in this browser only. Alerts reflect the selected reporting period.</div>
    </div>
    <div class="card">
      <div class="card-head"><div><div class="card-title">Alert rules in use</div><div class="card-sub">Transparent thresholds, no invented findings</div></div></div>
      <div class="kv small">
        <span class="k">Budget inefficiency</span><span>ROAS below 60% of target on at least 5% of spend</span>
        <span class="k">Zero conversions</span><span>At least 30 clicks and 5% of spend without a conversion</span>
        <span class="k">Declining ROAS</span><span>ROAS down 20% or more with meaningful volume</span>
        <span class="k">Rising CPA</span><span>CPA up 20% or more on at least 3 conversions in both periods</span>
        <span class="k">Spend jump</span><span>Spend up 35% or more while value grows under 10%</span>
        <span class="k">Data quality</span><span>Excluded rows or a quality score under 85</span>
        <span class="k">Search-term waste</span><span>Candidates above your click and spend thresholds</span>
      </div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ simulator */
function ensureSim(c) {
  const sig = `${c.ds.id}|${c.range.from}|${c.range.to}`;
  if (state.sim.sig !== sig) {
    const budgets = initBudgets(c.campaigns);
    const total = Object.values(budgets).reduce((a, b) => a + b, 0);
    state.sim = {
      sig,
      budgets,
      ai: recommendAllocation(c.campaigns, total, 'roas'),
      total,
      objective: state.sim.objective || 'roas',
    };
  }
  return state.sim;
}

function viewSimulator() {
  const c = context();
  const ds = c.ds;
  const sym = ds.currency;
  const money = (v, o) => fmtMoney(v, sym, o);
  const sim = ensureSim(c);
  const camps = c.campaigns;

  const ai = recommendAllocation(camps, sim.total, sim.objective);
  sim.ai = ai;
  const curEst = estimateScenario(camps, Object.fromEntries(camps.map((x) => [x.name, x.cost])));
  const aiEst = estimateScenario(camps, ai);
  const customEst = estimateScenario(camps, sim.budgets);
  const allocated = Object.values(sim.budgets).reduce((a, b) => a + b, 0);
  const diff = allocated - sim.total;

  const scenarioCard = (title, est, active, note) => `
    <div class="scenario ${active ? 'active' : ''}">
      <h4>${title}</h4>
      <div class="big num">${est.roas != null ? fmtRoas(est.roas) : 'N/A'} <span class="small muted" style="font-weight:500">est. ROAS</span></div>
      <div class="row"><span>Spend</span><b class="num">${money(est.spend, { compact: true })}</b></div>
      <div class="row"><span>Conversions</span><b class="num">${fmtNum(est.conversions, 1)}</b></div>
      <div class="row"><span>Value</span><b class="num">${money(est.value, { compact: true })}</b></div>
      <div class="row"><span>CPA</span><b class="num">${est.cpa != null ? money(est.cpa, { compact: true }) : 'N/A'}</b></div>
      <div class="row"><span>vs current</span><b class="num" style="color:${est.deltas.value >= 0 ? '#34d399' : '#fca5a5'}">${Math.abs(est.deltas.value) < Math.max(1, est.spend * 0.002) ? 'no material change' : (est.deltas.value >= 0 ? '+' : '') + money(est.deltas.value, { compact: true }) + ' value'}</b></div>
      ${note ? `<div class="footer-note" style="text-align:left;padding-top:8px">${note}</div>` : ''}
    </div>`;

  const rows = camps.map((x, i) => {
    const b = sim.budgets[x.name] ?? x.cost;
    const d = Math.round(b - x.cost);
    const max = Math.max(x.cost * 2.5, sim.total * 0.3, 1000);
    const progress = clamp((b / max) * 100, 0, 100);
    const direction = d > 0 ? 'increase' : d < 0 ? 'decrease' : 'neutral';
    const trackColor = d > 0 ? 'var(--green)' : d < 0 ? 'var(--red)' : 'var(--blue)';
    return `<div class="sim-row">
      <div class="sim-name"><div class="n">${esc(x.name)}</div><div class="m">${esc(x.type)} · ${x.roas != null ? fmtRoas(x.roas) + ' ROAS' : 'ROAS N/A'} · ${x.cpa != null ? money(x.cpa, { compact: true }) + ' CPA' : 'CPA N/A'}</div></div>
      <div class="sim-input"><input class="sim-${direction}" type="number" min="0" step="50" value="${Math.round(b)}" data-sim-input="${esc(x.name)}" aria-label="Budget for ${esc(x.name)}" style="width:100%"></div>
      <div class="sim-ctrl"><input type="range" min="0" max="${Math.round(max)}" step="50" value="${Math.round(b)}" data-sim-range="${esc(x.name)}" aria-label="Budget slider for ${esc(x.name)}" style="--sim-progress:${progress.toFixed(1)}%;--sim-color:${trackColor}"></div>
      <div class="sim-delta ${d > 0 ? 'up' : d < 0 ? 'down' : 'zero'}" data-sim-delta="${esc(x.name)}">${d === 0 ? 'no change' : (d > 0 ? '+' : '') + money(d, { compact: true })}</div>
    </div>`;
  }).join('');

  const comparison = [
    { name: 'Current allocation', est: curEst },
    { name: 'AI recommended', est: aiEst },
    { name: 'Custom', est: customEst },
  ];

  return `<div class="stack">
    ${sampleBanner(ds)}
    <div class="banner">${icon('info', 16)}<div><div class="banner-title">Simulation only — no Google Ads budgets are changed.</div>
      <div class="small muted">Your CSV shows observed spend, not campaign budgets. Spend is used as a starting proxy until you enter your own allocations. Estimates assume diminishing returns: extra budget returns less per unit as spend grows.</div></div></div>
    <div class="card">
      <div class="card-head">
        <div><div class="card-title">Allocation controls</div><div class="card-sub">Total budget ${money(sim.total)} · allocated ${money(allocated)}${Math.abs(diff) > 1 ? ` · ${diff > 0 ? 'over' : 'under'} by ${money(Math.abs(diff), { compact: true })}` : ' · balanced'}</div></div>
        <div class="toolbar">
          <label class="field">Total budget
            <input type="number" id="simTotal" min="0" step="500" value="${Math.round(sim.total)}" style="width:130px">
          </label>
          <label class="field">Objective
            <select id="simObjective">
              ${[['roas', 'Maximise ROAS'], ['value', 'Maximise conversion value'], ['conversions', 'Maximise conversions'], ['cpa', 'Minimise CPA']].map(([k, l]) => `<option value="${k}" ${sim.objective === k ? 'selected' : ''}>${l}</option>`).join('')}
            </select>
          </label>
          <button class="btn primary sm" data-action="sim-ai">${icon('sparkles', 13)} Generate AI allocation</button>
          <button class="btn sm ghost" data-action="sim-reset">Reset</button>
        </div>
      </div>
      ${Math.abs(diff) > 1 ? `<div class="banner amber" style="margin-bottom:10px">${icon('alert', 15)}<div><div class="small">Your custom allocation is ${diff > 0 ? 'above' : 'below'} the total budget by ${money(Math.abs(diff))}. Adjust a slider or change the total. Estimates still calculate, but the scenario is not capped.</div></div></div>` : ''}
      <div class="stack" style="gap:0">${rows}</div>
      <div class="footer-note">Sliders are capped at 2.5× current spend, or 30% of total, whichever is larger.</div>
    </div>
    <div class="grid g3">
      ${scenarioCard('Current allocation', curEst, false, 'Observed spend, not the allocated budget.')}
      ${scenarioCard('AI recommended', aiEst, false, `Rebalanced for ${sim.objective === 'roas' ? 'ROAS' : sim.objective === 'value' ? 'conversion value' : sim.objective === 'conversions' ? 'conversion volume' : 'lower CPA'}.`)}
      ${scenarioCard('Custom scenario', customEst, true, 'Based on your slider values.')}
    </div>
    <div class="split">
      <div class="card">
        <div class="card-head"><div><div class="card-title">Scenario comparison</div><div class="card-sub">Estimates, not guarantees</div></div>
          <button class="btn sm" data-action="export-scenario">${icon('download', 13)} Export</button></div>
        <div class="table-wrap"><table><thead><tr><th>Scenario</th><th class="r">Spend</th><th class="r">Conversions</th><th class="r">Value</th><th class="r">ROAS</th><th class="r">CPA</th></tr></thead>
        <tbody>${comparison.map((r) => `<tr><td class="name">${r.name}</td><td class="r num">${money(r.est.spend)}</td><td class="r num">${fmtNum(r.est.conversions, 1)}</td><td class="r num">${money(r.est.value)}</td><td class="r num">${r.est.roas != null ? fmtRoas(r.est.roas) : 'N/A'}</td><td class="r num">${r.est.cpa != null ? money(r.est.cpa) : 'N/A'}</td></tr>`).join('')}</tbody></table></div>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-title">Budget recommendation</div><div class="card-sub">How the AI scenario was built</div></div></div>
        ${simRecommendation(c, sim, ai, aiEst, curEst, money)}
      </div>
    </div>
  </div>`;
}

function simRecommendation(c, sim, ai, aiEst, curEst, money) {
  const ranked = [...c.campaigns].sort((a, b) => {
    const ea = sim.objective === 'conversions' || sim.objective === 'cpa'
      ? (a.conversions || 0) / Math.max(a.cost, 1)
      : (a.roas || 0);
    const eb = sim.objective === 'conversions' || sim.objective === 'cpa'
      ? (b.conversions || 0) / Math.max(b.cost, 1)
      : (b.roas || 0);
    return eb - ea;
  });
  const best = ranked[0], worst = ranked[ranked.length - 1];
  const shift = best ? (ai[best.name] || 0) - best.cost : 0;
  const parts = [];
  if (best && worst && best !== worst) {
    parts.push(`${best.name} has the strongest efficiency (${best.roas != null ? fmtRoas(best.roas) + ' ROAS' : fmtNum(best.conversions, 0) + ' conversions'}). ${worst.name} is the weakest.`);
    parts.push(`The proposed mix moves about ${money(Math.abs(shift), { compact: true })} ${shift >= 0 ? 'into' : 'out of'} ${best.name} and keeps each campaign within 25% to 300% of its observed spend.`);
  }
  parts.push(`Estimated value change: ${aiEst.deltas.value >= 0 ? '+' : ''}${money(aiEst.deltas.value, { compact: true })} and estimated conversions change: ${aiEst.deltas.conversions >= 0 ? '+' : ''}${fmtNum(aiEst.deltas.conversions, 1)}.`);
  parts.push('Returns may not scale as estimated. Watch CPA for a full week after any real change.');
  return `<div class="ai-box"><div class="ai-tag">${icon('sparkles', 12)} Recommendation</div>${parts.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    <div class="divider"></div>
    <div class="small muted">Objective: ${sim.objective === 'roas' ? 'maximise ROAS' : sim.objective === 'value' ? 'maximise conversion value' : sim.objective === 'conversions' ? 'maximise conversions' : 'minimise CPA'}. The allocation uses each campaign's historical efficiency with diminishing returns. It is a simulation for discussion, not a guarantee.</div>`;
}

/* ------------------------------------------------------------------ keywords */
function viewKeywords() {
  const c = context();
  const ds = c.ds;
  const sym = ds.currency;
  const money = (v, o) => fmtMoney(v, sym, o);
  const entry = c.termsEntry;

  if (!entry) {
    return `<div class="stack">
      ${sampleBanner(ds)}
      ${emptyState('filter', 'Search-term data is required for this module',
        'The campaign dataset does not contain individual search queries. Upload a Google Ads Search Terms report to find wasteful queries. This module never invents search terms.',
        `<button class="btn primary" data-action="upload-terms">${icon('upload', 14)} Upload search terms CSV</button>
         <button class="btn" data-action="sample-terms">Load sample search terms</button>
         <button class="btn ghost" data-action="download-terms-template">${icon('download', 14)} Format template</button>`)}
      <div class="card">
        <div class="card-head"><div class="card-title">Required fields</div></div>
        <div class="kv small">
          <span class="k">Required</span><span>Search term</span>
          <span class="k">Recommended</span><span>Campaign, ad group, impressions, clicks, cost, conversions, conversion value</span>
          <span class="k">Optional</span><span>Keyword, match type, network, date</span>
          <span class="k">Thresholds</span><span>Terms below your minimum clicks and spend are not flagged</span>
        </div>
      </div>
    </div>`;
  }

  const candidates = c.termCandidates;
  const approved = entry.rows.filter((t) => state.termStatus[`${ds.id}|${t.campaign}|${t.searchTerm}`] === 'approved');
  const potential = candidates.reduce((a, t) => a + t.cost, 0);
  const statusFor = (t) => state.termStatus[`${ds.id}|${t.campaign}|${t.searchTerm}`];

  const tableRows = candidates.length ? candidates.map((t) => {
    const st = statusFor(t);
    return `<tr>
      <td class="name"><div class="t-name">${esc(t.searchTerm)}</div><div class="t-sub">${esc(t.matchType || 'Match type not supplied')}${t.keyword ? ' · ' + esc(t.keyword) : ''}</div></td>
      <td class="small">${esc(t.campaign)}</td>
      <td class="r num">${money(t.cost)}</td>
      <td class="r num">${fmtNum(t.clicks, 0)}</td>
      <td class="r num">${t.conversions != null ? fmtNum(t.conversions, 0) : 'N/A'}</td>
      <td class="r num">${t.cpa != null ? money(t.cpa) : 'N/A'}</td>
      <td><span class="chip ${t.confidence === 'High' ? 'red' : t.confidence === 'Medium' ? 'amber' : ''}">${t.confidence}</span></td>
      <td class="small" style="max-width:260px">${esc(t.reasons[0])}</td>
      <td>
        <div class="toolbar" style="gap:4px">
          <button class="btn sm ${st === 'approved' ? 'primary' : ''}" data-action="term-status" data-term="${esc(t.searchTerm)}" data-termcamp="${esc(t.campaign)}" data-status="approved">${st === 'approved' ? 'Approved' : 'Approve'}</button>
          <button class="btn sm ghost" data-action="term-status" data-term="${esc(t.searchTerm)}" data-termcamp="${esc(t.campaign)}" data-status="rejected">${st === 'rejected' ? 'Rejected' : 'Reject'}</button>
          <button class="btn sm ghost" data-action="term-status" data-term="${esc(t.searchTerm)}" data-termcamp="${esc(t.campaign)}" data-status="review">${st === 'review' ? 'Reviewing' : 'Review'}</button>
        </div>
      </td>
    </tr>`;
  }).join('') : `<tr><td colspan="9"><div class="empty"><b>No candidates above your thresholds</b>Lower the minimum clicks or spend to widen the search, or accept that no term shows clear waste.</div></td></tr>`;

  const approvedList = approved.map((t) => `<tr><td>${esc(t.searchTerm)}</td><td>${esc(t.campaign)}</td><td>Phrase</td><td class="r num">${money(t.cost)}</td></tr>`).join('');

  return `<div class="stack">
    ${sampleBanner(ds)}
    <div class="banner">${icon('info', 16)}<div><div class="banner-title">Keywords are reviewed, never added automatically.</div>
      <div class="small muted">A zero-conversion term is not automatically irrelevant. Check the query context before you exclude it. Search-term file: ${esc(entry.fileName)}${entry.source === 'sample' ? ' (sample)' : ''} · ${fmtNum(entry.rows.length, 0)} terms.</div></div></div>
    <div class="card">
      <div class="card-head">
        <div><div class="card-title">Detection settings</div><div class="card-sub">Low-volume terms are not flagged</div></div>
        <div class="toolbar">
          <label class="field">Min. clicks <input type="number" id="termClicks" min="0" value="${state.termOpts.minClicks}" style="width:82px"></label>
          <label class="field">Min. spend <input type="number" id="termSpend" min="0" step="50" value="${state.termOpts.minSpend}" style="width:96px"></label>
          <button class="btn sm" data-action="upload-terms">${icon('upload', 13)} Replace file</button>
        </div>
      </div>
      <div class="stat-strip">
        <div class="stat-box"><div class="k">Terms analysed</div><div class="v num">${fmtNum(entry.rows.length, 0)}</div><div class="s">in this file</div></div>
        <div class="stat-box"><div class="k">Candidates</div><div class="v num">${candidates.length}</div><div class="s">above thresholds</div></div>
        <div class="stat-box"><div class="k">Potential waste</div><div class="v num">${money(potential, { compact: true })}</div><div class="s">in this file's period</div></div>
        <div class="stat-box"><div class="k">Approved</div><div class="v num">${approved.length}</div><div class="s">ready to export</div></div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><div><div class="card-title">Candidate negative keywords</div><div class="card-sub">${candidates.length} candidates · sorted by spend</div></div>
        <button class="btn sm primary" data-action="export-negatives" ${approved.length ? '' : 'disabled'}>${icon('download', 13)} Export approved (${approved.length})</button></div>
      <div class="table-wrap"><table>
        <thead><tr><th>Search term</th><th>Campaign</th><th class="r">Spend</th><th class="r">Clicks</th><th class="r">Conv.</th><th class="r">CPA</th><th>Confidence</th><th>Why flagged</th><th>Decision</th></tr></thead>
        <tbody>${tableRows}</tbody>
      </table></div>
      <div class="footer-note">Exposure is based on the historical spend in this file. Suggested match type is a starting point only.</div>
    </div>
    ${approved.length ? `<div class="card">
      <div class="card-head"><div><div class="card-title">Approved list</div><div class="card-sub">Export and review in Google Ads before adding</div></div></div>
      <table><thead><tr><th>Search term</th><th>Campaign</th><th>Match type</th><th class="r">Historical spend</th></tr></thead><tbody>${approvedList}</tbody></table>
    </div>` : ''}
  </div>`;
}

/* ------------------------------------------------------------------ roas */
function viewRoas() {
  const c = context();
  const ds = c.ds;
  const sym = ds.currency;
  const money = (v, o) => fmtMoney(v, sym, o);
  const cur = c.cur;
  const target = c.targets.roas;
  const current = cur.roas;
  const gap = current != null ? target - current : null;
  const requiredValue = current != null && cur.cost > 0 ? target * cur.cost : null;
  const requiredConversions = cur.aov && cur.aov > 0 && requiredValue != null ? requiredValue / cur.aov : null;
  const progress = current != null ? clamp((current / target) * 100, 0, 100) : 0;

  const byDevice = groupTotals(c.curRecs, (r) => r.device).filter((d) => d.key !== 'Not specified');
  const byNetwork = groupTotals(c.curRecs, (r) => r.network);
  const byType = groupTotals(c.curRecs, (r) => r.campaignType);
  const ops = roasOpportunities({ ds, cur, campaigns: c.campaigns, targets: c.targets, byDevice, byNetwork, byType, series: c.daily });
  const groups = [
    { key: 'Immediate', label: 'Immediate actions', sub: 'This week', icon: 'alert' },
    { key: 'Short-term', label: 'Short-term optimisation', sub: 'Next 2–4 weeks', icon: 'target' },
    { key: 'Long-term', label: 'Long-term opportunities', sub: 'This quarter', icon: 'trend' },
  ];

  const opCard = (o) => `<div class="rec">
    <div class="alert-top" style="margin-bottom:6px">${priorityChip(o.priority)}<h4 style="margin:0;flex:1">${esc(o.title)}</h4><span class="chip ${o.confidence === 'High' ? 'green' : o.confidence === 'Medium' ? 'blue' : ''}">${o.confidence} confidence</span></div>
    <div class="line"><span class="k">Finding</span><span class="v">${esc(o.finding)}</span></div>
    <div class="line"><span class="k">Evidence</span><span class="v">${o.evidence.map(esc).join('<br>')}</span></div>
    <div class="line"><span class="k">Impact</span><span class="v">${esc(o.impact)}</span></div>
    <div class="line"><span class="k">Action</span><span class="v">${esc(o.recommendation)}</span></div>
    <div class="line"><span class="k">Direction</span><span class="v">${esc(o.direction)}</span></div>
    <div class="line"><span class="k">Limitations</span><span class="v muted">${esc(o.limitations)}</span></div>
    <div class="toolbar" style="margin-top:8px"><span class="pill">${esc(o.difficulty)} difficulty</span><span class="pill">Priority: ${esc(o.priority)}</span></div>
  </div>`;

  return `<div class="stack">
    ${sampleBanner(ds)}
    <div class="split">
      <div class="card">
        <div class="card-head"><div><div class="card-title">ROAS gap</div><div class="card-sub">Current return vs your target</div></div>
          <label class="field" style="min-width:110px">Target ROAS <input type="number" id="roasTarget" min="0.1" step="0.1" value="${target}" style="width:92px"></label></div>
        <div class="score-wrap" style="align-items:center">
          <div style="flex:1;min-width:200px">
            <div class="kpi-label">Current ROAS</div>
            <div class="kpi-value num" style="font-size:34px">${current != null ? fmtRoas(current) : 'N/A'}</div>
            <div class="kpi-foot" style="margin-top:6px">Target ${fmtRoas(target)}${gap != null ? ` · ${gap > 0 ? 'gap of ' + fmtRoas(gap) : 'target met'}` : ''}</div>
            <div class="progress" style="margin-top:10px;height:8px"><i style="width:${progress}%;background:${current != null && current >= target ? '#10b981' : '#3b82f6'}"></i></div>
            <div class="tiny muted" style="margin-top:4px">${current != null ? Math.round(progress) + '% of target' : 'ROAS needs cost and conversion value'}</div>
          </div>
        </div>
        <div class="divider"></div>
        <div class="grid g2" style="gap:10px">
          <div class="stat-box"><div class="k">Current value</div><div class="v num">${cur.hasValue ? money(cur.value, { compact: true }) : 'N/A'}</div><div class="s">on ${money(cur.cost, { compact: true })} spend</div></div>
          <div class="stat-box"><div class="k">Value needed at same spend</div><div class="v num">${requiredValue != null ? money(requiredValue, { compact: true }) : 'N/A'}</div><div class="s">${requiredValue != null && cur.hasValue ? (requiredValue - cur.value > 0 ? '+' + money(requiredValue - cur.value, { compact: true }) : 'target already reached') : 'needs conversion value'}</div></div>
          <div class="stat-box"><div class="k">Conversions needed</div><div class="v num">${requiredConversions != null ? fmtNum(Math.ceil(requiredConversions), 0) : 'N/A'}</div><div class="s">${cur.aov ? 'at current value per conversion ' + money(cur.aov, { compact: true }) : 'needs conversion value and count'}</div></div>
          <div class="stat-box"><div class="k">Current conversions</div><div class="v num">${cur.hasConv ? fmtNum(cur.conversions, 0) : 'N/A'}</div><div class="s">${cur.cpa != null ? 'CPA ' + money(cur.cpa, { compact: true }) : ''}</div></div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-title">Dimensions analysed</div><div class="card-sub">Only dimensions present in your data</div></div></div>
        <div class="stack" style="gap:10px">
          ${byDevice.length ? `<div><div class="tiny muted" style="margin-bottom:4px">DEVICE</div>${deviceRoasRows(byDevice, money)}</div>` : '<div class="small muted">No device dimension.</div>'}
          ${byNetwork.length ? `<div><div class="tiny muted" style="margin-bottom:4px">NETWORK</div>${deviceRoasRows(byNetwork, money)}</div>` : ''}
          ${byType.length ? `<div><div class="tiny muted" style="margin-bottom:4px">CAMPAIGN TYPE</div>${deviceRoasRows(byType, money)}</div>` : ''}
        </div>
        <div class="divider"></div>
        <div class="small muted">A dimension with weak ROAS is a place to investigate, not an instruction to cut. Conversion tracking and audience intent can explain the difference.</div>
      </div>
    </div>
    <div class="section-head">
      <div><div class="section-title">Personalised action plan</div><div class="section-sub">${ops.length} opportunities, derived from this dataset</div></div>
      <button class="btn sm" data-action="export-plan">${icon('download', 13)} Export plan</button>
    </div>
    ${groups.map((g) => {
      const list = ops.filter((o) => o.horizon === g.key);
      if (!list.length) return '';
      return `<div class="card">
        <div class="card-head"><div><div class="card-title">${icon(g.icon, 15)} ${g.label}</div><div class="card-sub">${g.sub}</div></div><span class="pill">${list.length}</span></div>
        <div class="stack" style="gap:10px">${list.map(opCard).join('')}</div>
      </div>`;
    }).join('')}
    <div class="banner amber">${icon('info', 16)}<div><div class="small">These are recommendations, not guarantees. No specific ROAS improvement is promised, because a projection needs a clearly explained simulation. Use the Budget Simulator to test a change before you make it.</div></div></div>
  </div>`;
}

function deviceRoasRows(items, money) {
  const max = Math.max(...items.map((x) => x.cost), 1);
  return items.map((x, i) => `<div class="bar-row">
    <span class="lab">${esc(x.key)}</span>
    <span class="bar-track"><i style="width:${Math.max(3, (x.cost / max) * 100)}%;background:${colorFor(i)}"></i></span>
    <span class="val num">${x.roas != null ? fmtRoas(x.roas) : 'N/A'}${x.cpa != null ? ' · ' + money(x.cpa, { compact: true }) : ''}</span>
  </div>`).join('');
}

/* ------------------------------------------------------------------ data */
function viewData() {
  const ds = activeDataset();
  if (!ds) return viewEmpty();
  const q = ds.quality;
  const mappingRows = FIELDS.filter((f) => !f.key.startsWith('_')).map((f) => {
    const h = ds.mapping[f.key];
    return `<tr><td class="small">${esc(f.label)}${f.required ? ' <span class="chip blue" style="padding:1px 5px;font-size:9px">required</span>' : ''}</td>
      <td class="small ${h ? '' : 'muted'}">${h ? esc(h) : 'Not supplied'}</td>
      <td>${h ? `<span class="chip green" style="padding:1px 6px;font-size:9.5px">mapped</span>` : `<span class="chip" style="padding:1px 6px;font-size:9.5px">optional</span>`}</td></tr>`;
  }).join('');
  const derivedMapped = FIELDS.filter((f) => f.key.startsWith('_') && ds.mapping[f.key]);

  return `<div class="stack">
    ${sampleBanner(ds)}
    <div class="grid g4">
      <div class="stat-box"><div class="k">Rows imported</div><div class="v num">${fmtNum(q.imported, 0)}</div><div class="s">of ${fmtNum(q.rowsInFile, 0)} in file</div></div>
      <div class="stat-box"><div class="k">Excluded</div><div class="v num">${fmtNum(q.excluded, 0)}</div><div class="s">${q.duplicates} duplicates</div></div>
      <div class="stat-box"><div class="k">Data quality</div><div class="v num">${q.score}/100</div><div class="s">${q.inconsistent} inconsistent rows</div></div>
      <div class="stat-box"><div class="k">Date range</div><div class="v num" style="font-size:13px">${fmtDate(ds.dateFrom)} – ${fmtDate(ds.dateTo)}</div><div class="s">${new Set(ds.records.map((r) => r.date)).size} days</div></div>
    </div>
    <div class="split">
      <div class="card">
        <div class="card-head"><div><div class="card-title">Dataset</div><div class="card-sub">${esc(ds.name)}</div></div>
          <button class="btn sm danger" data-action="remove-dataset">Remove</button></div>
        <div class="kv small">
          <span class="k">File</span><span>${esc(ds.fileName)}</span>
          <span class="k">Currency</span><span>${ds.currency} (${esc(ds.currencyDetectedFrom)})</span>
          <span class="k">Campaigns</span><span>${new Set(ds.records.map((r) => r.campaign)).size}</span>
          <span class="k">Devices</span><span>${[...new Set(ds.records.map((r) => r.device))].join(', ')}</span>
          <span class="k">Networks</span><span>${[...new Set(ds.records.map((r) => r.network))].join(', ')}</span>
          <span class="k">Imported</span><span>${new Date(ds.addedAt).toLocaleString()}</span>
          <span class="k">Source</span><span>${ds.source === 'sample' ? 'Sample (synthetic)' : 'Your upload'}</span>
          <span class="k">Search terms</span><span>${c_terms(ds.id)}</span>
        </div>
        <div class="divider"></div>
        <div class="toolbar">
          <button class="btn primary sm" data-action="upload">${icon('upload', 13)} Upload CSV</button>
          <button class="btn sm" data-action="download-sample">${icon('download', 13)} Sample CSV</button>
          <button class="btn sm" data-action="export-report">${icon('download', 13)} Report</button>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-title">Processing summary</div><div class="card-sub">Review issues before relying on small differences</div></div></div>
        <div class="stack" style="gap:8px">
          ${q.issues.length ? q.issues.map((i) => `<div class="banner ${i.severity === 'warning' ? 'amber' : ''}" style="padding:9px 11px">${icon(i.severity === 'warning' ? 'alert' : 'info', 14)}<div class="small">${esc(i.message)}</div></div>`).join('') : `<div class="banner">${icon('check', 15)}<div class="small">Every row passed validation. No duplicates or inconsistent metrics were found.</div></div>`}
          ${q.excludedExamples.length ? `<div class="small muted">Examples of excluded rows: ${q.excludedExamples.map((e) => `row ${e.rowNo} — ${esc(e.reason)}`).join('; ')}</div>` : ''}
          <div class="divider"></div>
          <div class="small muted">Derived metrics are recalculated from impressions, clicks, cost, conversions and value. Imported CTR, CPC, conversion rate, CPA and ROAS are used only for cross-checks${derivedMapped.length ? ` (${derivedMapped.map((f) => f.label).join(', ')})` : ''}.</div>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><div><div class="card-title">Column mapping</div><div class="card-sub">Flexible matching for alternative header names</div></div></div>
      <div class="table-wrap"><table><thead><tr><th>Internal field</th><th>Your column</th><th>Status</th></tr></thead><tbody>${mappingRows}</tbody></table></div>
      ${ds.unmatched.length ? `<div class="small muted" style="margin-top:8px">Unmatched columns, kept for reference: ${ds.unmatched.map(esc).join(', ')}</div>` : ''}
    </div>
    <div class="card">
      <div class="card-head"><div><div class="card-title">Search-term report</div><div class="card-sub">Required for the Negative Keyword Finder</div></div>
        <div class="toolbar">
          <button class="btn sm" data-action="upload-terms">${icon('upload', 13)} Upload search terms</button>
          <button class="btn sm ghost" data-action="sample-terms">Use sample</button>
        </div></div>
      <div class="small muted">${c_terms(ds.id)}</div>
    </div>
  </div>`;
}

function c_terms(dsId) {
  const e = state.searchTerms[dsId];
  return e ? `${fmtNum(e.rows.length, 0)} terms from ${esc(e.fileName)}${e.source === 'sample' ? ' (sample)' : ''}` : 'Not uploaded';
}

function viewEmpty() {
  return `<div class="stack">
    <div class="welcome-hero">
      <h1>From advertising data to <span>advertising decisions.</span></h1>
      <p>Upload a Google Ads CSV and get a health score, a waste analysis, budget simulations and a prioritised action plan. No account connection is needed.</p>
    </div>
    <div class="card">
      <div class="upload-zone" id="dropZone">
        <div class="uz-icon">${icon('upload', 22)}</div>
        <h3>Drop a Google Ads CSV here</h3>
        <p>or click to browse. Comma-separated UTF-8. Minimum columns: date, campaign, impressions, clicks, cost and currency. Column names are matched automatically.</p>
        <div class="toolbar" style="justify-content:center;margin-top:14px">
          <button class="btn primary" data-action="upload">Choose CSV</button>
          <button class="btn" data-action="download-sample">${icon('download', 14)} Download sample CSV</button>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><div><div class="card-title">What you get</div><div class="card-sub">Nine modules, all driven by your measured rows</div></div></div>
      <div class="steps">
        <div class="step"><b>Health score</b>Five weighted signals, with missing data marked N/A</div>
        <div class="step"><b>Leaks</b>Zero-conversion spend and falling ROAS, ranked by impact</div>
        <div class="step"><b>Simulator</b>Move budget and see estimated returns, clearly labelled</div>
        <div class="step"><b>Action plan</b>Prioritised fixes with evidence and confidence</div>
      </div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ settings */
function viewSettings() {
  const c = context();
  const ds = activeDataset();
  const t = state.targets;
  return `<div class="stack">
    <div class="split">
      <div class="card">
        <div class="card-head"><div><div class="card-title">Targets and benchmarks</div><div class="card-sub">Used by the health score, labels, alerts and planner</div></div></div>
        <div class="stack" style="gap:12px">
          <label class="field">Target ROAS
            <input type="number" id="setRoas" min="0.1" step="0.1" value="${t.roas}" style="max-width:180px">
          </label>
          <label class="field">Target CPA (leave empty to use the current average CPA as the benchmark)
            <input type="number" id="setCpa" min="0" step="10" value="${t.cpa ?? ''}" placeholder="${c && c.cur.cpa != null ? c.cur.cpa.toFixed(0) : 'auto'}" style="max-width:180px">
          </label>
          <label class="field">CTR benchmark (%)
            <input type="number" id="setCtr" min="0.1" step="0.1" value="${t.ctr}" style="max-width:180px">
          </label>
          <div class="toolbar"><button class="btn primary sm" data-action="save-targets">Save targets</button><button class="btn sm ghost" data-action="reset-targets">Reset to defaults</button></div>
          <div class="small muted">Changes apply immediately to every module. They are stored in this browser only.</div>
        </div>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-title">Health score model</div><div class="card-sub">Fixed weights, renormalised when a component is unavailable</div></div></div>
        <div class="kv small">
          <span class="k">ROAS / efficiency</span><span>30%</span>
          <span class="k">CPA performance</span><span>25%</span>
          <span class="k">CTR / engagement</span><span>15%</span>
          <span class="k">Budget efficiency</span><span>15%</span>
          <span class="k">Data quality</span><span>15%</span>
        </div>
        <div class="divider"></div>
        <div class="small muted">The score is an interpretation, not an official Google Ads metric. When budget, conversion or tracking evidence is missing, that component shows N/A and the remaining weights are rescaled. A score is hidden when no component is available.</div>
      </div>
    </div>
    <div class="split">
      <div class="card">
        <div class="card-head"><div><div class="card-title">Display</div><div class="card-sub">Dark-first, with a light option</div></div></div>
        <div class="toolbar">
          <button class="btn ${state.theme === 'dark' ? 'primary' : ''}" data-action="theme" data-theme="dark">${icon('moon', 14)} Dark</button>
          <button class="btn ${state.theme === 'light' ? 'primary' : ''}" data-action="theme" data-theme="light">${icon('sun', 14)} Light</button>
        </div>
        <div class="divider"></div>
        <div class="small muted">Fonts: Inter. Charts are drawn locally in your browser. No data leaves this page.</div>
      </div>
      <div class="card">
        <div class="card-head"><div><div class="card-title">Data and privacy</div><div class="card-sub">Nothing is sent to a third party</div></div></div>
        <div class="small muted">Your CSV is parsed in this browser tab. Datasets are not uploaded to a server and are not saved after you close the page. Alert and keyword decisions are saved in this browser only.</div>
        <div class="divider"></div>
        <div class="toolbar">
          <button class="btn sm" data-action="download-sample">${icon('download', 13)} Sample campaign CSV</button>
          <button class="btn sm" data-action="download-terms-template">${icon('download', 13)} Search-terms template</button>
          <button class="btn sm danger" data-action="clear-local">Clear saved preferences</button>
        </div>
      </div>
    </div>
    ${ds ? `<div class="card"><div class="card-head"><div><div class="card-title">Current dataset</div><div class="card-sub">${esc(ds.name)}</div></div><button class="btn sm" data-goto="data">Open data sources</button></div>
      <div class="kv small"><span class="k">Rows</span><span>${fmtNum(ds.quality.imported, 0)}</span><span class="k">Quality</span><span>${ds.quality.score}/100</span><span class="k">Range</span><span>${fmtDate(ds.dateFrom)} – ${fmtDate(ds.dateTo)}</span><span class="k">Currency</span><span>${ds.currency}</span></div>
    </div>` : ''}
  </div>`;
}

/* ------------------------------------------------------------------ render */
function renderView() {
  const root = $('#view');
  const ds = activeDataset();
  if (!ds && !['settings', 'data'].includes(state.view)) {
    root.innerHTML = viewEmpty();
    renderChrome();
    return;
  }
  const map = {
    overview: viewOverview, campaigns: viewCampaigns, simulator: viewSimulator,
    keywords: viewKeywords, roas: viewRoas, spending: viewSpending, trends: viewTrends,
    alerts: viewAlerts, data: viewData, settings: viewSettings,
  };
  try {
    root.innerHTML = (map[state.view] || viewOverview)();
  } catch (err) {
    console.error(err);
    root.innerHTML = `<div class="card"><div class="empty"><b>This section could not be drawn</b>${esc(err.message)}<br><br><button class="btn sm" onclick="location.reload()">Reload</button></div></div>`;
  }
  paintIcons(root);
  renderChrome();
}

/* ------------------------------------------------------------------ navigation */
function go(view) {
  if (!TITLES[view]) view = 'overview';
  state.view = view;
  if (location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
  $('#app').classList.remove('nav-open');
  renderView();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ------------------------------------------------------------------ upload flow */
function openUpload(file) {
  if (!file) return;
  if (!/\.csv$/i.test(file.name)) return toast('Please choose a .csv file.');
  if (file.size > 12 * 1024 * 1024) return toast('File is too large. Keep the CSV under 12 MB.');
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = parseCSV(String(reader.result));
      if (!parsed.headers.length || !parsed.rows.length) return toast('This file has no usable rows.');
      if (parsed.rows.length > 120000) return toast('Too many rows. Split the export to under 120,000 rows.');
      const { mapping, unmatched } = suggestMapping(parsed.headers);
      state.pending = { parsed, mapping, fileName: file.name, unmatched };
      renderMappingModal();
    } catch (e) {
      console.error(e);
      toast('This CSV could not be read.');
    }
  };
  reader.onerror = () => toast('The file could not be read.');
  reader.readAsText(file, 'utf-8');
}

function renderMappingModal() {
  const p = state.pending;
  const previewHeaders = Object.values(p.mapping).filter(Boolean).slice(0, 6);
  const mappingFields = FIELDS;
  const modal = `
    <div class="modal" id="uploadModal">
      <div class="modal-card">
        <div class="modal-head">
          <div><div class="card-title">Map your columns</div><div class="card-sub">${esc(p.fileName)} · ${fmtNum(p.parsed.rows.length, 0)} rows · ${p.parsed.headers.length} columns</div></div>
          <button class="icon-btn" data-action="close-modal" aria-label="Close">${icon('x', 16)}</button>
        </div>
        <div class="small muted" style="margin-bottom:10px">Column names were matched automatically. Required fields are marked. You can change any match.</div>
        <div id="mappingError"></div>
        <div class="grid g2" style="gap:8px 14px;max-height:300px;overflow-y:auto;padding-right:4px">
          ${mappingFields.map((f) => `<label class="field" style="font-size:11.5px">${esc(f.label)}${f.required ? ' *' : ''}
            <select data-map="${f.key}">
              <option value="">— not mapped —</option>
              ${p.parsed.headers.map((h) => `<option value="${esc(h)}" ${p.mapping[f.key] === h ? 'selected' : ''}>${esc(h)}</option>`).join('')}
            </select></label>`).join('')}
        </div>
        <div class="divider"></div>
        <div class="card-title" style="font-size:12px;margin-bottom:6px">Preview</div>
        <div class="table-wrap" style="max-height:180px;overflow:auto">
          <table><thead><tr>${previewHeaders.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead>
            <tbody>${p.parsed.rows.slice(0, 3).map((r) => `<tr>${previewHeaders.map((h) => `<td class="small">${esc(r[h] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table>
        </div>
        ${p.unmatched.length ? `<div class="small muted" style="margin-top:8px">Unmatched columns: ${p.unmatched.map(esc).join(', ')}</div>` : ''}
        <div class="toolbar" style="justify-content:flex-end;margin-top:14px">
          <button class="btn ghost" data-action="close-modal">Cancel</button>
          <button class="btn primary" data-action="run-import">${icon('sparkles', 14)} Analyse this file</button>
        </div>
      </div>
    </div>`;
  $('#modalRoot').innerHTML = modal;
  paintIcons($('#modalRoot'));
}

function runImport() {
  const p = state.pending;
  if (!p) return;
  const { ok, missing } = validateMapping(p.mapping, p.parsed.headers);
  if (!ok) {
    $('#mappingError').innerHTML = `<div class="banner amber">${icon('alert', 15)}<div class="small">Map these required fields before you continue: <b>${missing.map((k) => FIELDS.find((f) => f.key === k).label).join(', ')}</b>.</div></div>`;
    return;
  }
  try {
    const result = buildDataset(p.parsed, p.mapping, { fileName: p.fileName, name: p.fileName.replace(/\.csv$/i, ''), source: 'upload' });
    if (result.error) return toast(result.error);
    const ds = result.dataset;
    state.datasets.push(ds);
    state.activeId = ds.id;
    state.period = '30';
    state.table = { sort: 'cost', dir: 'desc', q: '', type: 'all', expanded: null };
    state.sim.sig = null;
    closeModal();
    state.pending = null;
    toast(`${fmtNum(ds.quality.imported, 0)} rows imported · ${ds.quality.excluded} excluded`);
    go('overview');
  } catch (e) {
    console.error(e);
    toast('The file could not be analysed. Check the column values.');
  }
}

function closeModal() {
  $('#modalRoot').innerHTML = '';
  state.pending = null;
}

function openCustomRange() {
  const ds = activeDataset();
  if (!ds) return;
  const from = state.period === 'custom' && state.customRange ? state.customRange.from : ds.dateFrom;
  const to = state.period === 'custom' && state.customRange ? state.customRange.to : ds.dateTo;
  $('#modalRoot').innerHTML = `<div class="modal" id="rangeModal"><div class="modal-card" style="max-width:420px">
    <div class="modal-head"><div><div class="card-title">Custom reporting period</div><div class="card-sub">Available: ${fmtDate(ds.dateFrom)} – ${fmtDate(ds.dateTo)}</div></div>
      <button class="icon-btn" data-action="close-modal">${icon('x', 16)}</button></div>
    <div class="grid g2" style="gap:10px">
      <label class="field">From <input type="date" id="rangeFrom" min="${ds.dateFrom}" max="${ds.dateTo}" value="${from}"></label>
      <label class="field">To <input type="date" id="rangeTo" min="${ds.dateFrom}" max="${ds.dateTo}" value="${to}"></label>
    </div>
    <div id="rangeError"></div>
    <div class="toolbar" style="justify-content:flex-end;margin-top:14px">
      <button class="btn ghost" data-action="close-modal">Cancel</button>
      <button class="btn primary" data-action="apply-range">Apply</button>
    </div>
  </div></div>`;
  paintIcons($('#modalRoot'));
}

function applyCustomRange() {
  const ds = activeDataset();
  const from = $('#rangeFrom')?.value, to = $('#rangeTo')?.value;
  if (!from || !to || from > to || from < ds.dateFrom || to > ds.dateTo) {
    $('#rangeError').innerHTML = `<div class="banner amber" style="margin-top:10px">${icon('alert', 14)}<div class="small">Choose a valid range inside the dataset dates.</div></div>`;
    return;
  }
  state.customRange = { from, to };
  state.period = 'custom';
  state.sim.sig = null;
  closeModal();
  renderView();
}

/* ------------------------------------------------------------------ search terms upload */
function openTerms(file) {
  if (!file) return;
  const ds = activeDataset();
  if (!ds) return toast('Import a campaign dataset first.');
  if (!/\.csv$/i.test(file.name)) return toast('Please choose a .csv file.');
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = parseCSV(String(reader.result));
      const mapping = suggestTermMapping(parsed.headers);
      if (!mapping.searchTerm) return toast('No search term column was found in this file.');
      const res = buildTerms(parsed, mapping);
      if (res.error) return toast(res.error);
      state.searchTerms[ds.id] = { rows: res.terms, fileName: file.name, source: 'upload' };
      toast(`${fmtNum(res.terms.length, 0)} search terms loaded`);
      go('keywords');
    } catch (e) {
      console.error(e);
      toast('This search-terms file could not be read.');
    }
  };
  reader.readAsText(file, 'utf-8');
}

/* ------------------------------------------------------------------ exports */
function exportReport() {
  const c = context();
  if (!c) return toast('No dataset to report.');
  const ds = c.ds;
  const sym = ds.currency;
  const money = (v) => fmtMoney(v, sym, { compact: true });
  const lines = [];
  lines.push(`# Google Ads Intelligence Report`);
  lines.push('');
  lines.push(`Dataset: ${ds.name}${ds.source === 'sample' ? ' (sample data)' : ''}`);
  lines.push(`Reporting period: ${fmtDate(c.range.from)} – ${fmtDate(c.range.to)} (${c.range.days} days)`);
  lines.push(`Comparison: ${c.range.prevFrom ? fmtDate(c.range.prevFrom) + ' – ' + fmtDate(c.range.prevTo) : 'no comparable period'}`);
  lines.push(`Currency: ${sym}. Generated: ${new Date().toLocaleString()}.`);
  lines.push('');
  lines.push(`## Latest available performance`);
  lines.push(`- Spend: ${fmtMoney(c.cur.cost, sym)}`);
  lines.push(`- Conversion value: ${c.cur.hasValue ? fmtMoney(c.cur.value, sym) : 'N/A'}`);
  lines.push(`- Conversions: ${c.cur.hasConv ? fmtNum(c.cur.conversions, 0) : 'N/A'}`);
  lines.push(`- ROAS: ${c.cur.roas != null ? fmtRoas(c.cur.roas) : 'N/A'} (target ${fmtRoas(c.targets.roas)})`);
  lines.push(`- CPA: ${c.cur.cpa != null ? fmtMoney(c.cur.cpa, sym) : 'N/A'}`);
  lines.push(`- CTR: ${fmtPct(c.cur.ctr)} · Avg. CPC: ${c.cur.cpc != null ? fmtMoney(c.cur.cpc, sym) : 'N/A'} · Conversion rate: ${fmtPct(c.cur.cvr)}`);
  lines.push('');
  lines.push(`## Campaign health score: ${c.health.score}/100 (${c.health.status.label})`);
  c.health.components.forEach((x) => lines.push(`- ${x.label} (${x.weight}%): ${x.score != null ? Math.round(x.score) + '/100' : 'unavailable'}`));
  lines.push('');
  lines.push(`## Top performers`);
  c.ranked.top.forEach((x) => lines.push(`- ${x.campaign}: ${x.reason}`));
  lines.push('');
  lines.push(`## Worst performers (spend-weighted)`);
  c.ranked.worst.forEach((x) => lines.push(`- ${x.campaign}: ${x.reason}`));
  lines.push('');
  lines.push(`## Open action alerts`);
  c.alerts.filter((a) => ['open', 'reviewed', 'saved'].includes(a.status)).forEach((a) => {
    lines.push(`### [${a.priority}] ${a.title} — ${a.campaign}`);
    lines.push(`Finding: ${a.explanation}`);
    lines.push(`Evidence: ${a.evidence}`);
    lines.push(`Next action: ${a.action}`);
    lines.push('');
  });
  if (!c.alerts.length) lines.push('No alerts were triggered for this period.');
  lines.push('');
  lines.push(`## Data quality`);
  lines.push(`${c.ds.quality.imported} rows imported, ${c.ds.quality.excluded} excluded, ${c.ds.quality.duplicates} duplicates, quality score ${c.ds.quality.score}/100.`);
  lines.push('');
  lines.push(`## Notes`);
  lines.push('Figures are calculated from the uploaded rows. Estimates and simulations are labelled. The health score is an interpretation, not an official Google Ads metric. Recommendations need human approval.');
  download(`${ds.name.replace(/[^a-z0-9\-_ ]/gi, '').trim() || 'google-ads'}-report.md`, lines.join('\n'), 'text/markdown');
  toast('Report downloaded');
}

function exportCampaigns() {
  const c = context();
  const assessed = c.campaigns.map((x) => ({ ...x, ...assessCampaign(x, { ...c.cur, currency: c.ds.currency }, c.targets, c.cur.cost) }));
  const rows = assessed.map((x) => [x.name, x.type, x.cost, x.conversions ?? '', x.value ?? '', x.cpa ?? '', x.roas ?? '', x.label, x.reason, x.recommendation]);
  download('campaign-performance.csv', toCSV(['Campaign', 'Type', 'Spend', 'Conversions', 'Conversion value', 'CPA', 'ROAS', 'Health', 'Reason', 'Recommendation'], rows));
  toast('Campaign CSV downloaded');
}

function exportScenario() {
  const c = context();
  const sim = ensureSim(c);
  const ai = recommendAllocation(c.campaigns, sim.total, sim.objective);
  const curEst = estimateScenario(c.campaigns, Object.fromEntries(c.campaigns.map((x) => [x.name, x.cost])));
  const aiEst = estimateScenario(c.campaigns, ai);
  const rows = [];
  for (const [label, budgets, est] of [['Current observed', Object.fromEntries(c.campaigns.map((x) => [x.name, x.cost])), curEst], ['AI recommended', ai, aiEst], ['Custom', sim.budgets, estimateScenario(c.campaigns, sim.budgets)]]) {
    for (const x of c.campaigns) rows.push([label, x.name, x.cost, Math.round(budgets[x.name] ?? x.cost), x.roas ?? '', x.cpa ?? '', est.roas ?? '', est.cpa ?? '']);
    rows.push([label, 'TOTAL', est.spend, est.spend, est.roas ?? '', est.cpa ?? '', est.roas ?? '', est.cpa ?? '']);
  }
  download('budget-scenarios.csv', toCSV(['Scenario', 'Campaign', 'Observed spend', 'Proposed budget', 'Current ROAS', 'Current CPA', 'Estimated scenario ROAS', 'Estimated scenario CPA'], rows));
  toast('Scenario exported (estimates, not actuals)');
}

function exportNegatives() {
  const c = context();
  const ds = c.ds;
  const approved = (c.termsEntry?.rows || []).filter((t) => state.termStatus[`${ds.id}|${t.campaign}|${t.searchTerm}`] === 'approved');
  if (!approved.length) return toast('Approve at least one candidate first.');
  const rows = approved.map((t) => {
    const cand = c.termCandidates.find((x) => x.searchTerm === t.searchTerm && x.campaign === t.campaign);
    return [t.searchTerm, t.campaign, cand?.matchTypeSuggestion || 'Phrase', t.cost ?? 0, t.clicks ?? 0, t.conversions ?? 0, cand?.confidence || ''];
  });
  download('negative-keywords.csv', toCSV(['Search term', 'Campaign', 'Suggested match type', 'Historical cost', 'Clicks', 'Conversions', 'Confidence'], rows));
  toast('Negative keyword list downloaded');
}

function exportPlan() {
  const c = context();
  const byDevice = groupTotals(c.curRecs, (r) => r.device);
  const ops = roasOpportunities({ ds: c.ds, cur: c.cur, campaigns: c.campaigns, targets: c.targets, byDevice, byNetwork: groupTotals(c.curRecs, (r) => r.network), byType: groupTotals(c.curRecs, (r) => r.campaignType), series: c.daily });
  const lines = [`# ROAS Improvement Plan`, `Dataset: ${c.ds.name}`, `Period: ${fmtDate(c.range.from)} – ${fmtDate(c.range.to)}`, `Current ROAS: ${c.cur.roas != null ? fmtRoas(c.cur.roas) : 'N/A'} · Target: ${fmtRoas(c.targets.roas)}`, ''];
  for (const o of ops) {
    lines.push(`## [${o.horizon}] ${o.title}`);
    lines.push(`Finding: ${o.finding}`);
    lines.push(`Evidence: ${o.evidence.join(' | ')}`);
    lines.push(`Impact: ${o.impact}`);
    lines.push(`Recommendation: ${o.recommendation}`);
    lines.push(`Priority: ${o.priority} · Difficulty: ${o.difficulty} · Confidence: ${o.confidence}`);
    lines.push(`Limitations: ${o.limitations}`);
    lines.push('');
  }
  download('roas-improvement-plan.md', lines.join('\n'), 'text/markdown');
  toast('ROAS plan downloaded');
}

/* ------------------------------------------------------------------ data actions */
function loadSample() {
  try {
    const csv = sampleCSV(90, 2);
    const parsed = parseCSV(csv);
    const { mapping } = suggestMapping(parsed.headers);
    const res = buildDataset(parsed, mapping, { fileName: 'google-ads-demo-90-days.csv', name: 'Sample — 90 days', source: 'sample' });
    if (res.error) return toast(res.error);
    state.datasets.push(res.dataset);
    state.activeId = res.dataset.id;
    state.period = '30';
    state.sim.sig = null;
    toast('Sample dataset loaded — synthetic data');
    go('overview');
  } catch (e) { console.error(e); toast('Could not load the sample.'); }
}

function loadSampleTerms() {
  const ds = activeDataset();
  if (!ds) return toast('Import a dataset first.');
  state.searchTerms[ds.id] = { rows: buildSampleTerms(ds), fileName: 'sample-search-terms.csv', source: 'sample' };
  toast('Sample search terms loaded');
  go('keywords');
}

/* ------------------------------------------------------------------ events */
function bindEvents() {
  // nav + sidebar
  document.addEventListener('click', (e) => {
    const nav = e.target.closest('#nav a');
    if (nav) { e.preventDefault(); go(nav.dataset.view); return; }
    const goto = e.target.closest('[data-goto]');
    if (goto) { e.preventDefault(); go(goto.dataset.goto); return; }
    if (e.target.closest('#menuBtn')) { $('#app').classList.add('nav-open'); return; }
    if (e.target.closest('#sidebarBackdrop')) { $('#app').classList.remove('nav-open'); return; }
    if (e.target.closest('#collapseBtn')) {
      state.collapsed = !state.collapsed;
      persist();
      syncSidebar();
      return;
    }
    if (e.target.closest('#themeBtn')) { toggleTheme(); return; }
    if (e.target.id === 'uploadModal') { closeModal(); return; }
    if (e.target.id === 'rangeModal') { closeModal(); return; }
    if (e.target.closest('#uploadBtn')) { $('#fileInput').click(); return; }

    const row = e.target.closest('tbody tr[data-camp]');
    if (row && state.view === 'campaigns' && !e.target.closest('button')) {
      const name = row.dataset.camp;
      state.table.expanded = state.table.expanded === name ? null : name;
      renderView();
      return;
    }

    const act = e.target.closest('[data-action]');
    if (!act) return;
    const a = act.dataset.action;
    if (a === 'close-modal') return closeModal();
    if (a === 'upload') return $('#fileInput').click();
    if (a === 'upload-terms') return $('#termsInput').click();
    if (a === 'sample-terms') return loadSampleTerms();
    if (a === 'download-sample') { download('google-ads-sample.csv', sampleCSV(90, 2)); return toast('Sample CSV downloaded'); }
    if (a === 'download-terms-template') { download('search-terms-sample.csv', sampleTermsCSV()); return toast('Search-terms template downloaded'); }
    if (a === 'run-import') return runImport();
    if (a === 'apply-range') return applyCustomRange();
    if (a === 'export-report') return exportReport();
    if (a === 'export-campaigns') return exportCampaigns();
    if (a === 'export-scenario') return exportScenario();
    if (a === 'export-negatives') return exportNegatives();
    if (a === 'export-plan') return exportPlan();
    if (a === 'toggle-compare') { state.trends.compare = !state.trends.compare; return renderView(); }
    if (a === 'alert-tab') { state.viewTab = act.dataset.tab; return renderView(); }
    if (a === 'alert-status') {
      const id = act.dataset.alert;
      state.alertStatus[id] = act.dataset.status;
      persist();
      const c = context();
      const card = act.closest('.alert-item');
      if (c && act.dataset.status === 'dismissed') {
        renderView();
      } else {
        toast(act.dataset.status === 'completed' ? 'Alert marked complete' : act.dataset.status === 'saved' ? 'Alert saved' : 'Alert reviewed');
        renderView();
      }
      return;
    }
    if (a === 'term-status') {
      const ds = activeDataset();
      if (!ds) return;
      const key = `${ds.id}|${act.dataset.termcamp}|${act.dataset.term}`;
      if (state.termStatus[key] === act.dataset.status) delete state.termStatus[key];
      else state.termStatus[key] = act.dataset.status;
      persist();
      return renderView();
    }
    if (a === 'sim-reset') {
      const c = context(); if (!c) return;
      state.sim.sig = null; ensureSim(c);
      return renderView();
    }
    if (a === 'sim-ai') {
      const c = context(); if (!c) return;
      const sim = ensureSim(c);
      sim.budgets = { ...recommendAllocation(c.campaigns, sim.total, sim.objective) };
      state.sim.sig = sim.sig;
      toast('AI allocation applied to the custom scenario');
      return renderView();
    }
    if (a === 'sim-campaign') {
      const name = act.dataset.name;
      const c = context(); if (!c) return;
      const sim = ensureSim(c);
      sim.budgets[name] = Math.round(clamp((sim.budgets[name] || 0) * 1.15, 0, Math.max(1e9, sim.total)));
      go('simulator');
      return;
    }
    if (a === 'save-targets') {
      const roas = parseFloat($('#setRoas').value);
      const cpaRaw = $('#setCpa').value.trim();
      const cpa = cpaRaw === '' ? null : parseFloat(cpaRaw);
      const ctr = parseFloat($('#setCtr').value);
      state.targets.roas = isNum(roas) && roas > 0 ? roas : DEFAULT_TARGETS.roas;
      state.targets.cpa = isNum(cpa) && cpa > 0 ? cpa : null;
      state.targets.ctr = isNum(ctr) && ctr > 0 ? ctr : DEFAULT_TARGETS.ctr;
      persist(); toast('Targets saved'); return renderView();
    }
    if (a === 'reset-targets') {
      state.targets = { roas: DEFAULT_TARGETS.roas, cpa: null, ctr: DEFAULT_TARGETS.ctr };
      persist(); toast('Targets reset'); return renderView();
    }
    if (a === 'theme') { setTheme(act.dataset.theme); return renderView(); }
    if (a === 'remove-dataset') {
      const ds = activeDataset(); if (!ds) return;
      if (!confirm(`Remove "${ds.name}"? This only clears it from this browser session.`)) return;
      state.datasets = state.datasets.filter((d) => d.id !== ds.id);
      delete state.searchTerms[ds.id];
      state.activeId = state.datasets[0]?.id || null;
      state.sim.sig = null;
      toast('Dataset removed');
      return go(state.activeId ? 'overview' : 'data');
    }
    if (a === 'clear-local') {
      if (!confirm('Clear saved targets, alert statuses and keyword decisions?')) return;
      try { localStorage.removeItem(LS_KEY); } catch {}
      state.targets = { roas: DEFAULT_TARGETS.roas, cpa: null, ctr: DEFAULT_TARGETS.ctr };
      state.alertStatus = {}; state.termStatus = {};
      toast('Saved preferences cleared');
      return renderView();
    }
  });

  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'datasetSelect') {
      state.activeId = t.value;
      state.period = '30';
      state.sim.sig = null;
      state.table.expanded = null;
      return renderView();
    }
    if (t.id === 'periodSelect') {
      if (t.value === 'custom') return openCustomRange();
      state.period = t.value;
      state.sim.sig = null;
      return renderView();
    }
    if (t.dataset.map && state.pending) {
      state.pending.mapping[t.dataset.map] = t.value || undefined;
      if (!t.value) delete state.pending.mapping[t.dataset.map];
      return;
    }
    if (t.id === 'typeFilter') { state.table.type = t.value; return renderView(); }
    if (t.id === 'campSearch') { return; }
    if (t.id === 'trendMetric') { state.trends.metric = t.value; return renderView(); }
    if (t.id === 'trendCampaign') { state.trends.campaign = t.value; return renderView(); }
    if (t.id === 'spendCampaign') { state.spending.campaign = t.value; return renderView(); }
    if (t.id === 'alertPriority') { state.alertPriority = t.value; return renderView(); }
    if (t.id === 'alertCategory') { state.alertCategory = t.value; return renderView(); }
    if (t.id === 'roasTarget') {
      const v = parseFloat(t.value);
      if (isNum(v) && v > 0) { state.targets.roas = v; persist(); renderView(); }
      return;
    }
    if (t.id === 'termClicks') {
      const v = parseInt(t.value, 10);
      if (isNum(v) && v >= 0) { state.termOpts.minClicks = v; persist(); renderView(); }
      return;
    }
    if (t.id === 'termSpend') {
      const v = parseInt(t.value, 10);
      if (isNum(v) && v >= 0) { state.termOpts.minSpend = v; persist(); renderView(); }
      return;
    }
    if (t.id === 'simObjective') {
      const c = context(); if (!c) return;
      state.sim.objective = t.value;
      const sim = ensureSim(c);
      sim.objective = t.value;
      sim.ai = recommendAllocation(c.campaigns, sim.total, sim.objective);
      return renderView();
    }
    if (t.id === 'simTotal') {
      const v = parseFloat(t.value);
      const c = context(); if (!c) return;
      const sim = ensureSim(c);
      if (isNum(v) && v >= 0) sim.total = v;
      return renderView();
    }
    if (t.dataset.simInput) {
      const c = context(); if (!c) return;
      const sim = ensureSim(c);
      const v = parseFloat(t.value);
      sim.budgets[t.dataset.simInput] = isNum(v) && v >= 0 ? v : 0;
      return renderView();
    }
  });

  document.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'campSearch') {
      state.table.q = t.value;
      renderView();
      const el = $('#campSearch');
      if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      return;
    }
    if (t.dataset.simRange) {
      const c = context(); if (!c) return;
      const sim = ensureSim(c);
      const name = t.dataset.simRange;
      const v = parseFloat(t.value);
      sim.budgets[name] = isNum(v) ? v : 0;
      const row = t.closest('.sim-row');
      const out = row?.querySelector('[data-sim-delta]');
      const num = row?.querySelector('[data-sim-input]');
      const camp = c.campaigns.find((x) => x.name === name);
      if (out && camp) {
        const d = sim.budgets[name] - camp.cost;
        out.textContent = d === 0 ? 'no change' : (d > 0 ? '+' : '') + fmtMoney(d, c.ds.currency, { compact: true });
        out.className = `sim-delta ${d > 0 ? 'up' : d < 0 ? 'down' : 'zero'}`;
        const direction = d > 0 ? 'increase' : d < 0 ? 'decrease' : 'neutral';
        const trackColor = d > 0 ? 'var(--green)' : d < 0 ? 'var(--red)' : 'var(--blue)';
        const max = parseFloat(t.max) || 1;
        t.style.setProperty('--sim-progress', `${clamp((sim.budgets[name] / max) * 100, 0, 100).toFixed(1)}%`);
        t.style.setProperty('--sim-color', trackColor);
        if (num) num.className = `sim-${direction}`;
      }
      if (num) num.value = Math.round(sim.budgets[name]);
      updateSimScenarios(c, sim);
      return;
    }
  });

  $('#fileInput').addEventListener('change', (e) => { openUpload(e.target.files[0]); e.target.value = ''; });
  $('#termsInput').addEventListener('change', (e) => { openTerms(e.target.files[0]); e.target.value = ''; });

  // drag and drop
  document.addEventListener('dragover', (e) => {
    const z = e.target.closest('#dropZone');
    if (z) { e.preventDefault(); z.classList.add('drag'); }
  });
  document.addEventListener('dragleave', (e) => {
    const z = e.target.closest('#dropZone');
    if (z) z.classList.remove('drag');
  });
  document.addEventListener('drop', (e) => {
    const z = e.target.closest('#dropZone');
    if (!z) return;
    e.preventDefault();
    z.classList.remove('drag');
    const file = e.dataTransfer.files?.[0];
    if (file) openUpload(file);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeModal();
  });

  window.addEventListener('hashchange', () => {
    const v = location.hash.replace('#', '');
    if (TITLES[v] && v !== state.view) { state.view = v; renderView(); window.scrollTo({ top: 0, behavior: 'instant' }); }
  });
}

function updateSimScenarios(c, sim) {
  const camp = c.campaigns;
  const ai = recommendAllocation(camp, sim.total, sim.objective);
  const curEst = estimateScenario(camp, Object.fromEntries(camp.map((x) => [x.name, x.cost])));
  const aiEst = estimateScenario(camp, ai);
  const customEst = estimateScenario(camp, sim.budgets);
  const container = document.querySelector('.grid.g3');
  if (!container) return;
  const money = (v, o) => fmtMoney(v, c.ds.currency, o);
  const scenarioCard = (title, est, active) => `
    <div class="scenario ${active ? 'active' : ''}">
      <h4>${title}</h4>
      <div class="big num">${est.roas != null ? fmtRoas(est.roas) : 'N/A'} <span class="small muted" style="font-weight:500">est. ROAS</span></div>
      <div class="row"><span>Spend</span><b class="num">${money(est.spend, { compact: true })}</b></div>
      <div class="row"><span>Conversions</span><b class="num">${fmtNum(est.conversions, 1)}</b></div>
      <div class="row"><span>Value</span><b class="num">${money(est.value, { compact: true })}</b></div>
      <div class="row"><span>CPA</span><b class="num">${est.cpa != null ? money(est.cpa, { compact: true }) : 'N/A'}</b></div>
      <div class="row"><span>vs current</span><b class="num" style="color:${est.deltas.value >= 0 ? '#34d399' : '#fca5a5'}">${Math.abs(est.deltas.value) < Math.max(1, est.spend * 0.002) ? 'no material change' : (est.deltas.value >= 0 ? '+' : '') + money(est.deltas.value, { compact: true }) + ' value'}</b></div>
    </div>`;
  container.innerHTML = scenarioCard('Current allocation', curEst, false) + scenarioCard('AI recommended', aiEst, false) + scenarioCard('Custom scenario', customEst, true);
}

/* ------------------------------------------------------------------ theme + boot */
function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  persist();
}
function toggleTheme() {
  setTheme(state.theme === 'dark' ? 'light' : 'dark');
  renderView();
}

function boot() {
  paintIcons(document);
  if (window.innerWidth <= 960) $('#menuBtn').style.display = 'grid';
  syncSidebar();
  window.addEventListener('resize', () => {
    $('#menuBtn').style.display = window.innerWidth <= 960 ? 'grid' : 'none';
    if (window.innerWidth > 960) $('#app').classList.remove('nav-open');
    syncSidebar();
  });
  bindEvents();
  const hash = location.hash.replace('#', '');
  const startView = TITLES[hash] ? hash : 'overview';
  state.view = startView;
  // Load labelled sample data so the dashboard is usable on first visit.
  loadSample();
  // loadSample() opens the overview; keep a deep link to another section.
  if (startView !== state.view) go(startView);
}

boot();
