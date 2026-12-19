# Data Dictionary

> **Simulation notice:** All CSV files currently committed in `data/` contain an **anonymized, deterministically generated (seed=42) simulated 2-week pilot dataset**. No real student names, phone numbers, email addresses, or payment details are stored in this repository. After running a live campus pilot using the Google Sheets backend, export each tab as CSV, anonymize `users.csv` (strip `name` and `contact`), and re-run `python analysis/analyze_pilot.py`.

## Tables

| File | Primary Key | Description |
| --- | --- | --- |
| `users.csv` | `user_id` | Anonymized student identifiers (`U001`..`U028`), display labels, masked contact hash, and registration timestamp. |
| `menu.csv` | `item_id` | Canteen menu items with category, INR price, and live availability flag. |
| `slots.csv` | `slot_id` | Fixed 10-minute pickup windows, maximum order capacity per slot, and break label. |
| `orders.csv` | `order_id` | Order header linked to `user_id` and `slot_id`, date, status (`Collected`, `No-Show`, `Cancelled`, or active statuses during live pilot), total in INR, pickup payment mode (`Cash` or `UPI`), and creation timestamp. |
| `order_items.csv` | `(order_id, item_id)` | Line items for each order with ordered quantity and unit price snapshot. |
| `feedback.csv` | `order_id` | Optional post-collection 1-5 rating, comment text, and submission timestamp. |
| `wait_times.csv` | `sample_id` | Stopwatch samples for `baseline` (regular walk-in queue) and `pilot_preorder` (arrival-to-handover for pre-orders), including slot and date. |
| `survey_responses.csv` | `response_id` | Anonymized pre-pilot student survey capturing typical wait times, pain points, and requested features. |
