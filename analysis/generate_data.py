"""
Deterministic synthetic dataset generator for campus-canteen-preorder.

NOTE: This generates an ANONYMIZED, SIMULATED 2-week pilot dataset to validate
the MVP data model, analytics pipeline, SQL queries, dashboard, and reporting
workflow before/without publishing personal student data. Replace the CSVs in
../data/ with real anonymized Google Sheets exports after a live campus pilot.
"""

from pathlib import Path
import csv
import random
from datetime import datetime, timedelta

SEED = 42
BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"


def main() -> None:
    rng = random.Random(SEED)
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    # 1. Menu (12 realistic Indian campus canteen items, prices in INR)
    menu = [
        ("M01", "Masala Chai", "Beverages", 15, True),
        ("M02", "Cold Coffee", "Beverages", 45, True),
        ("M03", "Veg Puff", "Snacks", 20, True),
        ("M04", "Samosa Plate (2 pcs)", "Snacks", 25, True),
        ("M05", "Bread Pakora", "Snacks", 30, True),
        ("M06", "Grilled Cheese Sandwich", "Snacks", 55, True),
        ("M07", "Veg Maggi", "Quick Bites", 40, True),
        ("M08", "Paneer Roll", "Quick Bites", 65, True),
        ("M09", "Chole Bhature", "Meals", 70, True),
        ("M10", "Rajma Chawal Bowl", "Meals", 65, True),
        ("M11", "Masala Dosa", "Meals", 60, True),
        ("M12", "Lemon Soda", "Beverages", 25, False),  # Example sold-out item
    ]

    with (DATA_DIR / "menu.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["item_id", "name", "category", "price", "available"])
        w.writerows(menu)

    menu_price = {row[0]: row[3] for row in menu}
    available_ids = [row[0] for row in menu if row[4]]
    item_weights = [
        18,  # Masala Chai
        10,  # Cold Coffee
        14,  # Veg Puff
        15,  # Samosa Plate
        8,   # Bread Pakora
        10,  # Grilled Cheese Sandwich
        14,  # Veg Maggi
        12,  # Paneer Roll
        9,   # Chole Bhature
        11,  # Rajma Chawal Bowl
        10,  # Masala Dosa
    ]

    # 2. Pickup slots (fixed 10-minute lecture-break windows)
    slots = [
        ("S01", "10:15", "10:25", 10, "Morning Break"),
        ("S02", "11:20", "11:30", 12, "Mid-Morning Break"),
        ("S03", "12:10", "12:20", 15, "Lunch Slot 1"),
        ("S04", "12:20", "12:30", 15, "Lunch Slot 2"),
        ("S05", "13:15", "13:25", 15, "Lunch Slot 3"),
        ("S06", "15:20", "15:30", 10, "Afternoon Break"),
    ]
    with (DATA_DIR / "slots.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["slot_id", "start_time", "end_time", "capacity", "label"])
        w.writerows(slots)

    slot_ids = [s[0] for s in slots]
    slot_weights = [10, 14, 24, 22, 18, 12]
    slot_start_map = {s[0]: s[1] for s in slots}

    # 3. Pilot dates: 10 working days (Mon-Fri across 2 weeks)
    start_date = datetime(2026, 11, 2)
    pilot_days = []
    d = start_date
    while len(pilot_days) < 10:
        if d.weekday() < 5:
            pilot_days.append(d)
        d += timedelta(days=1)

    # 4. Anonymized users (28 unique students — zero PII)
    num_users = 28
    users = []
    for i in range(1, num_users + 1):
        uid = f"U{i:03d}"
        join_day = pilot_days[min(i // 5, len(pilot_days) - 1)]
        created_at = join_day.replace(hour=rng.randint(8, 14), minute=rng.randint(0, 59))
        contact_hash = f"anon-{uid.lower()}"
        users.append((uid, f"Student {i:02d}", contact_hash, created_at.isoformat(timespec="seconds")))

    with (DATA_DIR / "users.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["user_id", "display_label", "contact_masked", "created_at"])
        w.writerows(users)

    # 5. Orders & Order Items (84 total orders across 10 working days)
    # Build user order allocation so repeat rate is realistic (~57% with 2+ orders)
    user_ids = [u[0] for u in users]
    order_user_pool = list(user_ids)  # guarantee every user places >= 1 order
    repeat_candidates = user_ids[:16]
    # Add 56 extra orders weighted toward repeat users
    for _ in range(56):
        if rng.random() < 0.78:
            order_user_pool.append(rng.choice(repeat_candidates))
        else:
            order_user_pool.append(rng.choice(user_ids))
    rng.shuffle(order_user_pool)

    # Daily distribution: gradual ramp-up in Week 1, steadier peak in Week 2
    daily_counts = [5, 6, 7, 8, 9, 10, 11, 10, 9, 9]  # sums to 84
    assert sum(daily_counts) == len(order_user_pool)

    # Realistic outcome mix: mostly Collected, some No-Show (recorded as Cancelled/No-Show), a few Cancelled
    comments_by_rating = {
        5: [
            "Picked up right after class without standing in line.",
            "Food was hot and ready when the slot opened.",
            "Much faster than the regular lunch queue.",
            "Simple to order in under a minute on my phone.",
            "Great for short 10-minute breaks between lectures.",
        ],
        4: [
            "Smooth pickup; waited about 2 minutes during lunch rush.",
            "Easy to use. Would love UPI payment inside the app.",
            "Good experience overall, counter sign could be clearer.",
            "Slot system worked well; chai was ready on time.",
        ],
        3: [
            "Order took 4 extra minutes during the 12:10 rush.",
            "Works fine, though my preferred item sold out early.",
            "Helpful idea, but separate pickup line needs better marking.",
        ],
        2: [
            "Slot felt crowded and staff had to check two lists.",
            "Had to wait almost like the normal queue today.",
        ],
        1: [
            "Item I ordered was out of stock when I arrived.",
        ],
    }

    orders = []
    order_items = []
    feedback = []

    order_seq = 1
    pool_idx = 0
    for day, count in zip(pilot_days, daily_counts):
        for _ in range(count):
            oid = f"ORD-{order_seq:03d}"
            uid = order_user_pool[pool_idx]
            pool_idx += 1

            slot_id = rng.choices(slot_ids, weights=slot_weights, k=1)[0]
            hh, mm = map(int, slot_start_map[slot_id].split(":"))
            slot_dt = day.replace(hour=hh, minute=mm, second=0)
            # Placed 15 to 95 minutes before slot
            lead_min = rng.randint(15, 95)
            created_at = slot_dt - timedelta(minutes=lead_min)

            # Determine status
            roll = rng.random()
            if roll < 0.85:
                status = "Collected"
            elif roll < 0.92:
                status = "No-Show"
            else:
                status = "Cancelled"

            # Choose 1 to 3 distinct items
            n_items = rng.choices([1, 2, 3], weights=[50, 36, 14], k=1)[0]
            chosen = []
            while len(chosen) < n_items:
                item = rng.choices(available_ids, weights=item_weights, k=1)[0]
                if item not in chosen:
                    chosen.append(item)

            total = 0
            for item_id in chosen:
                qty = rng.choices([1, 2], weights=[82, 18], k=1)[0]
                price = menu_price[item_id]
                total += price * qty
                order_items.append((oid, item_id, qty, price))

            orders.append((
                oid,
                uid,
                slot_id,
                day.strftime("%Y-%m-%d"),
                status,
                total,
                "UPI" if rng.random() < 0.68 else "Cash",
                created_at.isoformat(timespec="seconds"),
            ))

            # Collect feedback on ~66% of collected orders
            if status == "Collected" and rng.random() < 0.66:
                rating = rng.choices([5, 4, 3, 2, 1], weights=[40, 36, 14, 7, 3], k=1)[0]
                comment = rng.choice(comments_by_rating[rating]) if rng.random() < 0.78 else ""
                fb_time = slot_dt + timedelta(minutes=rng.randint(10, 120))
                feedback.append((oid, rating, comment, fb_time.isoformat(timespec="seconds")))

            order_seq += 1

    with (DATA_DIR / "orders.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["order_id", "user_id", "slot_id", "order_date", "status", "total", "payment_mode", "created_at"])
        w.writerows(orders)

    with (DATA_DIR / "order_items.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["order_id", "item_id", "quantity", "unit_price"])
        w.writerows(order_items)

    with (DATA_DIR / "feedback.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["order_id", "rating", "comment", "submitted_at"])
        w.writerows(feedback)

    # 6. Wait-time samples (36 baseline manual stopwatch + 36 pilot pickup samples)
    wait_rows = []
    sid_counter = 1
    for i in range(36):
        slot_id = rng.choices(["S02", "S03", "S04", "S05", "S06"], weights=[16, 26, 26, 20, 12], k=1)[0]
        # Peak lunch baseline queues are longer
        base_mu = 10.6 if slot_id in ("S03", "S04") else 7.8
        wait_min = round(max(3.5, rng.gauss(base_mu, 2.2)), 1)
        sample_date = (datetime(2026, 10, 26) + timedelta(days=i % 5)).strftime("%Y-%m-%d")
        wait_rows.append((f"WT-{sid_counter:03d}", "baseline", sample_date, slot_id, wait_min, "Manual stopwatch queue-to-handover"))
        sid_counter += 1

    for i in range(36):
        slot_id = rng.choices(["S02", "S03", "S04", "S05", "S06"], weights=[16, 26, 26, 20, 12], k=1)[0]
        pilot_mu = 4.3 if slot_id in ("S03", "S04") else 3.1
        wait_min = round(max(1.0, rng.gauss(pilot_mu, 1.3)), 1)
        sample_date = pilot_days[i % len(pilot_days)].strftime("%Y-%m-%d")
        wait_rows.append((f"WT-{sid_counter:03d}", "pilot_preorder", sample_date, slot_id, wait_min, "Manual stopwatch pickup arrival-to-handover"))
        sid_counter += 1

    with (DATA_DIR / "wait_times.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["sample_id", "phase", "sample_date", "slot_id", "wait_minutes", "notes"])
        w.writerows(wait_rows)

    # 7. Pre-pilot student survey (12 anonymized responses)
    survey = [
        ("SR01", "2nd Year", "12:10-12:30", 12, "Yes", "Queue length", "Clear pickup time"),
        ("SR02", "3rd Year", "12:10-12:30", 10, "Yes", "Missed lectures", "Under 1 min checkout"),
        ("SR03", "1st Year", "11:20-11:30", 7, "Yes", "Crowd confusion", "Menu availability"),
        ("SR04", "3rd Year", "12:10-12:30", 15, "Yes", "Queue length", "UPI at pickup"),
        ("SR05", "2nd Year", "13:15-13:25", 9, "Maybe", "Sold-out items", "Order status updates"),
        ("SR06", "4th Year", "12:10-12:30", 11, "Yes", "Queue length", "Fast reorder"),
        ("SR07", "2nd Year", "10:15-10:25", 6, "Yes", "No time to eat", "Fixed slot guarantee"),
        ("SR08", "1st Year", "12:10-12:30", 13, "Yes", "Queue length", "Simple mobile page"),
        ("SR09", "3rd Year", "13:15-13:25", 8, "Yes", "Unpredictable wait", "Cancel option"),
        ("SR10", "4th Year", "15:20-15:30", 6, "Maybe", "Payment change", "Cash or UPI"),
        ("SR11", "2nd Year", "12:10-12:30", 11, "Yes", "Missed lectures", "Order ID receipt"),
        ("SR12", "3rd Year", "12:10-12:30", 10, "Yes", "Queue length", "Live sold-out tags"),
    ]
    with (DATA_DIR / "survey_responses.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["response_id", "year_group", "peak_break", "typical_wait_min", "would_use_preorder", "top_pain_point", "top_requested_feature"])
        w.writerows(survey)

    print(f"Generated anonymized simulated pilot dataset in {DATA_DIR}")
    print(f"  users={len(users)}, menu={len(menu)}, slots={len(slots)}, orders={len(orders)}, order_items={len(order_items)}, feedback={len(feedback)}, wait_samples={len(wait_rows)}, survey={len(survey)}")


if __name__ == "__main__":
    main()
