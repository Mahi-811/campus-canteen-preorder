# Product Requirements Document (PRD) — Campus Canteen Pre-Order

## 1. Executive Summary
**Campus Canteen Pre-Order** is a lightweight, zero-cost, mobile-first web app that lets college students order snacks and meals before short lecture breaks and collect them inside a reserved 10-minute pickup window. Instead of replacing campus POS hardware or processing online payments upfront, it tests one hypothesis: **smoothing break-time demand with slot-based pre-orders cuts queue wait time by at least 30% without slowing kitchen operations.**

## 2. Problem & Opportunity
Between lectures, campus breaks last only 10 to 20 minutes. Dozens of students converge on the canteen simultaneously, creating:
- **Student friction:** 8–12 minute queues leave little time to eat and cause late arrivals to the next class.
- **Kitchen unpredictability:** The operator only sees demand once students reach the counter, causing rushed prep and sudden stockouts of items like Masala Chai, Veg Maggi, and Samosa Plates.

## 3. Target Users & Jobs to Be Done
- **Student:** "When I have a 10-minute gap before my next lecture, I want to know my food will be ready during that break so I don't skip meals or arrive late."
- **Canteen Operator:** "When lunch rush hits, I want to see the total quantity of each item grouped by pickup slot so I can batch-prepare food calmly and mark sold-out items once."
- **Admin / Pilot Owner:** "During the two-week pilot, I want reliable logs, stopwatch wait-time samples, and anonymized CSV exports so I can measure whether the system actually works."

## 4. MVP Scope

### In Scope
- Student flow: minimal sign-in, live menu with sold-out badges, multi-item cart, capacity-capped pickup slots, order confirmation ID, live status stepper, cancellation, reorder, post-pickup 1–5 rating, and pilot feedback survey.
- Operator flow: slot-grouped kitchen board, active item prep totals per slot, one-tap status progression, instant menu stock toggle, and live slot capacity controls.
- Admin flow: full order log, built-in baseline/pilot stopwatch logger, CSV/JSON anonymized exports, write-failure retry test toggle, and optional Google Apps Script sync endpoint.

### Out of Scope (Phase 1 MVP)
- Online payment gateway integration (Razorpay/Stripe/UPI deep-link). Payment happens at pickup via Cash or UPI.
- Automated SMS/WhatsApp push notifications.
- Campus ERP/SSO integration or multi-canteen routing.

## 5. Key Risks & Assumptions
- Students have smartphones and intermittent 4G/campus Wi-Fi (addressed with service worker caching and compact static assets).
- Operator literacy is limited (addressed with large buttons, clear status labels, and zero spreadsheets required during rush hour).
- Slot capacity must be honored so pre-orders never overwhelm walk-in capacity.

## 6. Post-MVP Roadmap (If Pilot Succeeds)
1. **Dedicated pickup signage & QR posters** at the canteen counter to cut handover confusion.
2. **Pre-paid UPI payment verification** to lower the no-show rate below 5%.
3. **Lightweight WhatsApp/Web Push alerts** when order status changes to `Ready`.
4. **Demand forecasting** from historical slot-level order data to reduce mid-break stockouts.

## 7. Timeline (4–5 Weeks)
- **Week 1:** Student interviews/survey, operator consent, baseline stopwatch sampling (30+ samples), PRD sign-off.
- **Week 2:** Build/configure MVP, load menu & slot capacities, dry-run test.
- **Weeks 3–4:** Live 2-week pilot with daily monitoring, wait-time logging, and quick UX fixes.
- **Week 4–5:** Export anonymized data, run Python/SQL/Power BI analysis, publish honest pilot report and repository.
