# Campus Canteen Pre-Order

A lightweight, zero-cost progressive web app that lets college students pre-order canteen food between lectures and pick it up in a scheduled 10-minute slot.

## Demo

- **Live MVP (after GitHub Pages deployment):** `https://mahi-811.github.io/campus-canteen-preorder/`
- **Interactive Pilot Analytics Dashboard:** `https://mahi-811.github.io/campus-canteen-preorder/dashboard/`
- **Source & Docs:** [docs/SRS.md](docs/SRS.md) · [docs/PRD.md](docs/PRD.md) · [docs/PILOT_REPORT.md](docs/PILOT_REPORT.md)

![Campus Canteen Pilot Analytics Dashboard](images/dashboard_overview.png)

## Problem Statement

During short 10- to 20-minute breaks between lectures, students spend most of their break standing in campus canteen queues, often skipping meals or arriving late to their next class. Lunch windows such as 12:10–12:30 create severe counter congestion and unpredictable rush-hour demand. Without advance visibility into what students want, canteen staff struggle to batch-prepare popular items and frequently run out of stock mid-break. This project tests whether a simple, free-tier pickup-slot workflow can reduce break-time queue waits without requiring new POS hardware or upfront online payments.

## Solution Overview

Campus Canteen Pre-Order is a mobile-first web app designed for sub-60-second ordering from any smartphone browser. Students browse the live menu, add items to a cart, reserve a capacity-capped pickup slot, and pay Cash or UPI at the counter when collecting their order. On the backend, the canteen operator gets a high-contrast, single-tap kitchen board grouped by pickup slot showing exact item prep totals and sold-out switches. Admins can log stopwatch wait times, monitor pilot metrics, and export anonymized CSVs for Python or Power BI analysis.

## Features

**Student**
- Minimal sign-in with name and phone number or college email, plus a self-service `Delete My Data` control
- Live menu with category filters, INR pricing, and real-time `Available` / `Sold Out` status
- Multi-item cart with quantity controls and mobile sticky checkout bar
- Capacity-capped 10-minute pickup slots with remaining seat count and hard limit enforcement
- Order confirmation receipt with unique order ID, items, total, slot, and pickup payment mode
- Live order status tracker (`Placed`, `Preparing`, `Ready`, `Collected`, `Cancelled`)
- Cancellation before slot start, past order history, one-tap reorder, post-pickup 1–5 rating, and pilot feedback survey

**Canteen Operator**
- PIN-gated kitchen board with live orders grouped by pickup slot
- Active item prep totals per slot (for example, `3x Masala Chai`, `2x Veg Maggi`)
- One-tap status updates (`Preparing`, `Ready`, `Collected`, `No-Show`, `Cancel`)
- Instant `Available` / `Sold Out` toggles and UI form to add new menu items
- Live slot capacity adjustment (`-1`, `+1`, `+5`) with zero code changes

**Admin & Analytics**
- Complete order log with timestamps, slot IDs, line items, statuses, and user IDs
- Built-in stopwatch logger for baseline walk-in and pilot pre-order wait-time samples
- One-click anonymized CSV and JSON exports compatible with Python, SQL, Power BI, and Tableau
- Optional Google Sheets / Apps Script Web App sync endpoint and write-failure retry test toggle

## Results (Simulated Two-Week Pilot Benchmark)

> **Transparency note:** The bundled files in `data/` contain an anonymized, deterministically generated (`seed=42`) simulated two-week pilot dataset created to verify the MVP data model, statistical test, dashboard, and reporting workflow. No real student data is committed or misrepresented as live results. Replace `data/*.csv` with anonymized Google Sheets exports and re-run `python analysis/analyze_pilot.py` after a real campus pilot.

| Metric | Target | Simulated Result | Status |
| --- | --- | --- | --- |
| Unique users | 20 or more | 28 | Met |
| Total orders placed | 60 or more | 84 | Met |
| Repeat rate (2+ orders) | 40% or more | 78.6% (22/28) | Met |
| Average wait-time reduction | 30% or more | 61.0% (10.5 to 4.1 min) | Met |
| No-show rate | Below 10% | 9.5% (8/84) | Narrowly met |
| Average satisfaction rating | 4.0 or above | 3.90 / 5.0 (n=39) | Missed (-0.10) |

- **Statistical test:** Welch two-sample t-test comparing `n=36` baseline walk-in stopwatch samples (`mean 10.50 min`, `median 10.80 min`) against `n=36` pre-order pickup samples (`mean 4.10 min`, `median 3.95 min`) gives a mean reduction of `6.40 min` (95% CI: `5.43` to `7.36 min`, `t = 13.19`, `df = 50.5`).
- **Sample limitations:** Small pilot counts indicate directional feasibility rather than campus-wide causal proof.

![Before vs After Wait Time Comparison](images/before_after_wait_time.png)

## Tech Stack and Tools

- **Frontend / PWA:** Vanilla HTML5, CSS3, JavaScript (ES6+), Web App Manifest, Service Worker (offline caching, fast sub-3s load)
- **Zero-Cost Hosting:** GitHub Pages via GitHub Actions (`.github/workflows/pages.yml`)
- **Optional Multi-Device Backend:** Google Sheets + Google Apps Script (`backend/Code.gs`) with `LockService` concurrency protection
- **Analytics & BI:** Python (`pandas`, `numpy`, `matplotlib`), Jupyter Notebook, SQL (`analysis/queries.sql`), standalone SVG dashboard (`dashboard/index.html`), and Power BI / Tableau setup guide (`dashboard/powerbi_setup.md`)

## How It Works

1. **Sign in:** Student enters name and phone/email (or tries the demo student account) with a clear privacy notice.
2. **Browse & build order:** Select available items across Beverages, Snacks, Quick Bites, and Meals.
3. **Choose pickup slot:** Lock an open 10-minute window and select Cash or UPI at pickup.
4. **Track & collect:** Operator batch-prepares from slot item totals, marks the order `Ready`, and hands it over.
5. **Rate & analyze:** Student rates the experience (1–5); admin logs stopwatch samples and exports anonymized CSVs.

![Student Sign-In Screen](images/app_signin_desktop.png)

## Documentation

- [Software Requirements Specification (SRS)](docs/SRS.md)
- [Product Requirements Document (PRD)](docs/PRD.md)
- [Pre-Pilot User Research Summary](docs/USER_RESEARCH.md)
- [Pilot Evaluation Report](docs/PILOT_REPORT.md)
- [Setup & Campus Replication Guide](docs/SETUP_GUIDE.md)
- [Data Dictionary](data/DATA_DICTIONARY.md)
- [Google Sheets Schema](backend/sheet-schema.md)
- [Power BI / Tableau Guide](dashboard/powerbi_setup.md)

## Setup and Replication Guide

### Run locally or deploy via GitHub Pages (zero backend)
1. Clone the repository:
   ```bash
   git clone https://github.com/Mahi-811/campus-canteen-preorder.git
   cd campus-canteen-preorder
   ```
2. Preview locally with any static server:
   ```bash
   python -m http.server 8000
   ```
   Open `http://localhost:8000` for the MVP and `http://localhost:8000/dashboard/` for the analytics dashboard.
3. Push to GitHub `main` and enable **Settings -> Pages -> Source: GitHub Actions**. The workflow deploys both the PWA and dashboard automatically.

### Connect Google Sheets for a live multi-device pilot
1. Follow [`docs/SETUP_GUIDE.md`](docs/SETUP_GUIDE.md) to deploy `backend/Code.gs` as a Google Apps Script Web App.
2. Open **Admin** in the MVP (demo PIN: `2468`), paste your Web App URL, and save.
3. Keep **Operator** (demo PIN: `1234`) open behind the canteen counter during break windows.

### Reproduce the Python analysis and charts
```bash
pip install pandas numpy matplotlib
python analysis/generate_data.py
python analysis/analyze_pilot.py
```

## Learnings and Next Steps

**What worked well**
- Slot-grouped item prep totals simplify rush-hour kitchen coordination better than chronological order feeds.
- Keeping online payment integration out of the MVP removes KYC delays while still supporting UPI at pickup (73.8% of simulated orders).
- Zero-framework static assets load rapidly on mobile connections and stay comfortably inside free-tier limits.

**What did not work as well**
- Satisfaction in the simulated benchmark ended at **3.90 / 5.0**, missing the 4.0 target due to peak-slot crowding, delayed sold-out toggles, and unclear pickup counter signage.
- Zero upfront payment commitment kept the no-show rate at **9.5%**, just under the 10% limit.

**Next steps**
- Add physical signage separating the pre-order pickup counter from walk-in billing.
- Introduce optional pre-paid UPI intent confirmation to reduce no-shows below 5%.
- Send automated pickup-ready alerts (Web Push or WhatsApp) 5 minutes before each slot.
- Expand demand tracking to generate daily prep forecasts per break window.

## Privacy Note

All datasets committed in `data/` are fully anonymized (`U001`–`U028`, masked contacts) with zero real student names, phone numbers, email addresses, or payment credentials. The app collects only minimum pickup identifiers in local browser storage and includes a one-click `Delete My Data` action inside the Student **My Orders** tab.

## Author and Contact

- **Author:** Mahi-811
- **GitHub:** [github.com/Mahi-811](https://github.com/Mahi-811)
- **Email:** zamanmahi87@gmail.com

## License

This project is licensed under the [MIT License](LICENSE).
