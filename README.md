# FileSure — Company Story

**FileSure — Company Story** is a client-side, static web dashboard that transforms a company's JSON filing records into a structured financial narrative, interactive charts, data-quality checks, and shareable reports.

No backend, build step, or API key is required. You only need a single JSON file containing a `filings` array — everything is parsed, normalized, analyzed, and optionally stored locally inside your browser.

---

## Key Features

### Data Ingestion, Validation & Normalization
- **Client-side JSON upload** with structural validation (maximum **5 MB** file size and **10,000** records; each entry must be a JSON object).
- **Flexible date & year parsing**: accepts `YYYY-MM-DD`, `YYYY/MM/DD` (with optional ISO timestamp), and `DD-MM-YYYY` / `DD/MM/YYYY` dates with strict UTC calendar checks; normalizes financial years such as `FY 2024-25`, `2024/25`, or `2024-2025` (1900–2100).
- **Form alias normalization**: maps common filing names (`AOC-4`, `Annual Accounts`, `Financial Statements` → `Accounts`; `MGT-7`, `Annual Returns` → `Annual return`).
- **Robust numeric & unit normalization**: parses strings with currency symbols (`₹`, `Rs.`, `INR`), commas (Indian or international grouping), Unicode minus signs, and accounting parentheses `(value)`. Supports `rupee`/`rupees`/`INR`/`Rs`/`₹`, `thousand`, `lakh`/`lac`, `million`, `crore`/`cr`, and `billion` units.
- **Indian financial formatting**: internally normalizes values to INR lakhs for comparison while displaying amounts in Indian units (`thousand`, `lakh`, `crore`) with Indian digit grouping (`en-IN`). Original source values and units are always preserved.
- **Exact duplicate removal**: detects duplicate records even when units or date formats differ, excluding them from counts and history lists without hiding the fact that they were removed.

### Interactive Dashboard Sections
1. **At a Glance** — Headline latest reported/comparable revenue (with percentage change against the baseline year), profit (with net margin), count of revenue years on file, and number of items to review.
2. **Performance by Year** — Responsive interactive SVG chart supporting **Both**, **Revenue**, **Profit**, and **Margin %** views with hover/tap/keyboard tooltips, YoY comparison, and blank gaps for missing financial years.
3. **Key Chapters (Company Story)** — Up to six chronologically ordered milestone cards (early years, profitability, loss-making pressure, revised accounts, earlier peak scale, and latest position).
4. **Filing History** — Reverse-chronological, searchable table of unique filing records with type filters (`Incorporation`, `Accounts`, `Annual returns`, `Director changes`, `Loans`, `Share allotments`) and revision notes.
5. **Data Quality & Notes** — Numbered observations tagged `HANDLED`, `GAP`, or `REVIEW`, accompanied by an explicit methodology note.
6. **Financial Health** — Headline revenue, profit, and net profit margin, plus conditional **Total Assets** and **Total Liabilities** cards when those fields exist in the uploaded JSON.
7. **Business Interpretation** — Rule-based summary covering latest performance, revenue change, loss years, missing-year gaps, multiple/revised filings, and open quality flags.
8. **Processing Transparency** — Counts for raw records, unique records (and duplicates excluded), accounts years, comparable accounts, unit issues, and total observations.
9. **Source Traceability** — Financial-year selector showing the exact source filing reference, date, original figures/unit, normalized values used in calculations, and revision note.
10. **Year Comparison** — Side-by-side comparison of any two financial years with revenue and profit change (including sign flips such as `Loss → Profit` / `Profit → Loss`, narrowing/widening losses, and zero-baseline handling).
11. **Export Company Report**:
    - **Download PDF report** (`filesure-<company>-report.pdf`): multi-page A4 report built client-side with jsPDF containing cover KPIs, business story, embedded bar chart, performance table, data-quality observations, and full filing history (with repeating table headers and canvas fallback rendering for non-Latin scripts).
    - **Share PDF**: uses the Web Share API when supported by the browser, falling back to downloading the file otherwise.
    - **Download analysis JSON** (`filesure-company-analysis.json`): exports normalized yearly summaries, missing years, duplicate counts, anomalies, timestamp, and the original uploaded data.

### Local Workspace History (IndexedDB)
- Automatically saves uploaded dashboards (using the `filesure-workspaces` IndexedDB database) and provides a **Save current dashboard** button for manual snapshots.
- Deduplicates identical snapshots, and lets you reopen or delete saved company dashboards within the same browser profile and device.

### UI, Accessibility & Printing
- Responsive light-mode layout using a `#A860B9` violet accent on white and pale violet surfaces across desktop, tablet, and mobile viewports.
- Includes semantic landmarks, keyboard-accessible controls and chart focus targets, visible focus outlines, live-region status toasts, `prefers-reduced-motion` support, and a print-ready `@media print` stylesheet.

---

## Data-Quality & Anomaly Checks

The dashboard automatically checks supplied filings for:
- Exact duplicate records (removed and reported as `HANDLED`)
- Revised, amended, or restated accounts (detected via the `note` field; negated phrases like `"not revised"` are ignored)
- Conflicting accounts filings for the same year with none marked revised
- Duplicate filing reference IDs (`id`) attached to differing content
- Missing financial years between the earliest and latest accounts on record (shown as `GAP`, never imputed as zero)
- Loan repayment dated earlier than loan registration for the same lender and amount
- Invalid/unreadable financial years or missing/invalid filing dates
- Missing, unreadable, or unrecognized-unit financial figures in accounts filings
- Unrecognized filing forms carrying `revenue` or `profit` fields
- Negative revenue or profit exceeding revenue
- Sharp revenue drops (>75% decline) and spikes (>10× increase); flagged drop years are skipped as the baseline when computing the subsequent year's comparison

---

## Running Locally

No installation or build step is needed:

1. Open [index.html](index.html) directly in a modern browser, **or** serve the directory with any local static server (for example: `python -m http.server 8000`).
2. Click **Upload JSON file** and select a valid JSON dataset.

---

## Input JSON Schema

The uploaded file must be a JSON object containing a `filings` array. The optional top-level `company` field sets the displayed company name (defaults to `"Unnamed company"`).

### Example

```json
{
  "company": "Example Private Limited",
  "filings": [
    {
      "id": "F001",
      "form": "Incorporation",
      "filed": "2022-04-15",
      "capital_inr": 1000000,
      "directors": ["Asha Verma", "Rohan Mehta"]
    },
    {
      "id": "F002",
      "form": "Accounts",
      "filed": "2024-10-28",
      "financial_year": "2023-24",
      "unit": "rupees",
      "revenue": 62000000,
      "profit": 4100000,
      "total_assets": 38000000,
      "total_liabilities": 19500000
    },
    {
      "id": "F003",
      "form": "Accounts",
      "filed": "2025-10-30",
      "financial_year": "2024-25",
      "unit": "lakhs",
      "revenue": 840,
      "profit": 72,
      "note": "Revised filing"
    }
  ]
}
```

### Supported Fields

| Scope | Fields |
| :--- | :--- |
| **Root** | `company` (string, optional), `filings` (array of objects, required, max 10,000) |
| **Common filing fields** | `id`, `form`, `filed`, `financial_year`, `note` |
| **`Accounts`** | `unit`, `revenue`, `profit`, optional `total_assets`, optional `total_liabilities` |
| **`Incorporation`** | `capital_inr`, `directors` (array or string) |
| **`Annual return`** | `shareholders` |
| **`Share allotment`** | `shares`, `raised_inr` |
| **`Loan registered` / `Loan repaid`** | `lender`, `amount_inr` |
| **`Director joined` / `Director left`** | `name` |

Fields missing from the JSON are displayed as unavailable rather than fabricated or treated as zero.

---

## Project Structure

| File | Purpose |
| :--- | :--- |
| [index.html](index.html) | Page layout, section markup, Google Fonts and jsPDF CDN imports, and script references |
| [styles.css](styles.css) | Light-mode `#A860B9` theme, responsive grids, chart styles, reduced-motion and print rules |
| [app.js](app.js) | Validation, date/unit/form normalization, deduplication, anomaly detection, KPIs, SVG chart, story cards, filing table, and quality view |
| [enhancements.js](enhancements.js) | Financial health cards, rule-based narrative, processing metrics, source traceability, year comparison, PDF generation/sharing, and JSON export |
| [history.js](history.js) | IndexedDB persistence (`filesure-workspaces` / `dashboards`) for saving, reopening, and deleting dashboards |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Step-by-step static hosting guide for GitHub Pages, Netlify, and Cloudflare Pages |

---

## External Dependencies & Browser Requirements

- **jsPDF 2.5.2** (loaded via `cdnjs.cloudflare.com`): required only for generating/sharing PDF reports; an internet connection is needed for the library to load.
- **Google Fonts** (`DM Sans`, `Manrope`): optional typography; falls back to system sans-serif offline.
- **Modern browser** supporting ES2020+, SVG, IndexedDB (for local dashboard history), and optionally the Web Share API (for native PDF sharing).

---

## Limitations & Disclaimers

- **Supplied data only**: This is a client-side analytical tool. It does not connect to live MCA systems or independently verify uploaded documents.
- **Conditional balance-sheet metrics**: Beyond revenue, profit, and net margin, the Financial Health section only renders `total_assets` and `total_liabilities` when present in the JSON. Other metrics such as debt or equity ratios are not calculated.
- **Interpretive guidance, not advice**: The business narrative is rule-based and derived solely from supplied figures — it is not an audit, credit opinion, or legal verification.
- **Anomalies are review signals**: Flagged observations prompt manual source verification and are not findings of fraud or proof of filing error.
- **Local browser storage only**: IndexedDB history stays on the same browser profile and device, is not cloud-synced, and is cleared if browser site data is removed. It should not be treated as a centralized or secure system of record.

---

## Deployment

See [DEPLOYMENT.md](DEPLOYMENT.md) for instructions on deploying this folder as a static site via GitHub Pages, Netlify, or Cloudflare Pages (keep `index.html` at the site root; no build command or environment variables are needed).

> **Privacy note:** Uploaded JSON files are processed in the user's browser. Avoid uploading confidential company data to a public demo deployment unless authorized to do so.
