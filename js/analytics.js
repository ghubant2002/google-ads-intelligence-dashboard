// Deterministic analytics + rule-based interpretation. No fabricated metrics: every
// statement is generated from values computed here, and missing data limits the output.
import { safeDiv, addDays, daysBetween, clamp, isNum, sum, groupBy, fmtMoney, fmtRoas, fmtPct, fmtNum, pctChange } from './util.js';

export const DEFAULT_TARGETS = { roas: 3.0, cpa: null, ctr: 2.0 };

export function filterRecords(records, f = {}) {
  return records.filter((r) => {
    if (f.from && r.date < f.from) return false;
    if (f.to && r.date > f.to) return false;
    if (f.campaign && r.campaign !== f.campaign) return false;
    if (f.device && r.device !== f.device) return false;
    if (f.network && r.network !== f.network) return false;
    if (f.campaignType && r.campaignType !== f.campaignType) return false;
    return true;
  });
}

export function totals(recs) {
  const t = { impressions: 0, clicks: 0, cost: 0, conversions: 0, value: 0, rows: recs.length, convRows: 0, valueRows: 0 };
  for (const r of recs) {
    t.impressions += r.impressions || 0;
    t.clicks += r.clicks || 0;
    t.cost += r.cost || 0;
    if (r.conversions != null) { t.conversions += r.conversions; t.convRows++; }
    if (r.conversionValue != null) { t.value += r.conversionValue; t.valueRows++; }
  }
  return t;
}

export function derive(t) {
  const hasConv = t.convRows > 0;
  const hasValue = t.valueRows > 0;
  return {
    ...t,
    hasConv, hasValue,
    ctr: safeDiv(t.clicks, t.impressions) != null ? (t.clicks / t.impressions) * 100 : null,
    cpc: safeDiv(t.cost, t.clicks),
    cvr: hasConv && t.clicks > 0 ? (t.conversions / t.clicks) * 100 : null,
    cpa: hasConv && t.conversions > 0 ? t.cost / t.conversions : null,
    roas: hasValue && t.cost > 0 ? t.value / t.cost : null,
    aov: hasValue && hasConv && t.conversions > 0 ? t.value / t.conversions : null,
  };
}

export function groupTotals(recs, keyFn) {
  const map = groupBy(recs, keyFn);
  const out = [];
  for (const [key, rows] of map) out.push({ key, ...derive(totals(rows)), rows });
  return out;
}

export function byCampaign(recs) {
  const groups = groupTotals(recs, (r) => r.campaign);
  return groups.map((g) => {
    const first = g.rows[0] || {};
    return {
      name: g.key, type: first.campaignType || 'Not specified', status: first.status || '',
      objective: first.objective || '', ...g,
    };
  }).sort((a, b) => b.cost - a.cost);
}

export function dailySeries(recs) {
  const groups = groupTotals(recs, (r) => r.date);
  return groups.sort((a, b) => (a.key < b.key ? -1 : 1)).map((g) => ({ date: g.key, ...g }));
}

/* ---------------- periods ---------------- */

export const PERIODS = [
  { key: '7', label: 'Last 7 days' },
  { key: '14', label: 'Last 14 days' },
  { key: '30', label: 'Last 30 days' },
  { key: '60', label: 'Last 60 days' },
  { key: '90', label: 'Last 90 days' },
  { key: 'all', label: 'All available dates' },
];

export function rangeFor(ds, key) {
  const to = ds.dateTo;
  const span = daysBetween(ds.dateFrom, ds.dateTo);
  const n = key === 'all' || !key ? span : Math.min(+key, span);
  const from = addDays(to, -(n - 1));
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(n - 1));
  const clipped = prevFrom < ds.dateFrom;
  return { from, to, days: n, prevFrom: clipped ? null : prevFrom, prevTo, clipped };
}

/* ---------------- targets ---------------- */

export function resolveTargets(ds, cur, overrides = {}) {
  const accountCPA = cur.cpa != null ? cur.cpa : null;
  const targetCPA = isNum(overrides.cpa) && overrides.cpa > 0
    ? overrides.cpa
    : accountCPA != null ? +accountCPA.toFixed(2) : null;
  return {
    roas: isNum(overrides.roas) && overrides.roas > 0 ? overrides.roas : DEFAULT_TARGETS.roas,
    cpa: targetCPA,
    ctr: isNum(overrides.ctr) && overrides.ctr > 0 ? overrides.ctr : DEFAULT_TARGETS.ctr,
    cpaDefaulted: !(isNum(overrides.cpa) && overrides.cpa > 0),
  };
}

/* ---------------- health score ---------------- */

const COMPONENTS = [
  { key: 'roas', label: 'ROAS / conversion efficiency', weight: 30 },
  { key: 'cpa', label: 'CPA performance', weight: 25 },
  { key: 'ctr', label: 'CTR / engagement quality', weight: 15 },
  { key: 'budget', label: 'Budget efficiency', weight: 15 },
  { key: 'data', label: 'Tracking & data quality', weight: 15 },
];

export function roasComponent(roas, target) {
  if (roas == null || !isNum(roas)) return null;
  if (roas >= target * 2) return 100;
  if (roas >= target) return 85 + 15 * ((roas - target) / target);
  return (85 * roas) / Math.max(target, 0.01);
}

export function cpaComponent(cpa, target) {
  if (cpa == null || !isNum(cpa) || !isNum(target) || target <= 0) return null;
  if (cpa <= target * 0.5) return 100;
  if (cpa <= target) return 100 - 30 * ((cpa - target * 0.5) / (target * 0.5));
  return clamp((70 * target) / cpa, 0, 70);
}

export function ctrComponent(ctr, target) {
  if (ctr == null || !isNum(ctr)) return null;
  return clamp((70 * ctr) / Math.max(target, 0.01), 0, 100);
}

export function healthScore(agg, campaigns, targets, qualityScore) {
  const components = [];
  const totalSpend = agg.cost || 0;

  components.push({ ...COMPONENTS[0], score: roasComponent(agg.roas, targets.roas) });
  components.push({ ...COMPONENTS[1], score: cpaComponent(agg.cpa, targets.cpa) });
  components.push({ ...COMPONENTS[2], score: ctrComponent(agg.ctr, targets.ctr) });

  // Budget efficiency: share of spend in campaigns meeting the ROAS target (or CPA target).
  let efficientSpend = 0, measurableSpend = 0;
  for (const c of campaigns) {
    const meets = agg.hasValue && c.roas != null
      ? c.roas >= targets.roas
      : agg.hasConv && c.cpa != null && targets.cpa
        ? c.cpa <= targets.cpa * 1.25
        : null;
    if (meets == null) continue;
    measurableSpend += c.cost;
    if (meets) efficientSpend += c.cost;
  }
  const budgetScore = measurableSpend > 0 ? clamp((efficientSpend / measurableSpend) * 100, 0, 100) : null;
  components.push({ ...COMPONENTS[3], score: budgetScore, detail: measurableSpend > 0 ? `${Math.round((efficientSpend / totalSpend) * 100)}% of spend is in campaigns at or above target` : null });

  components.push({ ...COMPONENTS[4], score: isNum(qualityScore) ? qualityScore : null });

  const usable = components.filter((c) => c.score != null);
  const weightSum = sum(usable, (c) => c.weight);
  const raw = weightSum > 0 ? sum(usable, (c) => c.score * c.weight) / weightSum : 0;
  let score = Math.round(clamp(raw, 0, 100));
  const coverage = weightSum / 100;
  // Don't present a precise score when a large share of evidence is missing.
  if (qualityScore != null) score = Math.round(score);

  return {
    score,
    coverage,
    components,
    unavailable: components.filter((c) => c.score == null),
    status: scoreStatus(score),
  };
}

export function scoreStatus(score) {
  if (score >= 80) return { label: 'Strong', tone: 'green', text: 'Strong performance, with room to scale what works.' };
  if (score >= 65) return { label: 'Healthy', tone: 'green', text: 'Healthy account with clear optimisation opportunities.' };
  if (score >= 50) return { label: 'Needs attention', tone: 'amber', text: 'Mixed performance. Several areas need work this week.' };
  return { label: 'Underperforming', tone: 'red', text: 'Material efficiency issues. Fix the largest leaks first.' };
}

/* ---------------- campaign assessment ---------------- */

export function assessCampaign(c, account, targets, totalSpend) {
  const spendShare = totalSpend > 0 ? c.cost / totalSpend : 0;
  const meaningful = c.clicks >= 20 && c.cost >= Math.max(200, totalSpend * 0.01);
  let label, tone, reason, drivers = [];

  if (!account.hasConv || c.conversions == null) {
    label = c.clicks > 0 ? 'Insufficient data' : 'Insufficient data';
    tone = 'neutral';
    reason = 'No conversion data is available for this campaign.';
  } else if (c.conversions === 0) {
    if (!meaningful) { label = 'Insufficient data'; tone = 'neutral'; reason = 'Low volume so far. Not enough evidence to judge efficiency.'; }
    else { label = 'Underperforming'; tone = 'red'; reason = `Spent ${fmtMoney(c.cost, account.currency)} with no recorded conversions.`; }
  } else if (account.hasValue && c.roas != null) {
    drivers.push(`ROAS ${fmtRoas(c.roas)} vs ${fmtRoas(targets.roas)} target`);
    if (c.roas >= targets.roas * 1.25) { label = 'Strong performer'; tone = 'green'; reason = 'Returns well above target with real conversion volume.'; }
    else if (c.roas >= targets.roas) { label = 'Healthy'; tone = 'green'; reason = 'Returns at or above the ROAS target.'; }
    else if (c.roas >= targets.roas * 0.65) { label = 'Needs attention'; tone = 'amber'; reason = 'Returns below target; some spend is not paying back.'; }
    else { label = 'Underperforming'; tone = 'red'; reason = 'Returns far below target. This campaign is the main efficiency leak.'; }
    if (targets.cpa && c.cpa != null && c.cpa > targets.cpa * 1.3) drivers.push(`CPA ${fmtMoney(c.cpa, account.currency, { compact: true })} above target`);
  } else if (targets.cpa && c.cpa != null) {
    drivers.push(`CPA ${fmtMoney(c.cpa, account.currency, { compact: true })} vs ${fmtMoney(targets.cpa, account.currency, { compact: true })} target`);
    if (c.cpa <= targets.cpa) { label = 'Healthy'; tone = 'green'; reason = 'Cost per conversion is within target.'; }
    else if (c.cpa <= targets.cpa * 1.4) { label = 'Needs attention'; tone = 'amber'; reason = 'Cost per conversion is above target.'; }
    else { label = 'Underperforming'; tone = 'red'; reason = 'Cost per conversion is well above target.'; }
  } else {
    label = 'Insufficient data'; tone = 'neutral'; reason = 'Conversion value is missing, so ROAS cannot be judged.';
  }

  return {
    label, tone, reason: reason + (drivers.length ? ' ' + drivers.join('; ') + '.' : ''),
    recommendation: recommendationFor(label, c, account, spendShare),
    spendShare, meaningful,
  };
}

function recommendationFor(label, c, account, share) {
  if (label === 'Strong performer') return 'Protect it. Test a 10–15% budget increase and recheck CPA.';
  if (label === 'Healthy') return 'Keep running. Review search terms and device bids weekly.';
  if (label === 'Needs attention') return 'Tighten targeting and test a 10% trim. Compare CPA next period.';
  if (label === 'Underperforming') return share > 0.1
    ? 'Cut budget now and review keywords, search terms and landing pages.'
    : 'Pause or cut budget, then rebuild targeting around converting terms.';
  return 'Collect more clicks and conversions before acting.';
}

export function rankPerformers(campaigns, account, targets) {
  const withConv = campaigns.filter((c) => c.conversions != null && c.conversions > 0 && c.cost > 0);
  // A campaign below the target should not be called a top performer just because
  // it is the best of a weak group. Fall back only when fewer than two clear passes.
  const passing = withConv.filter((c) => (account.hasValue && c.roas != null
    ? c.roas >= targets.roas
    : account.hasConv && c.cpa != null && targets.cpa ? c.cpa <= targets.cpa * 1.15 : true));
  const topPool = passing.length >= 2 ? passing : withConv;
  const maxVal = Math.max(...topPool.map((c) => c.value), 1);
  const maxConv = Math.max(...topPool.map((c) => c.conversions), 1);
  const maxRoas = Math.max(...topPool.map((c) => c.roas || 0), targets.roas);
  const maxCpa = Math.max(...topPool.map((c) => c.cpa || 0), 1);

  const scored = topPool.map((c) => {
    const valueScore = (c.value / maxVal) * 100;
    const convScore = (c.conversions / maxConv) * 100;
    const roasScore = clamp(((c.roas || 0) / (maxRoas || 1)) * 100, 0, 100);
    const cpaScore = c.cpa != null ? clamp(100 - (c.cpa / maxCpa) * 100, 0, 100) : 0;
    const composite = roasScore * 0.4 + valueScore * 0.2 + convScore * 0.2 + cpaScore * 0.1 + clamp((c.cvr || 0) * 4, 0, 100) * 0.1;
    return { ...c, composite, roasScore, valueScore, convScore, cpaScore };
  }).sort((a, b) => b.composite - a.composite);

  const top = scored.slice(0, 4).map((c) => ({
    campaign: c.name,
    reason: [
      `ROAS ${fmtRoas(c.roas)}`,
      `value ${fmtMoney(c.value, account.currency, { compact: true })}`,
      `${fmtNum(c.conversions, 0)} conversions`,
      c.cpa != null ? `CPA ${fmtMoney(c.cpa, account.currency, { compact: true })}` : null,
    ].filter(Boolean).join(' · '),
    ...c,
  }));

  const totalSpend = campaigns.reduce((a, c) => a + c.cost, 0);
  const flagged = campaigns.filter((c) => {
    if (c.cost <= 0) return false;
    if (account.hasConv && c.conversions === 0) return true;
    if (account.hasValue && c.roas != null) return c.roas < targets.roas;
    if (account.hasConv && c.cpa != null && targets.cpa) return c.cpa > targets.cpa;
    return account.hasConv && c.conversions != null;
  });
  const worstPool = flagged
    .map((c) => {
      const roasGap = account.hasValue && c.roas != null ? clamp((targets.roas - c.roas) / targets.roas, 0, 1.5) : 0.4;
      const zeroPenalty = account.hasConv && c.conversions === 0 ? 0.55 : 0;
      const cpaPenalty = account.hasConv && c.cpa != null && targets.cpa && c.cpa > targets.cpa ? clamp((c.cpa - targets.cpa) / targets.cpa, 0, 1) * 0.3 : 0;
      const wasteScore = (totalSpend > 0 ? c.cost / totalSpend : 0) * (0.45 + roasGap + zeroPenalty + cpaPenalty);
      return { ...c, wasteScore };
    })
    .sort((a, b) => b.wasteScore - a.wasteScore);

  const worst = worstPool.slice(0, 4).map((c) => {
    const rs = [];
    if (account.hasConv && c.conversions === 0) rs.push(`no conversions on ${fmtMoney(c.cost, account.currency)} spend`);
    if (account.hasValue && c.roas != null) rs.push(`ROAS ${fmtRoas(c.roas)} below ${fmtRoas(targets.roas)} target`);
    if (account.hasConv && c.cpa != null && targets.cpa && c.cpa > targets.cpa) rs.push(`CPA ${fmtMoney(c.cpa, account.currency, { compact: true })} above target`);
    if (c.cost / Math.max(totalSpend, 1) > 0.12) rs.push(`${Math.round((c.cost / totalSpend) * 100)}% of all spend`);
    return { campaign: c.name, reason: rs.join(' · ') || 'Weak efficiency for its spend level.', ...c };
  });

  return { top, worst };
}

/* ---------------- alerts ---------------- */

export function buildAlerts({ ds, curRecs, prevRecs, cur, prev, campaigns, prevCampaigns, targets, quality, termCandidates = [], period }) {
  const alerts = [];
  const totalSpend = cur.cost || 0;
  const sym = ds.currency;
  const money = (v) => fmtMoney(v, sym, { compact: true });
  const prevMap = new Map(prevCampaigns.map((c) => [c.name, c]));
  const add = (a) => alerts.push({
    id: 'a-' + hashKey(a.category + '|' + a.campaign + '|' + a.title),
    detectedAt: period.to || ds.dateTo,
    ...a,
  });

  for (const c of campaigns) {
    const pc = prevMap.get(c.name);
    const share = totalSpend > 0 ? c.cost / totalSpend : 0;

    if (cur.hasValue && c.roas != null && c.roas < targets.roas * 0.6 && c.cost >= Math.max(500, totalSpend * 0.05) && cur.hasConv) {
      add({
        category: 'Budget inefficiency', priority: share > 0.12 ? 'Critical' : 'High',
        title: 'Spend is not paying back', campaign: c.name,
        explanation: `${c.name} consumed ${money(c.cost)} (${Math.round(share * 100)}% of spend) and returned ${fmtRoas(c.roas)} ROAS, against a ${fmtRoas(targets.roas)} target.`,
        action: 'Move part of this budget to campaigns at or above target. Review placements, audiences and search terms first.',
        evidence: `Spend ${money(c.cost)} · Value ${money(c.value)} · Conversions ${fmtNum(c.conversions, 0)} · ROAS ${fmtRoas(c.roas)}`,
        metrics: { spend: c.cost, roas: c.roas, conversions: c.conversions },
      });
    }

    if (cur.hasConv && c.conversions === 0 && c.cost >= Math.max(500, totalSpend * 0.05) && c.clicks >= 30) {
      add({
        category: 'Conversion decline', priority: 'High',
        title: 'Paid clicks, no conversions', campaign: c.name,
        explanation: `${c.name} recorded ${fmtNum(c.clicks, 0)} clicks and ${money(c.cost)} in spend with zero conversions in this period.`,
        action: 'Check conversion tracking on this campaign, then review search terms and the landing page before adding budget.',
        evidence: `Clicks ${fmtNum(c.clicks, 0)} · Cost ${money(c.cost)} · Conversions 0`,
      });
    }

    if (pc && cur.hasValue && pc.hasValue && c.roas != null && pc.roas != null && pc.roas > 0 && cur.hasConv) {
      const drop = (pc.roas - c.roas) / pc.roas * 100;
      if (drop >= 20 && c.cost >= 300 && pc.conversions >= 3) {
        add({
          category: 'Declining ROAS', priority: drop >= 40 ? 'High' : 'Moderate',
          title: 'ROAS fell against the previous period', campaign: c.name,
          explanation: `${c.name} ROAS moved from ${fmtRoas(pc.roas)} to ${fmtRoas(c.roas)} (${drop.toFixed(0)}% lower), while spend changed from ${money(pc.cost)} to ${money(c.cost)}.`,
          action: 'Compare CPC, conversion rate and device mix with the previous period. Fix the weakest of these before changing bids.',
          evidence: `Prev ROAS ${fmtRoas(pc.roas)} · Now ${fmtRoas(c.roas)} · Prev conversions ${fmtNum(pc.conversions, 0)} · Now ${fmtNum(c.conversions, 0)}`,
        });
      }
    }

    if (pc && cur.hasConv && c.cpa != null && pc.cpa != null && pc.cpa > 0 && c.conversions >= 3 && pc.conversions >= 3) {
      const rise = (c.cpa - pc.cpa) / pc.cpa * 100;
      if (rise >= 20) {
        add({
          category: 'Increasing CPA', priority: rise >= 35 ? 'High' : 'Moderate',
          title: 'CPA is rising', campaign: c.name,
          explanation: `${c.name} CPA increased by ${rise.toFixed(0)}% (${money(pc.cpa)} → ${money(c.cpa)}) while conversions moved from ${fmtNum(pc.conversions, 0)} to ${fmtNum(c.conversions, 0)}.`,
          action: 'Review keyword CPC, search-term relevance and landing-page conversion performance.',
          evidence: `Prev CPA ${money(pc.cpa)} · Now ${money(c.cpa)} · Conversions ${fmtNum(c.conversions, 0)}`,
        });
      }
    }

    if (pc && pc.cost > 200 && c.cost > 0) {
      const spendChange = (c.cost - pc.cost) / pc.cost * 100;
      const valueChange = pc.hasValue && pc.value > 0 && c.hasValue ? ((c.value - pc.value) / pc.value) * 100 : null;
      if (spendChange >= 35 && (valueChange == null || valueChange < 10) && share >= 0.05) {
        add({
          category: 'Sudden spend increase', priority: spendChange >= 60 ? 'High' : 'Moderate',
          title: 'Spend jumped without matching return', campaign: c.name,
          explanation: `${c.name} spend rose ${spendChange.toFixed(0)}% (${money(pc.cost)} → ${money(c.cost)}), while conversion value changed ${valueChange == null ? 'without usable comparison data' : valueChange.toFixed(0) + '%'}.`,
          action: 'Check whether CPC or traffic volume caused the rise. Cap the campaign budget until efficiency recovers.',
          evidence: `Spend ${money(pc.cost)} → ${money(c.cost)} · Value ${pc.hasValue ? money(pc.value) : 'N/A'} → ${c.hasValue ? money(c.value) : 'N/A'}`,
        });
      }
    }

    if (pc && cur.hasConv && pc.conversions >= 10 && c.conversions != null) {
      const drop = (pc.conversions - c.conversions) / pc.conversions * 100;
      if (drop >= 25 && c.cost >= pc.cost * 0.8) {
        add({
          category: 'Conversion decline', priority: drop >= 45 ? 'High' : 'Moderate',
          title: 'Conversions dropped', campaign: c.name,
          explanation: `${c.name} conversions fell ${drop.toFixed(0)}% (${fmtNum(pc.conversions, 0)} → ${fmtNum(c.conversions, 0)}) while spend stayed close to the previous level.`,
          action: 'Check tracking health first, then landing-page and search-term changes made in this period.',
          evidence: `Prev conversions ${fmtNum(pc.conversions, 0)} · Now ${fmtNum(c.conversions, 0)} · Spend ${money(c.cost)}`,
        });
      }
    }

    if (pc && pc.impressions > 1000 && c.impressions > 0 && pc.ctr > 0) {
      const drop = (pc.ctr - c.ctr) / pc.ctr * 100;
      if (drop >= 25) {
        add({
          category: 'CTR deterioration', priority: 'Moderate',
          title: 'Click-through rate weakened', campaign: c.name,
          explanation: `${c.name} CTR fell from ${fmtPct(pc.ctr)} to ${fmtPct(c.ctr)} (${drop.toFixed(0)}% lower) on ${fmtNum(c.impressions, 0)} impressions.`,
          action: 'Review ad copy, asset performance and keyword-to-ad relevance.',
          evidence: `Prev CTR ${fmtPct(pc.ctr)} · Now ${fmtPct(c.ctr)} · Impressions ${fmtNum(c.impressions, 0)}`,
        });
      }
    }

    if (cur.hasValue && c.roas != null && c.roas >= targets.roas * 1.3 && c.conversions >= 3 && share < 0.2) {
      add({
        category: 'Growth opportunity', priority: 'Moderate',
        title: 'Strong campaign has room to grow', campaign: c.name,
        explanation: `${c.name} returns ${fmtRoas(c.roas)} at ${money(c.cost)} spend (${Math.round(share * 100)}% of total). It is delivering above the ${fmtRoas(targets.roas)} target.`,
        action: 'Test a 10–15% budget increase in steps. Watch CPA as spend grows; returns may not scale linearly.',
        evidence: `Spend ${money(c.cost)} · ROAS ${fmtRoas(c.roas)} · Conversions ${fmtNum(c.conversions, 0)}`,
      });
    }
  }

  if (cur.hasValue && prev.hasValue && prev.roas && cur.roas != null) {
    const d = (cur.roas - prev.roas) / prev.roas * 100;
    if (d <= -12) {
      add({
        category: 'Declining ROAS', priority: 'High', title: 'Account ROAS is falling', campaign: 'All campaigns',
        explanation: `Account ROAS moved from ${fmtRoas(prev.roas)} to ${fmtRoas(cur.roas)} (${d.toFixed(0)}%). Spend changed ${fmtMoney(prev.cost, sym, { compact: true })} → ${fmtMoney(cur.cost, sym, { compact: true })}.`,
        action: 'Start with the campaigns below target. Check whether CPC or conversion rate drove the change.',
        evidence: `Prev value ${money(prev.value)} · Now ${money(cur.value)}`,
      });
    }
  }

  if (quality && (quality.excluded > 0 || quality.score < 85)) {
    add({
      category: 'Data quality', priority: 'Moderate', title: 'Imported data has quality issues', campaign: 'Dataset',
      explanation: `${quality.excluded} row(s) were excluded and data quality scored ${quality.score}/100.${quality.inconsistent ? ` ${quality.inconsistent} row(s) had imported metrics that disagreed with recalculation.` : ''}`,
      action: 'Review the data quality report in Data Sources before acting on small differences.',
      evidence: `Rows imported ${quality.imported} · Excluded ${quality.excluded} · Duplicates ${quality.duplicates}`,
    });
  }

  if (termCandidates.length) {
    const waste = termCandidates.reduce((a, t) => a + t.cost, 0);
    add({
      category: 'Search-term waste', priority: waste >= totalSpend * 0.03 ? 'High' : 'Moderate',
      title: 'Wasteful search terms found', campaign: `${termCandidates.length} search term(s)`,
      explanation: `${termCandidates.length} search terms spent ${money(waste)} without converting or at CPA well above target. Potential saving is about ${money(waste)} in this period if excluded.`,
      action: 'Review the candidates in the Negative Keyword Finder. Approve only terms clearly unrelated to your offer.',
      evidence: `Potential waste ${money(waste)} · Terms ${termCandidates.length}`,
    });
  }

  const rank = { Critical: 0, High: 1, Moderate: 2 };
  return alerts.sort((a, b) => (rank[a.priority] - rank[b.priority]) || 0);
}

/* ---------------- anomalies ---------------- */

export function detectAnomalies(recs, ds) {
  const byCamp = groupBy(recs, (r) => r.campaign);
  const out = [];
  for (const [campaign, rows] of byCamp) {
    if (rows.length < 12) continue;
    const days = dailySeries(rows);
    const checks = [
      { key: 'cost', label: 'spend', minBase: 200, minChange: 0.3 },
      { key: 'ctr', label: 'CTR', minBase: 0.3, minChange: 0.35, pct: true },
      { key: 'conversions', label: 'conversion volume', minBase: 2, minChange: 0.5 },
      { key: 'roas', label: 'ROAS', minBase: 0.4, minChange: 0.35 },
      { key: 'cpc', label: 'CPC', minBase: 1, minChange: 0.3 },
    ];
    for (const chk of checks) {
      for (let i = 7; i < days.length; i++) {
        const win = days.slice(Math.max(0, i - 14), i).map((d) => d[chk.key]).filter(isNum);
        if (win.length < 6) continue;
        const mean = win.reduce((a, b) => a + b, 0) / win.length;
        if (mean < chk.minBase) continue;
        const sd = Math.sqrt(win.reduce((a, b) => a + (b - mean) ** 2, 0) / win.length) || mean * 0.15;
        const val = days[i][chk.key];
        if (!isNum(val)) continue;
        const z = (val - mean) / (sd || 1);
        const change = (val - mean) / mean;
        if (Math.abs(z) >= 2.2 && Math.abs(change) >= chk.minChange) {
          out.push({
            campaign, date: days[i].date, metric: chk.label, value: val, expected: mean, change, z,
            direction: change > 0 ? 'increase' : 'decrease',
          });
        }
      }
    }
  }
  // one anomaly per campaign+metric (strongest)
  const best = new Map();
  for (const a of out) {
    const k = a.campaign + '|' + a.metric;
    if (!best.has(k) || Math.abs(best.get(k).z) < Math.abs(a.z)) best.set(k, a);
  }
  return [...best.values()].sort((a, b) => Math.abs(b.z) - Math.abs(a.z)).slice(0, 8);
}

/* ---------------- ROAS planner ---------------- */

export function roasOpportunities({ ds, cur, campaigns, targets, byDevice, byNetwork, byType, series }) {
  const sym = ds.currency;
  const money = (v) => fmtMoney(v, sym, { compact: true });
  const ops = [];
  const push = (o) => ops.push({ id: 'op-' + Math.random().toString(36).slice(2, 8), ...o });

  // device-level efficiency
  if (byDevice.length > 1 && cur.hasValue) {
    const weak = byDevice.filter((d) => d.roas != null && cur.roas != null && d.roas < cur.roas * 0.85 && d.clicks / Math.max(cur.clicks, 1) >= 0.2)
      .sort((a, b) => (a.roas || 0) - (b.roas || 0))[0];
    const strong = byDevice.filter((d) => d.roas != null && cur.roas != null && d.roas > cur.roas * 1.1).sort((a, b) => (b.roas || 0) - (a.roas || 0))[0];
    if (weak) {
      push({
        title: `Improve ${weak.key} conversion efficiency`,
        finding: `${weak.key} takes ${Math.round((weak.clicks / Math.max(cur.clicks, 1)) * 100)}% of clicks but returns ${fmtRoas(weak.roas)} ROAS, below the account ${fmtRoas(cur.roas)}.`,
        evidence: [`${weak.key}: spend ${money(weak.cost)}, ROAS ${fmtRoas(weak.roas)}, CPA ${weak.cpa != null ? money(weak.cpa) : 'N/A'}`, `Account: ROAS ${fmtRoas(cur.roas)}, CPA ${cur.cpa != null ? money(cur.cpa) : 'N/A'}`],
        impact: `${money(weak.cost)} of spend is producing below-average returns.`,
        recommendation: `Check ${weak.key.toLowerCase()} landing-page speed, checkout steps and traffic quality. Do not cut the device before checking conversion tracking.`,
        priority: 'High', difficulty: 'Medium', confidence: weak.clicks >= 100 ? 'Medium' : 'Low',
        direction: 'Higher conversion rate on this device, with stable spend.',
        horizon: 'Short-term', limitations: 'Device splits can reflect audience intent, not device quality. Test changes before shifting budget.',
      });
    }
    if (strong) {
      push({
        title: `Protect ${strong.key} returns`,
        finding: `${strong.key} delivers ${fmtRoas(strong.roas)} ROAS, above the account average of ${fmtRoas(cur.roas)}.`,
        evidence: [`${strong.key}: spend ${money(strong.cost)}, value ${money(strong.value)}, conversions ${fmtNum(strong.conversions, 0)}`],
        impact: 'This segment carries the strongest return per currency spent.',
        recommendation: `Keep ${strong.key.toLowerCase()} bids and budgets stable. Test a small budget increase and watch CPA.`,
        priority: 'Moderate', difficulty: 'Low', confidence: strong.clicks >= 100 ? 'Medium' : 'Low',
        direction: 'Possible higher conversion value at similar ROAS.',
        horizon: 'Short-term', limitations: 'Estimates assume the current conversion rate continues.',
      });
    }
  }

  // weak spend campaigns
  const weakCamps = campaigns.filter((c) => cur.hasValue && c.roas != null && c.roas < targets.roas * 0.7 && c.cost > cur.cost * 0.05).sort((a, b) => b.cost - a.cost);
  if (weakCamps[0]) {
    const c = weakCamps[0];
    push({
      title: `Investigate ${c.name}`,
      finding: `${c.name} spends ${money(c.cost)} (${Math.round((c.cost / Math.max(cur.cost, 1)) * 100)}% of total) at ${fmtRoas(c.roas)} ROAS. The target is ${fmtRoas(targets.roas)}.`,
      evidence: [`Spend ${money(c.cost)} · value ${money(c.value)} · conversions ${fmtNum(c.conversions, 0)}`, `CPC ${c.cpc != null ? money(c.cpc) : 'N/A'} vs account ${cur.cpc != null ? money(cur.cpc) : 'N/A'}`],
      impact: c.value < c.cost ? `It returned less value than spend (${money(c.value - c.cost)} gap).` : 'A large share of spend is below the efficiency target.',
      recommendation: 'Review keyword targeting, search intent and ad-to-landing-page relevance. Trim the weakest segments before adding budget.',
      priority: 'High', difficulty: 'Medium', confidence: c.conversions >= 10 ? 'Medium' : 'Low',
      direction: 'Lower wasted spend; CPA should fall if the weakest segments are removed.',
      horizon: 'Immediate', limitations: 'Without search-term data, the exact source of waste cannot be confirmed.',
    });
  }

  // high-ROAS campaigns to scale
  const strongCamps = campaigns.filter((c) => cur.hasValue && c.roas != null && c.roas >= targets.roas * 1.2 && c.conversions >= 3).sort((a, b) => (b.roas || 0) - (a.roas || 0));
  if (strongCamps[0]) {
    const c = strongCamps[0];
    push({
      title: `Strengthen ${c.name}`,
      finding: `${c.name} is your strongest campaign on record: ${fmtRoas(c.roas)} ROAS at ${money(c.cost)} spend.`,
      evidence: [`Value ${money(c.value)} · conversions ${fmtNum(c.conversions, 0)} · CPA ${c.cpa != null ? money(c.cpa) : 'N/A'}`],
      impact: 'Incremental budget here has the best chance of paying back.',
      recommendation: 'Test a 10–15% budget increase in one step. Review CPA after a full week before increasing again.',
      priority: 'Moderate', difficulty: 'Low', confidence: 'Medium',
      direction: 'Higher conversion value if efficiency holds.',
      horizon: 'Short-term', limitations: 'Returns usually diminish as budget grows. No guarantee of the same ROAS.',
    });
  }

  // high CPC + weak return
  const highCpc = campaigns.filter((c) => c.cpc != null && cur.cpc != null && c.cpc > cur.cpc * 1.35 && (c.roas == null || c.roas < targets.roas) && c.cost > cur.cost * 0.04).sort((a, b) => b.cost - a.cost)[0];
  if (highCpc) {
    push({
      title: `Reduce cost pressure in ${highCpc.name}`,
      finding: `Average CPC is ${money(highCpc.cpc)}, ${Math.round((highCpc.cpc / cur.cpc - 1) * 100)}% above the account average, while ROAS is ${highCpc.roas != null ? fmtRoas(highCpc.roas) : 'not available'}.`,
      evidence: [`CPC ${money(highCpc.cpc)} vs account ${money(cur.cpc)}`, `Spend ${money(highCpc.cost)} · conversions ${fmtNum(highCpc.conversions, 0)}`],
      impact: 'Each click costs more than average without a proven return.',
      recommendation: 'Review keyword match types, add negative keywords and check ad relevance. Consider a lower bid cap.',
      priority: 'Moderate', difficulty: 'Medium', confidence: 'Medium',
      direction: 'Lower CPC and CPA; conversion volume may fall slightly.',
      horizon: 'Short-term', limitations: 'High CPC may reflect valuable commercial intent. Check conversion quality first.',
    });
  }

  // declining trend
  if (series.length >= 8) {
    const half = Math.floor(series.length / 2);
    const early = series.slice(0, half);
    const late = series.slice(-half);
    const er = totals(early), lr = totals(late);
    const eRoas = derive(er).roas, lRoas = derive(lr).roas;
    if (eRoas && lRoas && lRoas < eRoas * 0.85) {
      push({
        title: 'ROAS is trending down across the period',
        finding: `First half ROAS ${fmtRoas(eRoas)} vs second half ${fmtRoas(lRoas)} (${Math.round((lRoas / eRoas - 1) * 100)}%).`,
        evidence: [`First half spend ${money(er.cost)}, second half ${money(lr.cost)}`],
        impact: 'Efficiency is eroding. If the trend continues, the target will be missed.',
        recommendation: 'Compare the periods by campaign and device. Find where extra spend landed, then set a weekly ROAS check.',
        priority: 'High', difficulty: 'Medium', confidence: 'Medium',
        direction: 'Stabilise ROAS before scaling any campaign.',
        horizon: 'Long-term', limitations: 'Two halves of one period may reflect seasonality, not a lasting trend.',
      });
    }
  }

  // network / type
  const weakNet = byNetwork.filter((n) => cur.hasValue && n.roas != null && n.roas < targets.roas * 0.7 && n.cost > cur.cost * 0.08).sort((a, b) => b.cost - a.cost)[0];
  if (weakNet) {
    push({
      title: `Review ${weakNet.key} placements`,
      finding: `${weakNet.key} spends ${money(weakNet.cost)} with ${fmtRoas(weakNet.roas)} ROAS, below the ${fmtRoas(targets.roas)} target.`,
      evidence: [`Spend ${money(weakNet.cost)} · value ${money(weakNet.value)} · conversions ${fmtNum(weakNet.conversions, 0)}`],
      impact: 'A meaningful share of network spend is below target.',
      recommendation: 'Review placement and audience reports for this network. Exclude low-quality sites and audiences.',
      priority: 'Moderate', difficulty: 'Medium', confidence: 'Medium',
      direction: 'Lower waste on this network; total spend may fall.',
      horizon: 'Long-term', limitations: 'Network-level data cannot show which placements cause the waste.',
    });
  }

  if (!ops.length) {
    push({
      title: 'Maintain the current setup and build evidence',
      finding: 'No material efficiency gap was found in the available data.',
      evidence: [`ROAS ${cur.roas != null ? fmtRoas(cur.roas) : 'N/A'} vs target ${fmtRoas(targets.roas)}`],
      impact: 'The account is meeting its target with the current mix.',
      recommendation: 'Keep budgets stable and review performance weekly. Add search-term data to find waste below campaign level.',
      priority: 'Moderate', difficulty: 'Low', confidence: 'Low',
      direction: 'Stable ROAS.', horizon: 'Long-term', limitations: 'Limited data reduces the confidence of this conclusion.',
    });
  }

  return ops;
}

/* ---------------- budget simulation ---------------- */

export function initBudgets(campaigns, monthly = false) {
  const b = {};
  for (const c of campaigns) b[c.name] = Math.round(c.cost);
  return b;
}

export function objectiveEfficiency(c, objective) {
  if (objective === 'roas') return c.roas ?? 0;
  if (objective === 'value') return c.cost > 0 ? c.value / c.cost : 0;
  if (objective === 'conversions') return c.cost > 0 ? (c.conversions || 0) / c.cost : 0;
  if (objective === 'cpa') return c.cpa && c.cpa > 0 ? 1 / c.cpa : 0;
  return c.roas ?? 0;
}

export function recommendAllocation(campaigns, totalBudget, objective) {
  const cur = campaigns.map((c) => ({ c, base: Math.max(c.cost, 1), eff: Math.max(objectiveEfficiency(c, objective), 0) }));
  const p = objective === 'value' ? 1.15 : objective === 'conversions' ? 1.1 : objective === 'cpa' ? 1.2 : 1.3;
  const weights = cur.map(({ base, eff }) => Math.pow(eff, p) * Math.pow(base, 0.55));
  const sumW = weights.reduce((a, b) => a + b, 0);
  if (!sumW) {
    const eq = totalBudget / Math.max(campaigns.length, 1);
    return Object.fromEntries(campaigns.map((c) => [c.name, eq]));
  }
  const alloc = {};
  cur.forEach(({ c, base }, i) => {
    let v = (weights[i] / sumW) * totalBudget;
    v = clamp(v, base * 0.25, base * 3);
    alloc[c.name] = v;
  });
  // re-balance after clamping
  const sum = Object.values(alloc).reduce((a, b) => a + b, 0);
  if (sum > 0) for (const k of Object.keys(alloc)) alloc[k] = (alloc[k] / sum) * totalBudget;
  return alloc;
}

/** Conversion/value estimate with diminishing returns above the observed spend. */
export function estimateScenario(campaigns, budgets) {
  let cost = 0, conv = 0, value = 0, baseCost = 0, baseConv = 0, baseValue = 0;
  const rows = [];
  for (const c of campaigns) {
    const budget = Math.max(0, budgets[c.name] ?? c.cost);
    const ratio = c.cost > 0 ? budget / c.cost : (budget > 0 ? 1 : 0);
    const scale = Math.pow(clamp(ratio, 0, 3), 0.72);
    const estConv = (c.conversions || 0) * scale;
    const estValue = (c.value || 0) * scale;
    cost += budget; conv += estConv; value += estValue;
    baseCost += c.cost; baseConv += c.conversions || 0; baseValue += c.value || 0;
    rows.push({ campaign: c.name, budget, base: c.cost, conv: estConv, value: estValue, convDelta: estConv - (c.conversions || 0), valueDelta: estValue - (c.value || 0), delta: budget - c.cost });
  }
  return {
    rows,
    spend: cost,
    conversions: conv,
    value,
    roas: cost > 0 ? value / cost : null,
    cpa: conv > 0 ? cost / conv : null,
    deltas: { spend: cost - baseCost, conversions: conv - baseConv, value: value - baseValue },
  };
}

/* ---------------- search-term rules ---------------- */

export function findTermCandidates(terms, opts, campaigns, targets) {
  const minClicks = opts.minClicks ?? 15;
  const minSpend = opts.minSpend ?? 300;
  const sym = opts.currency || 'INR';
  const targetCPA = targets.cpa;
  const out = [];
  for (const t of terms) {
    const clicks = t.clicks || 0;
    const cost = t.cost || 0;
    const conversions = t.conversions == null ? null : t.conversions;
    if (clicks < minClicks && cost < minSpend) continue;
    const cpa = conversions && conversions > 0 ? cost / conversions : null;
    const reasons = [];
    let action = 'Review';
    let severity = 'low';

    if (conversions === 0 && (clicks >= minClicks || cost >= minSpend)) {
      reasons.push(`No conversions on ${clicks} clicks and ${fmtMoney(cost, sym, { compact: true })} spend.`);
      severity = cost >= minSpend * 3 || clicks >= minClicks * 2 ? 'high' : 'medium';
      action = 'Add negative';
    } else if (cpa != null && targetCPA && cpa > targetCPA * 1.75) {
      reasons.push(`CPA ${fmtMoney(cpa, sym, { compact: true })} is ${Math.round((cpa / targetCPA - 1) * 100)}% above the target CPA.`);
      severity = 'medium';
      action = 'Review';
    } else if (t.conversionValue != null && cost > 0 && t.conversionValue / cost < 0.4 && cost >= minSpend) {
      reasons.push(`ROAS ${fmtRoas(t.conversionValue / cost)} is well below the ${fmtRoas(targets.roas)} target.`);
      severity = 'medium';
      action = 'Review';
    } else {
      continue;
    }

    const camp = campaigns.find((c) => c.name === t.campaign);
    if (camp && camp.roas != null && reasons.length === 1 && conversions === 0) {
      reasons.push(`Campaign ROAS is ${fmtRoas(camp.roas)}; a zero-conversion term is above its usual waste level.`);
    }
    reasons.push('A zero-conversion term is not automatically irrelevant. Check the query context before excluding it.');
    out.push({
      ...t, cpa, recommendation: action, reasons,
      confidence: severity === 'high' ? 'High' : severity === 'medium' ? 'Medium' : 'Low',
      matchTypeSuggestion: /^(free|cheap|jobs|salary|download|torrent|crack|hack|coupon)/i.test(t.searchTerm) ? 'Phrase' : 'Exact',
      exposure: cost,
      campaignLabel: t.campaign,
    });
  }
  return out.sort((a, b) => b.cost - a.cost);
}

/* ---------------- AI-style narrative from computed values ---------------- */

export function performanceSummary({ ds, cur, prev, campaigns, targets, top, worst }) {
  const sym = ds.currency;
  const money = (v) => fmtMoney(v, sym, { compact: true });
  const parts = [];
  if (!cur.rows) return { headline: 'No data in this period.', body: [] };

  const spendChange = pctChange(cur.cost, prev.cost);
  const valueChange = pctChange(cur.value, prev.value);
  const convChange = pctChange(cur.conversions, prev.conversions);

  parts.push(`In this period your campaigns spent ${fmtMoney(cur.cost, sym)} and generated ${cur.hasValue ? fmtMoney(cur.value, sym) : 'no conversion-value data'}${cur.hasValue && cur.roas != null ? ` (ROAS ${fmtRoas(cur.roas)})` : ''}${cur.hasConv ? ` from ${fmtNum(cur.conversions, 0)} conversions` : ''}.`);

  if (spendChange != null && valueChange != null) {
    if (spendChange > 3 && valueChange < spendChange - 5) {
      parts.push(`Spend changed ${spendChange.toFixed(1)}% while conversion value changed ${valueChange.toFixed(1)}%. Money is going out faster than it comes back. Review campaigns with rising spend and flat returns.`);
    } else if (valueChange > spendChange + 5) {
      parts.push(`Conversion value grew ${valueChange.toFixed(1)}%, faster than spend (${spendChange.toFixed(1)}%). The current mix is becoming more efficient.`);
    } else {
      parts.push(`Spend and conversion value moved in a similar range (${spendChange.toFixed(1)}% vs ${valueChange.toFixed(1)}%). Efficiency is broadly stable.`);
    }
  } else if (convChange != null) {
    parts.push(`Conversions changed ${convChange.toFixed(1)}% against the previous period.`);
  }

  if (top?.length) {
    const t = top[0];
    parts.push(`${t.campaign} leads on return: ${fmtRoas(t.roas)} ROAS from ${money(t.cost)} spend.`);
  }
  if (worst?.length) {
    const w = worst[0];
    const shareTxt = w.cost / Math.max(cur.cost, 1) >= 0.08 ? ` It takes ${Math.round((w.cost / cur.cost) * 100)}% of total spend.` : '';
    const advice = w.conversions === 0
      ? 'Review tracking and search terms before adding budget.'
      : 'Review its weakest segments before changing bids.';
    parts.push(`The weakest payback is ${w.campaign}${w.roas != null ? ` at ${fmtRoas(w.roas)} ROAS` : w.conversions === 0 ? ' with no recorded conversions' : ''}.${shareTxt} ${advice}`);
  }
  if (targets.cpa && cur.cpa != null) {
    parts.push(`Account CPA is ${fmtMoney(cur.cpa, sym, { compact: true })} against a target of ${fmtMoney(targets.cpa, sym, { compact: true })}. ` + (cur.cpa <= targets.cpa ? 'Cost per conversion is inside the target.' : 'Cost per conversion is above the target; focus on the campaigns that drive it.'));
  }
  if (!cur.hasValue) parts.push('Conversion value is missing from this dataset, so ROAS and value-based rankings are not shown. Add the column and re-upload to enable them.');
  if (!cur.hasConv) parts.push('Conversion counts are missing, so CPA and conversion-rate analysis are unavailable.');
  return { body: parts };
}

function hashKey(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) { h = (h * 31 + s.charCodeAt(i)) | 0; }
  return Math.abs(h).toString(36);
}

export function dataLimitations(ds) {
  const l = [];
  if (!ds.dims.conversionValue) l.push('No conversion value column: ROAS modules are limited.');
  if (!ds.dims.conversions) l.push('No conversions column: CPA and conversion-rate analysis are unavailable.');
  if (!ds.dims.device) l.push('No device column: device analysis is unavailable.');
  if (!ds.dims.network) l.push('No network column: network analysis is unavailable.');
  return l;
}
