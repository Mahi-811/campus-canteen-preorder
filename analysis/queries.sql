-- SQL Analytics Queries for Campus Canteen Pre-Order Pilot
-- Compatible with SQLite, PostgreSQL, and DuckDB (minor date syntax tweaks if needed).
-- Tables map directly to anonymized CSVs in ../data/.

-- 1. Core Pilot Adoption & Retention KPIs (SRS B5)
WITH user_order_counts AS (
    SELECT user_id, COUNT(*) AS order_count
    FROM orders
    GROUP BY user_id
)
SELECT
    COUNT(*) AS unique_users,
    SUM(order_count) AS total_orders,
    SUM(CASE WHEN order_count >= 2 THEN 1 ELSE 0 END) AS repeat_users,
    ROUND(100.0 * SUM(CASE WHEN order_count >= 2 THEN 1 ELSE 0 END) / COUNT(*), 1) AS repeat_rate_pct
FROM user_order_counts;

-- 2. Order Outcome Breakdown & No-Show Rate
SELECT
    status,
    COUNT(*) AS order_count,
    ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM orders), 1) AS share_pct,
    SUM(total) AS order_value_inr
FROM orders
GROUP BY status
ORDER BY order_count DESC;

-- 3. Before vs. After Queue Wait Time Comparison
SELECT
    phase,
    COUNT(*) AS sample_count,
    ROUND(AVG(wait_minutes), 2) AS avg_wait_min,
    ROUND(MIN(wait_minutes), 2) AS min_wait_min,
    ROUND(MAX(wait_minutes), 2) AS max_wait_min
FROM wait_times
GROUP BY phase;

-- 4. Wait Time Comparison by Pickup Slot
SELECT
    s.slot_id,
    s.start_time,
    s.label,
    ROUND(AVG(CASE WHEN w.phase = 'baseline' THEN w.wait_minutes END), 2) AS baseline_avg_min,
    ROUND(AVG(CASE WHEN w.phase = 'pilot_preorder' THEN w.wait_minutes END), 2) AS pilot_avg_min,
    ROUND(
        100.0 * (
            AVG(CASE WHEN w.phase = 'baseline' THEN w.wait_minutes END) -
            AVG(CASE WHEN w.phase = 'pilot_preorder' THEN w.wait_minutes END)
        ) / AVG(CASE WHEN w.phase = 'baseline' THEN w.wait_minutes END),
        1
    ) AS reduction_pct
FROM slots s
LEFT JOIN wait_times w ON w.slot_id = s.slot_id
GROUP BY s.slot_id, s.start_time, s.label
HAVING baseline_avg_min IS NOT NULL
ORDER BY s.start_time;

-- 5. Kitchen Prep Demand per Slot (for Operator Planning, FR-B15)
SELECT
    o.slot_id,
    s.start_time,
    m.name AS item_name,
    SUM(oi.quantity) AS total_qty
FROM orders o
JOIN slots s ON s.slot_id = o.slot_id
JOIN order_items oi ON oi.order_id = o.order_id
JOIN menu m ON m.item_id = oi.item_id
WHERE o.status IN ('Placed', 'Preparing', 'Ready', 'Collected')
GROUP BY o.slot_id, s.start_time, m.name
ORDER BY s.start_time, total_qty DESC;

-- 6. Daily Order Volume Trend
SELECT
    order_date,
    COUNT(*) AS total_orders,
    SUM(CASE WHEN status = 'Collected' THEN 1 ELSE 0 END) AS collected_orders,
    SUM(CASE WHEN status = 'No-Show' THEN 1 ELSE 0 END) AS no_show_orders,
    SUM(CASE WHEN status = 'Collected' THEN total ELSE 0 END) AS revenue_inr
FROM orders
GROUP BY order_date
ORDER BY order_date;

-- 7. Post-Pickup Satisfaction Summary
SELECT
    COUNT(*) AS rating_count,
    ROUND(AVG(rating), 2) AS avg_rating,
    SUM(CASE WHEN rating >= 4 THEN 1 ELSE 0 END) AS positive_ratings,
    ROUND(100.0 * SUM(CASE WHEN rating >= 4 THEN 1 ELSE 0 END) / COUNT(*), 1) AS positive_share_pct
FROM feedback;

-- 8. Top Selling Items & Revenue Contribution
SELECT
    m.item_id,
    m.name,
    m.category,
    SUM(oi.quantity) AS units_sold,
    SUM(oi.quantity * oi.unit_price) AS gross_revenue_inr
FROM order_items oi
JOIN orders o ON o.order_id = oi.order_id
JOIN menu m ON m.item_id = oi.item_id
WHERE o.status = 'Collected'
GROUP BY m.item_id, m.name, m.category
ORDER BY units_sold DESC;

-- 9. Payment Preference at Pickup
SELECT
    payment_mode,
    COUNT(*) AS orders,
    ROUND(100.0 * COUNT(*) / (SELECT COUNT(*) FROM orders), 1) AS share_pct
FROM orders
GROUP BY payment_mode;
