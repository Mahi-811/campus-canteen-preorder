# Setup & Campus Replication Guide

Any student group or campus canteen can replicate this system for free using GitHub Pages (and optionally Google Sheets for multi-device synchronization).

## Option A: Instant Zero-Backend Demo (GitHub Pages)

1. Fork or clone this repository.
2. Push to GitHub on branch `main`.
3. Go to **Settings -> Pages** and choose **GitHub Actions** as the source.
4. The included `.github/workflows/pages.yml` automatically deploys:
   - Live MVP PWA: `https://<username>.github.io/campus-canteen-preorder/`
   - Pilot Analytics Dashboard: `https://<username>.github.io/campus-canteen-preorder/dashboard/`

Data persists in the user's browser (`localStorage`), which works well for usability testing, stakeholder demos, and portfolio reviews.

## Option B: Live Multi-Device Pilot (Google Sheets + Apps Script)

1. Create a new Google Sheet and add the tabs documented in [`backend/sheet-schema.md`](../backend/sheet-schema.md).
2. Open **Extensions -> Apps Script**, replace the default code with [`backend/Code.gs`](../backend/Code.gs), and save.
3. Click **Deploy -> New deployment -> Web app**:
   - **Execute as:** Me
   - **Who has access:** Anyone
4. Copy the generated Web App URL (`https://script.google.com/macros/s/.../exec`).
5. Open the live MVP, click **Admin** (demo PIN: `2468`), paste the URL into **Google Sheets Web App URL**, and click **Save Endpoint**.
6. Share the student link in pilot class groups and keep **Operator** (demo PIN: `1234`) open on a cheap phone or tablet behind the counter.

> **Security tip:** For a live campus rollout, change the default PINs and avoid publishing raw Google Sheet URLs or un-anonymized `Users` tab exports.

## Running the Reproducible Python Analysis

```bash
pip install pandas numpy matplotlib
python analysis/generate_data.py   # optional: regenerates simulated dataset (seed=42)
python analysis/analyze_pilot.py   # computes KPIs, Welch t-test, charts & dashboard/metrics.json
```

To analyze real pilot data:
1. Export your Google Sheet tabs into `data/` using the exact filenames in [`data/DATA_DICTIONARY.md`](../data/DATA_DICTIONARY.md).
2. Remove real names, emails, and phone numbers from `users.csv`.
3. Re-run `python analysis/analyze_pilot.py` and refresh `dashboard/index.html`.
