# Google Ads Intelligence

Google Ads Intelligence is a dependency-free browser dashboard that turns Google Ads CSV exports into a prioritized campaign analysis. It calculates account health, identifies inefficient spend, compares reporting periods, estimates budget scenarios, and highlights search terms that may need review.

The app runs entirely in the browser. CSV files are parsed locally and are not uploaded to a server.

## Features

- **Campaign overview** - Spend, conversion value, conversions, ROAS, CPC, and conversion rate with period-over-period comparisons.
- **Campaign health score** - A weighted 100-point score based on ROAS, CPA, CTR, budget efficiency, and data quality.
- **Campaign performance** - Sortable rankings, campaign-level reasons, and recommendations for strong and weak performers.
- **Spend analysis** - Spend breakdowns by campaign, device, network, campaign type, and ad network.
- **Trend comparison** - Daily performance charts and anomaly detection against a previous period.
- **Action alerts** - Prioritized alerts for weak ROAS, zero-conversion campaigns, rising CPA, spend spikes, and declining conversions or CTR.
- **Budget simulator** - Compare current allocation, rule-based recommendations, and custom budgets.
- **Negative keyword finder** - Import a Search Terms report and review candidate queries for possible negatives.
- **ROAS planner** - Calculate the spend and budget changes needed to close the gap to a target ROAS.
- **Flexible CSV import** - Automatic column matching with a manual mapping step for renamed or localized exports.
- **Dark and light themes** - Responsive interface with desktop and mobile layouts.
- **Exports** - Download reports, campaign data, budget scenarios, negative keyword lists, and ROAS plans.

The dashboard starts with a clearly labelled synthetic sample dataset, so it can be explored without an account export.

## Getting started

No install or build step is required. Because the app uses JavaScript modules, serve it over local HTTP rather than opening `index.html` directly.

### Windows PowerShell

From the project directory:

```powershell
python -m http.server 8000
```

Open:

```text
http://localhost:8000
```

If Python is unavailable, VS Code's Live Server extension or another static file server can be used instead.

## Importing Google Ads data

1. Open the app and select **Import CSV**.
2. Choose a Google Ads campaign-performance export.
3. Confirm or adjust the detected column mapping.
4. Review the import summary and data-quality issues.
5. Select the reporting period or define a custom range.

The app recalculates CTR, CPC, conversion rate, CPA, and ROAS from the imported rows instead of trusting derived columns in the export.

### Required campaign columns

| Field | Accepted examples |
| --- | --- |
| Date | `Date`, `Day`, `Reporting date` |
| Campaign | `Campaign`, `Campaign name` |
| Impressions | `Impressions`, `Impr.` |
| Clicks | `Clicks` |
| Cost / spend | `Cost`, `Spend`, `Amount spent` |
| Currency | `Currency`, `Currency code` |

### Optional campaign columns

| Field | Used for |
| --- | --- |
| Conversions | Conversion volume, CVR, CPA, and conversion alerts |
| Conversion value | ROAS, value analysis, rankings, and budget estimates |
| Campaign type | Campaign-type and channel breakdowns |
| Campaign objective | Objective context |
| Ad group | Group-level context and duplicate detection |
| Network | Network performance analysis |
| Device | Device performance analysis |
| Campaign status | Campaign status context |
| Conversion action | Conversion-action context |

If a currency column is missing, the app uses INR and flags this assumption. If conversions or conversion value is missing, the affected modules show unavailable or limited results rather than fabricated metrics.

### Search Terms report

For the **Negative Keywords** module, upload a Search Terms export through the module's upload control.

The search-term report requires a `Search Term` column. Optional columns include campaign, ad group, impressions, clicks, cost, conversions, conversion value, keyword, match type, network, and date.

The module suggests candidates only after applying configurable minimum-click and minimum-spend thresholds. Suggestions are review aids, not automatic changes to an account.

## Data handling and privacy

- CSV parsing happens locally in the browser.
- Campaign datasets and search-term rows are held only in current page memory.
- Theme, targets, and alert/keyword status are saved with `localStorage`.
- Imported datasets are not persisted after the page is closed or refreshed.
- The app makes no Google Ads API calls and requires no OAuth, API key, or backend.
- Google Fonts is loaded from `fonts.googleapis.com`; no account or CSV data is sent to the font provider.

Use **Settings** to reset locally stored preferences and clear current workspace state.

## Project structure

```text
index.html          Application shell, navigation, and imports
assets/
  styles.css        Dark-first responsive UI and themes
js/
  app.js            State, routing, views, interactions, and exports
  data.js           CSV parsing, mapping, validation, and normalization
  analytics.js      Metrics, health score, alerts, and scenario calculations
  charts.js         Dependency-free SVG chart components
  parse.js          Numeric and date parsing
  sample.js         Synthetic demo campaign and search-term data
  util.js           Formatting, CSV export, and shared helpers
```

## How analysis works

The app uses measured values and deterministic rules:

- Health score coverage changes according to the metrics available in the import.
- Campaign and period comparisons are calculated from normalized date ranges.
- Budget simulations apply diminishing-return scaling to observed campaign metrics.
- Search-term candidates require thresholds and are ranked from available spend and conversion evidence.
- Missing data is explicitly reported and limits the affected calculations.

All recommendations should be validated against your account, conversion tracking, attribution model, and business goals. The tool is intended for decision support, not automated bidding or account changes.

## Browser support

Use a current desktop or mobile browser with support for:

- JavaScript modules
- `Intl.NumberFormat`
- `localStorage`
- SVG
- CSS color-mix and modern flex/grid layout
