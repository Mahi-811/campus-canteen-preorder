# Software Requirements Specification (SRS) — Campus Canteen Pre-Order

## B1. Introduction

### B1.1 Purpose
This document specifies the requirements for a lightweight pre-ordering system that lets students order food from a campus canteen ahead of time and collect it at a chosen slot, reducing queue time between lectures.

### B1.2 Problem Statement
During short breaks between lectures, students spend a large share of their time standing in canteen queues, often missing food or class time. The canteen also faces rush-hour congestion and unpredictable demand.

### B1.3 Scope
The MVP covers menu display, order placement, pickup slot selection, order status, and basic reporting for the canteen operator. It is piloted with one canteen or a small group for two weeks. Online payment integration is out of scope for the MVP; payment happens at pickup (cash or UPI).

### B1.4 Definitions
- **MVP:** minimum viable product, the smallest version that tests the core idea.
- **Pickup slot:** a fixed time window (for example 12:10 to 12:20) in which an order is collected.
- **No-show:** an order not collected during its slot.

### B1.5 Intended Audience
The project author, the canteen operator, pilot users (students), and portfolio reviewers.

## B2. Overall Description

### B2.1 Product Perspective
A zero-cost, mobile-first progressive web app (PWA) hosted on GitHub Pages with optional Google Sheets / Apps Script backend synchronization. It operates independently of any existing university system.

### B2.2 User Classes

| User | Description | Key Needs |
| --- | --- | --- |
| Student | Orders food between classes | Fast ordering, known pickup time, simple interface |
| Canteen operator | Prepares and hands over orders | Clear order list by slot, ability to mark items unavailable |
| Project owner (admin) | Monitors the pilot | Metrics and feedback data |

### B2.3 Operating Environment
Mobile-first web app / PWA accessible from any Android or iOS browser. Local browser storage enables instant offline-capable demoing; Google Sheets provides multi-device pilot storage via `backend/Code.gs`.

### B2.4 Constraints
- Zero budget; free tiers only.
- Canteen operator must agree to the pilot before launch.
- Simple operator interface suited to limited technical literacy.
- Pilot duration: two weeks. Total project time: three to four weeks.

## B3. Functional Requirements & Implementation Mapping

| ID | Requirement | Priority | Status in MVP |
| --- | --- | --- | --- |
| FR-B1 | Sign in with name and phone number or college email | High | Implemented (`js/student.js`) |
| FR-B2 | Display current menu with item name, price, and availability | High | Implemented (`js/student.js`) |
| FR-B3 | Add multiple items with quantities to an order | High | Implemented (`js/student.js`) |
| FR-B4 | Choose a pickup slot from available slots | High | Implemented (`js/student.js`) |
| FR-B5 | Limit orders per slot to a configurable capacity | High | Implemented (`js/store.js`) |
| FR-B6 | Show order confirmation with ID, items, total, and slot | High | Implemented (`js/student.js`) |
| FR-B7 | Show order status (Placed, Preparing, Ready, Collected, Cancelled) | Medium | Implemented (`js/student.js`) |
| FR-B8 | Allow cancellation up to a set time before the slot | Medium | Implemented (`js/student.js`) |
| FR-B9 | Show a student's past orders | Low | Implemented (`js/student.js`) |
| FR-B10 | Collect 1 to 5 rating and optional comment after collection | Medium | Implemented (`js/student.js`) |
| FR-B11 | Live list of orders grouped by pickup slot | High | Implemented (`js/operator.js`) |
| FR-B12 | Operator updates an order's status | High | Implemented (`js/operator.js`) |
| FR-B13 | Operator marks menu items available or sold out | High | Implemented (`js/operator.js`) |
| FR-B14 | Operator sets slot capacity | Medium | Implemented (`js/operator.js`) |
| FR-B15 | Show total quantity of each item needed per slot | Medium | Implemented (`js/operator.js`) |
| FR-B16 | Log every order with timestamp, slot, items, status, and user ID | High | Implemented (`js/admin.js`) |
| FR-B17 | Record baseline average queue wait time (>= 30 samples) | High | Implemented (`js/admin.js` + `data/wait_times.csv`) |
| FR-B18 | Record pre-order pickup wait time during pilot (>= 30 samples) | High | Implemented (`js/admin.js` + `data/wait_times.csv`) |
| FR-B19 | Export data for analysis in Python or Power BI | Medium | Implemented (`js/store.js` CSV/JSON export) |
| FR-B20 | Support feedback form for pilot users | Medium | Implemented (`js/student.js`) |

## B4. Non-Functional Requirements

- **NFR-B1 Usability:** Minimal-tap mobile flow designed for first-time checkout in under 60 seconds.
- **NFR-B2 Performance:** Zero heavy frameworks; static assets cached via service worker for sub-3s loads on mobile connections.
- **NFR-B3 Availability:** Hosted statically on GitHub Pages with local fallback and optional Google Sheets backend.
- **NFR-B4 Reliability:** In-memory rollback on failed persistence, clear error banner, retry button, and test toggle in Admin view.
- **NFR-B5 Privacy:** Minimal data (name and phone/email), no published personal data, anonymized CSV export, and self-service `Delete My Data` action.
- **NFR-B6 Security:** Role PIN gate for Operator and Admin views; no payment card or UPI credential storage.
- **NFR-B7 Compatibility:** Responsive layout verified for desktop and mobile viewports (Android/iOS browsers).
- **NFR-B8 Maintainability:** Menu items, availability, slot capacities, and backend URL editable from the UI without code edits.

## B5. Success Metrics

| Metric | Definition | Pilot Target |
| --- | --- | --- |
| Adoption | Unique users who placed at least one order | 20 or more |
| Orders | Total orders placed | 60 or more |
| Repeat rate | Share of users with 2 or more orders | 40% or more |
| Wait time reduction | Average wait, baseline vs. pre-order | 30% or more reduction |
| No-show rate | Uncollected orders divided by total | Below 10% |
| Satisfaction | Average rating (1-5) | 4.0 or above |

## B6. Data Model

- **Users:** `user_id`, `name`, `contact`, `created_at`
- **Menu:** `item_id`, `name`, `category`, `price`, `available`
- **Slots:** `slot_id`, `start_time`, `end_time`, `capacity`, `label`
- **Orders:** `order_id`, `user_id`, `slot_id`, `status`, `payment_mode`, `total`, `created_at`
- **Order_Items:** `order_id`, `item_id`, `quantity`, `unit_price`
- **Feedback:** `order_id`, `rating`, `comment`, `submitted_at`
- **Wait_Times:** `sample_id`, `phase`, `sample_date`, `slot_id`, `wait_minutes`, `notes`
- **Survey:** `response_id`, `year_group`, `peak_break`, `typical_wait_min`, `would_use_preorder`, `top_pain_point`, `submitted_at`

## B9. Risks and Mitigations

| Risk | Mitigation |
| --- | --- |
| Canteen operator does not participate | Secure agreement early; keep kitchen screen single-tap and high contrast |
| Low adoption | Promote in class groups; highlight dedicated pickup slot |
| Order volume exceeds kitchen capacity | Enforce hard per-slot capacity limits |
| Free-tier tool limits reached | Keep static assets lightweight; maintain paper fallback sheet during rush |
| Personal data concerns | Collect minimum fields; anonymize before publishing |
| Small sample size | Report exact sample counts and confidence intervals honestly |
