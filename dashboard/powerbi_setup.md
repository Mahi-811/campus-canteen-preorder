# Power BI / Tableau Setup Guide

The CSV exports in `../data/` (or exported directly from the app's **Admin** view) are normalized for immediate import into Power BI Desktop or Tableau Public.

## 1. Data Model Relationships

1. Import `users.csv`, `menu.csv`, `slots.csv`, `orders.csv`, `order_items.csv`, `feedback.csv`, and `wait_times.csv`.
2. Configure relationships (one-to-many unless noted):
   - `users[user_id]` -> `orders[user_id]`
   - `slots[slot_id]` -> `orders[slot_id]`
   - `slots[slot_id]` -> `wait_times[slot_id]`
   - `orders[order_id]` -> `order_items[order_id]`
   - `menu[item_id]` -> `order_items[item_id]`
   - `orders[order_id]` -> `feedback[order_id]` (1:1 optional)

## 2. Core DAX Measures (Power BI)

```dax
Total Orders = COUNTROWS(orders)

Unique Users = DISTINCTCOUNT(orders[user_id])

Repeat Rate % =
DIVIDE(
    COUNTROWS(
        FILTER(
            VALUES(orders[user_id]),
            CALCULATE(COUNTROWS(orders)) >= 2
        )
    ),
    [Unique Users]
)

No-Show Rate % =
DIVIDE(
    CALCULATE(COUNTROWS(orders), orders[status] = "No-Show"),
    [Total Orders]
)

Baseline Avg Wait (min) =
CALCULATE(AVERAGE(wait_times[wait_minutes]), wait_times[phase] = "baseline")

Pilot Avg Wait (min) =
CALCULATE(AVERAGE(wait_times[wait_minutes]), wait_times[phase] = "pilot_preorder")

Wait Reduction % =
DIVIDE(
    [Baseline Avg Wait (min)] - [Pilot Avg Wait (min)],
    [Baseline Avg Wait (min)]
)

Avg Rating = AVERAGE(feedback[rating])
```

## 3. Recommended Report Visuals

- **Row 1 (KPI Cards):** Unique Users, Total Orders, Repeat Rate %, Wait Reduction %, No-Show Rate %, Avg Rating.
- **Row 2 (Comparison):** Clustered bar chart of Baseline vs. Pilot Average Wait Time grouped by `slots[start_time]`.
- **Row 3 (Operations):** Line chart of daily order volume (`orders[order_date]`) + bar chart of total units sold by `menu[name]`.
- **Slicers:** `order_date`, `slot_id`, and `payment_mode`.
