# Pilot Evaluation Report — Campus Canteen Pre-Order

> **Transparency Notice:** All numbers in this report are computed reproducibly by `python analysis/analyze_pilot.py` from the **anonymized, simulated 2-week pilot dataset (`seed=42`)** stored in `data/`. This validates the full measurement, statistical testing, and reporting workflow without publishing fabricated real-world claims or personal student data. To evaluate a real campus pilot, swap in anonymized Google Sheets CSV exports and re-run the script.

## 1. Executive Summary

| Success Metric (SRS B5) | Target | Simulated Result | Status |
| --- | --- | --- | --- |
| Adoption (unique users) | 20 or more | **28** | Met |
| Total orders placed | 60 or more | **84** | Met |
| Repeat user rate (2+ orders) | 40% or more | **78.6%** (22/28) | Met |
| Avg queue wait reduction | 30% or more | **-61.0%** (10.5 → 4.1 min) | Met |
| No-show rate | Below 10% | **9.5%** (8/84) | Narrowly met |
| Average satisfaction rating | 4.0 or above | **3.90 / 5.0** (n=39) | **Missed (-0.10)** |

## 2. Wait-Time Methodology & Statistical Result

- **Baseline phase:** 36 manual stopwatch samples timing walk-in students from joining the canteen queue to receiving food.
  - Mean: **10.50 min** | Median: **10.80 min**
- **Pilot pre-order phase:** 36 manual stopwatch samples timing pre-order students from arriving at the pickup counter during their slot to receiving food.
  - Mean: **4.10 min** | Median: **3.95 min**
- **Welch two-sample t-test:** Mean reduction = **6.40 min** (95% CI: **5.43 to 7.36 min**), `t = 13.19`, `df = 50.5`.

![Before vs After Wait Time](../images/before_after_wait_time.png)

*Note on slot-level waits:* The largest absolute improvement occurs in the busiest lunch slot (`12:10`), dropping from **12.08 min** to **4.06 min**. Afternoon break (`15:20`) drops from **5.20 min** to **1.90 min**.

## 3. Order Volume, Slot Demand & Menu Mix

- **Daily volume:** Ramped from **5 orders/day** on Day 1 to a peak of **11 orders/day** on Day 7 across 10 working days (`2026-11-02` to `2026-11-13`).
- **Collected orders:** 68 of 84 (81.0%), generating **₹6,095** in collected order value (**₹87.9** average order value).
- **Cancelled:** 8 orders (9.5%). **No-Show:** 8 orders (9.5%).
- **Payment mode at pickup:** **73.8% UPI** / **26.2% Cash**.
- **Peak slot:** `12:10` (`S03`) logged **22 orders** over 10 days (2.2 orders/day average against a daily cap of 15).
- **Top items:** Masala Chai (24), Veg Maggi (24), Veg Puff (21), Rajma Chawal Bowl (17), and Masala Dosa (17).

![Daily Orders Trend](../images/daily_orders_trend.png)

![Orders by Pickup Slot](../images/orders_by_slot.png)

## 4. Satisfaction Feedback & Honest Shortcomings

Average satisfaction across 39 post-pickup responses was **3.90 / 5.0** — narrowly missing the 4.0 target by **0.10 points**:

- Rating breakdown: **5★:** 10 | **4★:** 19 | **3★:** 7 | **2★:** 2 | **1★:** 1
- **Key friction themes from 1–3★ comments:**
  1. Late lunch handover delays during the `12:10` rush when pre-order and walk-in queues overlapped.
  2. Sold-out items not cleared fast enough during peak transition windows.
  3. Unclear signage separating the pre-order pickup counter from the main billing line.
  4. No-show rate sat at **9.5%** — uncomfortably close to the 10% ceiling, likely driven by zero upfront commitment (pay-at-pickup only).

![Ratings Breakdown and Top Items](../images/ratings_breakdown.png)

## 5. Limitations
- **Simulated data:** Current numbers validate the repository's evaluation workflow; real-world adoption, no-show rates, and operator compliance will vary.
- **Small sample assumptions:** 36 stopwatch samples per phase and 28 users are sufficient for a directional pilot, not campus-wide causal claims.
- **Hawthorne effect:** During a real live pilot, staff and students may behave differently when stopwatch timing is visible.

## 6. Recommended Next Steps
1. **Add clear physical pickup counter signage** before scaling beyond one break window.
2. **Enforce a strict 15-second operator habit** for marking sold-out items before each break rush.
3. **Test optional pre-paid UPI intent links** (without storing payment credentials) to reduce the no-show rate below 5%.
4. **Automate slot reminders** 5 minutes before pickup to boost on-time collections.
