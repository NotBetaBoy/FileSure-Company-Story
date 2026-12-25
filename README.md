# FileSure — Company Story

A responsive, light-mode company filing dashboard. The only required user input is one JSON file containing a `filings` array.

## Features
- JSON upload, parsing and structural validation (maximum 5 MB upload / 10,000 records).
- Duplicate detection, revised-filing visibility, missing-year gaps and data-quality observations.
- Financial normalization for rupees, lakhs and crores while preserving the original JSON values.
- Indian financial display units: rupees, thousands, lakhs and crores with Indian digit grouping.
- Revenue and profit trend chart, year-by-year company story and searchable filing history.
- Financial health indicators when source fields exist.
- Business narrative generated from available financial records.
- Processing summary and source traceability for the selected financial year.
- Financial-year comparison, downloadable PDF report with chart and filing amounts with a share action (when supported by the browser), and processed-analysis JSON export.
- Local dashboard history using IndexedDB: save, reopen and delete previously processed company dashboards in the same browser profile.
- Light-mode visual theme using #A860B9 with white and pale violet surfaces.
- Responsive desktop, tablet and mobile layout.

## Run locally
Open `index.html` in a modern browser, or serve the folder with a local static server. Upload a JSON file with this basic shape:

```json
{
  "company": "Example Private Limited",
  "filings": [
    {
      "id": "F001",
      "form": "Accounts",
      "filed": "2025-10-30",
      "financial_year": "2024-25",
      "unit": "rupees",
      "revenue": 84000000,
      "profit": 7200000
    }
  ]
}
```

The application recognizes the existing sample schema (`company` plus `filings`). It does not require a second data file or a backend. Fields absent from the JSON are shown as unavailable rather than fabricated.

## Important limitations
- The dashboard can only calculate indicators supported by fields in the uploaded JSON. Assets, liabilities, debt and equity metrics are conditional on those fields being present.
- PDF creation uses jsPDF loaded from a CDN. An internet connection is required to load the PDF library. The Share PDF button uses the browser Web Share API where supported; otherwise it downloads the PDF for manual attachment.
- The business narrative is rule-based and derived from calculated figures, not an independent audit or legal opinion.
- Filing anomalies are review signals, not findings of fraud or proof that a filing is incorrect.
- This is a client-side prototype. It does not connect to MCA live systems or independently verify source documents.
- IndexedDB history is local to the browser profile and device. It is not cloud-synced and can be lost if browser site data is cleared. For shared multi-device accounts, a hosted backend and authenticated database are required. Do not treat browser storage as a secure central records system.

## Deployment
Deploy this folder as a static site using GitHub Pages, Netlify or Cloudflare Pages. No server-side environment variables are required.
