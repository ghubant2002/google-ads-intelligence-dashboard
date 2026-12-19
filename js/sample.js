// Synthetic demo dataset + sample search terms. Clearly labelled in the UI as demo data.
import { toCSV, addDays, fmtDate } from './util.js';

function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CAMPAIGNS = [
  { name: 'Search - Brand Terms', type: 'Search', objective: 'Sales', network: 'Google Search', adGroup: 'Brand Core', ctr: 0.092, cpc: 6.2, cvr: 0.0165, aov: 2450, daily: 1400, device: { Mobile: 0.55, Desktop: 0.34, Tablet: 0.11 }, curve: 'steady', status: 'Enabled' },
  { name: 'Shopping - Best Sellers', type: 'Shopping', objective: 'Sales', network: 'Google Shopping', adGroup: 'Bestseller Feed', ctr: 0.034, cpc: 9.4, cvr: 0.0127, aov: 3100, daily: 3600, device: { Mobile: 0.62, Desktop: 0.30, Tablet: 0.08 }, curve: 'steady', status: 'Enabled' },
  { name: 'Search - Everyday Essentials', type: 'Search', objective: 'Sales', network: 'Google Search', adGroup: 'Essentials Broad', ctr: 0.051, cpc: 16.8, cvr: 0.026, aov: 1850, daily: 3100, device: { Mobile: 0.66, Desktop: 0.26, Tablet: 0.08 }, curve: 'cpa_rise', status: 'Enabled' },
  { name: 'Performance Max - Full Catalog', type: 'Performance Max', objective: 'Sales', network: 'Google Display', adGroup: 'All Products', ctr: 0.028, cpc: 11.2, cvr: 0.0121, aov: 2600, daily: 2800, device: { Mobile: 0.58, Desktop: 0.35, Tablet: 0.07 }, curve: 'soft', status: 'Enabled' },
  { name: 'Shopping - New Arrivals', type: 'Shopping', objective: 'Sales', network: 'Google Shopping', adGroup: 'New Drops', ctr: 0.026, cpc: 10.8, cvr: 0.0103, aov: 2200, daily: 1500, device: { Mobile: 0.63, Desktop: 0.30, Tablet: 0.07 }, curve: 'soft', status: 'Enabled' },
  { name: 'Display - Remarketing', type: 'Display', objective: 'Sales', network: 'Google Display', adGroup: 'Cart Abandoners', ctr: 0.019, cpc: 5.6, cvr: 0.0052, aov: 1950, daily: 2200, device: { Mobile: 0.72, Desktop: 0.22, Tablet: 0.06 }, curve: 'declining', status: 'Enabled' },
  { name: 'Search - Discount Codes', type: 'Search', objective: 'Sales', network: 'Google Search', adGroup: 'Coupon Intent', ctr: 0.044, cpc: 21.5, cvr: 0.0195, aov: 1200, daily: 1250, device: { Mobile: 0.74, Desktop: 0.20, Tablet: 0.06 }, curve: 'cpa_rise', status: 'Enabled' },
  { name: 'Display - Prospecting', type: 'Display', objective: 'Awareness', network: 'Google Display', adGroup: 'Interest Audiences', ctr: 0.012, cpc: 3.1, cvr: 0.002, aov: 900, daily: 900, device: { Mobile: 0.70, Desktop: 0.24, Tablet: 0.06 }, curve: 'declining', status: 'Enabled' },
];

// device efficiency multipliers: mobile converts worse, desktop better
const DEVICE_FACTOR = { Mobile: 0.78, Desktop: 1.32, Tablet: 0.9 };
const DEVICE_CPC = { Mobile: 0.9, Desktop: 1.22, Tablet: 0.95 };

function multiplier(curve, dayFrac) {
  // dayFrac: 0 = oldest day, 1 = latest day
  switch (curve) {
    case 'declining': return 1.25 - 0.45 * dayFrac;
    case 'cpa_rise': return 1.0 + 0.12 * dayFrac;
    case 'soft': return 1.06 - 0.14 * dayFrac;
    default: return 1 + (dayFrac - 0.5) * 0.08;
  }
}

export function buildSampleDataset(days = 90, endOffset = 2) {
  const rnd = mulberry32(20261212);
  const end = addDays(new Date().toISOString().slice(0, 10), -endOffset);
  const start = addDays(end, -(days - 1));
  const rows = [];
  const devices = ['Mobile', 'Desktop', 'Tablet'];
  const actions = { Search: 'Purchase', Shopping: 'Purchase', Display: 'Purchase', 'Performance Max': 'Purchase' };

  for (let d = 0; d < days; d++) {
    const date = addDays(start, d);
    const dow = new Date(date + 'T00:00:00Z').getUTCDay();
    const weekend = dow === 0 || dow === 6 ? 0.88 : 1;
    const frac = d / (days - 1);
    for (const c of CAMPAIGNS) {
      const m = multiplier(c.curve, frac);
      for (const device of devices) {
        if (c.curve === 'declining' && device === 'Tablet' && rnd() < 0.45) continue;
        const share = c.device[device];
        const noise = 0.82 + rnd() * 0.38;
        // spend is the driver: daily budget envelope spread across devices
        const spendTarget = c.daily * share * weekend * (c.curve === 'declining' ? 1 + 0.12 * frac : 1);
        const cpc = c.cpc * DEVICE_CPC[device] * m * (0.9 + rnd() * 0.2);
        const clicks = Math.max(0, Math.round((spendTarget / cpc) * noise));
        const ctr = Math.max(0.003, c.ctr * DEVICE_FACTOR[device] * (0.88 + rnd() * 0.24));
        const impressions = Math.round(clicks / ctr);
        const cost = +(clicks * cpc).toFixed(2);
        const cvr = Math.max(0, c.cvr * DEVICE_FACTOR[device] / m * (0.75 + rnd() * 0.5));
        const conversions = Math.round(clicks * cvr);
        const aov = c.aov * (0.85 + rnd() * 0.3);
        const convValue = +(conversions * aov).toFixed(2);
        const convRate = clicks ? (conversions / clicks) * 100 : 0;
        const cpa = conversions ? cost / conversions : 0;
        rows.push({
          date,
          campaign: c.name,
          campaignType: c.type,
          objective: c.objective,
          adGroup: c.adGroup,
          network: c.network,
          device,
          currency: 'INR',
          impressions,
          clicks,
          ctr: +(ctr * 100).toFixed(2),
          cpc: +cpc.toFixed(2),
          cost,
          conversions,
          cvr: +convRate.toFixed(2),
          cpa: conversions ? +cpa.toFixed(2) : 0,
          convValue,
          roas: cost ? +(convValue / cost).toFixed(2) : 0,
          conversionAction: actions[c.type] || 'Purchase',
          status: c.status,
          dataStatus: 'Imported',
        });
      }
    }
  }
  return {
    rows,
    meta: {
      days,
      start, end,
      campaigns: CAMPAIGNS.map((c) => c.name),
      fileName: 'google-ads-demo-90-days.csv',
    },
  };
}

const TERM_SEED = [
  // campaign, ad group, term, clicks, cost, conversions, value, matchType, keyword
  ['Search - Everyday Essentials', 'Essentials Broad', 'daily use essentials online', 96, 1720, 5, 9250, 'Broad', 'daily use essentials'],
  ['Search - Everyday Essentials', 'Essentials Broad', 'essentials combo pack', 74, 1288, 4, 7200, 'Phrase', 'essentials combo'],
  ['Search - Everyday Essentials', 'Essentials Broad', 'free sample essentials', 38, 912, 0, 0, 'Broad', 'essentials'],
  ['Search - Everyday Essentials', 'Essentials Broad', 'cheap alternatives to essentials', 27, 684, 0, 0, 'Broad', 'essentials'],
  ['Search - Everyday Essentials', 'Essentials Broad', 'how to use essentials at home', 21, 322, 0, 0, 'Broad', 'essentials'],
  ['Search - Everyday Essentials', 'Essentials Broad', 'essentials customer care number', 17, 268, 0, 0, 'Broad', 'essentials'],
  ['Search - Everyday Essentials', 'Essentials Broad', 'essentials bulk pack', 41, 790, 3, 5400, 'Phrase', 'essentials pack'],
  ['Search - Everyday Essentials', 'Essentials Broad', 'essentials near me', 22, 355, 2, 3600, 'Phrase', 'essentials'],
  ['Search - Brand Terms', 'Brand Core', 'brand name official', 210, 880, 26, 62400, 'Exact', 'brand name'],
  ['Search - Brand Terms', 'Brand Core', 'brand name store', 128, 640, 17, 39100, 'Phrase', 'brand name'],
  ['Search - Brand Terms', 'Brand Core', 'brand name free products', 9, 62, 0, 0, 'Broad', 'brand name'],
  ['Search - Discount Codes', 'Coupon Intent', 'discount code today', 88, 1890, 2, 2400, 'Broad', 'discount code'],
  ['Search - Discount Codes', 'Coupon Intent', 'free discount codes', 64, 1420, 0, 0, 'Broad', 'discount code'],
  ['Search - Discount Codes', 'Coupon Intent', 'coupon sites list', 47, 1010, 0, 0, 'Broad', 'coupon'],
  ['Search - Discount Codes', 'Coupon Intent', 'promo code generator', 31, 712, 0, 0, 'Broad', 'promo code'],
  ['Search - Discount Codes', 'Coupon Intent', 'discount code for online order', 25, 480, 3, 3300, 'Phrase', 'discount code'],
  ['Shopping - Best Sellers', 'Bestseller Feed', 'bestseller bundle buy', 58, 690, 5, 15200, 'Phrase', 'bestseller'],
  ['Shopping - Best Sellers', 'Bestseller Feed', 'top rated product combo', 44, 512, 3, 9100, 'Phrase', 'top rated'],
  ['Shopping - New Arrivals', 'New Drops', 'new arrival products', 36, 402, 1, 2100, 'Phrase', 'new arrival'],
  ['Shopping - New Arrivals', 'New Drops', 'just launched collection', 19, 240, 0, 0, 'Broad', 'new collection'],
  ['Display - Remarketing', 'Cart Abandoners', 'brand name online', 12, 74, 1, 1850, 'Broad', 'brand name'],
  ['Display - Prospecting', 'Interest Audiences', 'home essentials ideas', 64, 190, 0, 0, 'Broad', 'essentials'],
];

export function buildSampleTerms(dataset) {
  const rows = TERM_SEED.map((t) => ({
    searchTerm: t[2], campaign: t[0], adGroup: t[1], clicks: t[3], cost: t[4],
    conversions: t[5], conversionValue: t[6], matchType: t[7], keyword: t[8],
    impressions: Math.round(t[3] / 0.028), network: 'Google Search',
  }));
  return rows;
}

export function sampleCSV(days = 90, endOffset = 2) {
  const { rows } = buildSampleDataset(days, endOffset);
  const headers = ['Date', 'Campaign', 'Campaign type', 'Campaign objective', 'Ad group', 'Network', 'Device', 'Currency', 'Impressions', 'Clicks', 'CTR (%)', 'Avg. CPC (INR)', 'Cost (INR)', 'Conversions', 'Conversion rate (%)', 'Cost / conversion (INR)', 'Conversion value (INR)', 'ROAS', 'Conversion action', 'Campaign status', 'Data status'];
  const body = rows.map((r) => [r.date, r.campaign, r.campaignType, r.objective, r.adGroup, r.network, r.device, r.currency, r.impressions, r.clicks, r.ctr + '%', r.cpc, r.cost, r.conversions, r.cvr + '%', r.cpa, r.convValue, r.roas, r.conversionAction, r.status, r.dataStatus]);
  return toCSV(headers, body);
}

export function sampleTermsCSV() {
  const headers = ['Search term', 'Campaign', 'Ad group', 'Impressions', 'Clicks', 'Cost', 'Conversions', 'Conversion value', 'Keyword', 'Match type', 'Network', 'Date'];
  const date = addDays(new Date().toISOString().slice(0, 10), -3);
  const rows = TERM_SEED.map((t) => [t[2], t[0], t[1], Math.round(t[3] / 0.028), t[3], t[4], t[5], t[6], t[8], t[7], 'Google Search', date]);
  return toCSV(headers, rows);
}

export function parseSampleCSVText(csvText) {
  return csvText;
}

export { CAMPAIGNS, fmtDate };
