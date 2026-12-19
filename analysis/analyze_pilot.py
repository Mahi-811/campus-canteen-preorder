"""
Reproducible pilot evaluation script for campus-canteen-preorder.

Reads anonymized CSV exports from ../data/, computes all SRS B5 success metrics,
runs a Welch two-sample t-test on baseline vs. pilot wait times, generates
publication-quality charts in ../images/, and writes ../dashboard/metrics.json
so the interactive dashboard and docs stay in sync with the data.
"""

from pathlib import Path
import json
import math
import pandas as pd
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = BASE_DIR / "data"
IMG_DIR = BASE_DIR / "images"
DASH_DIR = BASE_DIR / "dashboard"

# Clean editorial palette matching the web app
TEAL = "#1F6E5C"
TEAL_LIGHT = "#D5EBE5"
SLATE = "#1B2421"
MUTED = "#64748B"
AMBER = "#B45309"
CORAL = "#C2410C"
GRAY_BAR = "#94A3B8"
BG = "#FFFFFF"
GRID = "#E5E7EB"

plt.rcParams.update({
    "figure.facecolor": BG,
    "axes.facecolor": BG,
    "axes.edgecolor": GRID,
    "axes.labelcolor": SLATE,
    "xtick.color": MUTED,
    "ytick.color": MUTED,
    "text.color": SLATE,
    "font.family": "DejaVu Sans",
    "axes.spines.top": False,
    "axes.spines.right": False,
})


def welch_t_stat(a: np.ndarray, b: np.ndarray) -> dict:
    """Compute Welch's two-sample t-statistic, df, and normal-approx p-value (no scipy required)."""
    na, nb = len(a), len(b)
    ma, mb = float(a.mean()), float(b.mean())
    va, vb = float(a.var(ddof=1)), float(b.var(ddof=1))
    se = math.sqrt(va / na + vb / nb)
    t_stat = (ma - mb) / se
    df = ((va / na + vb / nb) ** 2) / (((va / na) ** 2) / (na - 1) + ((vb / nb) ** 2) / (nb - 1))
    # Two-sided p-value using complementary error function (accurate for df > 30)
    p_approx = math.erfc(abs(t_stat) / math.sqrt(2))
    ci_half = 1.99 * se  # conservative approx for df ~ 55-65
    return {
        "mean_diff": round(ma - mb, 2),
        "se": round(se, 3),
        "t_stat": round(t_stat, 2),
        "df": round(df, 1),
        "p_value_approx": p_approx,
        "ci_95_low": round((ma - mb) - ci_half, 2),
        "ci_95_high": round((ma - mb) + ci_half, 2),
    }


def main() -> None:
    IMG_DIR.mkdir(parents=True, exist_ok=True)
    DASH_DIR.mkdir(parents=True, exist_ok=True)

    users = pd.read_csv(DATA_DIR / "users.csv")
    menu = pd.read_csv(DATA_DIR / "menu.csv")
    slots = pd.read_csv(DATA_DIR / "slots.csv")
    orders = pd.read_csv(DATA_DIR / "orders.csv")
    order_items = pd.read_csv(DATA_DIR / "order_items.csv")
    feedback = pd.read_csv(DATA_DIR / "feedback.csv")
    wait_times = pd.read_csv(DATA_DIR / "wait_times.csv")
    survey = pd.read_csv(DATA_DIR / "survey_responses.csv")

    # Core B5 metrics
    unique_users = int(orders["user_id"].nunique())
    total_orders = int(len(orders))
    orders_per_user = orders.groupby("user_id")["order_id"].count()
    repeat_users = int((orders_per_user >= 2).sum())
    repeat_rate = round(100.0 * repeat_users / unique_users, 1)

    status_counts = orders["status"].value_counts().to_dict()
    collected_count = int(status_counts.get("Collected", 0))
    no_show_count = int(status_counts.get("No-Show", 0))
    cancelled_count = int(status_counts.get("Cancelled", 0))
    no_show_rate = round(100.0 * no_show_count / total_orders, 1)
    cancellation_rate = round(100.0 * cancelled_count / total_orders, 1)

    base_waits = wait_times[wait_times["phase"] == "baseline"]["wait_minutes"].to_numpy()
    pilot_waits = wait_times[wait_times["phase"] == "pilot_preorder"]["wait_minutes"].to_numpy()
    baseline_avg = round(float(base_waits.mean()), 2)
    baseline_med = round(float(np.median(base_waits)), 2)
    pilot_avg = round(float(pilot_waits.mean()), 2)
    pilot_med = round(float(np.median(pilot_waits)), 2)
    wait_reduction_pct = round(100.0 * (baseline_avg - pilot_avg) / baseline_avg, 1)
    welch = welch_t_stat(base_waits, pilot_waits)

    avg_rating = round(float(feedback["rating"].mean()), 2)
    rating_count = int(len(feedback))
    total_gmv = int(orders[orders["status"] == "Collected"]["total"].sum())
    avg_order_value = round(float(orders["total"].mean()), 1)
    upi_share = round(100.0 * (orders["payment_mode"] == "UPI").mean(), 1)

    # Top items
    item_totals = (
        order_items.merge(menu[["item_id", "name", "category"]], on="item_id")
        .groupby(["item_id", "name", "category"], as_index=False)["quantity"]
        .sum()
        .sort_values("quantity", ascending=False)
    )

    # Orders by slot
    slot_summary = (
        orders.groupby("slot_id", as_index=False)["order_id"]
        .count()
        .rename(columns={"order_id": "orders"})
        .merge(slots, on="slot_id", how="right")
        .fillna({"orders": 0})
        .sort_values("slot_id")
    )
    slot_summary["orders"] = slot_summary["orders"].astype(int)

    # Wait by slot
    wait_by_slot = (
        wait_times.groupby(["slot_id", "phase"], as_index=False)["wait_minutes"]
        .mean()
        .pivot(index="slot_id", columns="phase", values="wait_minutes")
        .reset_index()
        .merge(slots[["slot_id", "start_time"]], on="slot_id", how="left")
        .sort_values("slot_id")
    )

    # Daily trend
    daily_orders = (
        orders.groupby("order_date", as_index=False)
        .agg(total=("order_id", "count"), collected=("status", lambda s: (s == "Collected").sum()))
        .sort_values("order_date")
    )

    # Rating distribution
    rating_dist = {str(r): int((feedback["rating"] == r).sum()) for r in [1, 2, 3, 4, 5]}

    # Survey highlights
    survey_avg_wait = round(float(survey["typical_wait_min"].mean()), 1)
    survey_yes_pct = round(100.0 * (survey["would_use_preorder"] == "Yes").mean(), 1)

    # --- Chart 1: Before vs After Wait Time ---
    fig, axes = plt.subplots(1, 2, figsize=(10.5, 4.4), gridspec_kw={"width_ratios": [1.05, 1.35]})
    fig.patch.set_facecolor(BG)

    ax = axes[0]
    labels = ["Baseline Queue\n(n=36)", "Pre-Order Pickup\n(n=36)"]
    means = [baseline_avg, pilot_avg]
    stds = [float(base_waits.std(ddof=1)), float(pilot_waits.std(ddof=1))]
    bars = ax.bar(labels, means, color=[GRAY_BAR, TEAL], width=0.56, zorder=3)
    ax.errorbar(labels, means, yerr=stds, fmt="none", ecolor=SLATE, capsize=5, lw=1.2, zorder=4)
    ax.grid(axis="y", color=GRID, linestyle="--", linewidth=0.8, zorder=0)
    ax.set_ylabel("Average wait time (minutes)")
    ax.set_title("Overall Average Wait Time", fontsize=12, fontweight="bold", pad=12)
    ax.set_ylim(0, max(means) + max(stds) + 3.2)
    for bar, m, s in zip(bars, means, stds):
        ax.text(bar.get_x() + bar.get_width() / 2, m + s + 0.35, f"{m:.1f} min", ha="center", va="bottom", fontweight="bold", fontsize=10, color=SLATE)
    ax.annotate(
        f"-{wait_reduction_pct:.1f}% reduction",
        xy=(1, pilot_avg + stds[1] + 1.0),
        xytext=(0.95, max(means[0] + stds[0], means[1] + stds[1]) + 1.6),
        ha="center",
        fontsize=10,
        fontweight="bold",
        color=TEAL,
        bbox=dict(boxstyle="round,pad=0.35", facecolor=TEAL_LIGHT, edgecolor=TEAL, lw=0.9),
    )
    ax.set_ylim(0, max(m + s for m, s in zip(means, stds)) + 3.6)

    ax2 = axes[1]
    x = np.arange(len(wait_by_slot))
    w = 0.36
    b1 = ax2.bar(x - w / 2, wait_by_slot["baseline"], width=w, color=GRAY_BAR, label="Baseline queue", zorder=3)
    b2 = ax2.bar(x + w / 2, wait_by_slot["pilot_preorder"], width=w, color=TEAL, label="Pre-order pickup", zorder=3)
    ax2.set_xticks(x)
    ax2.set_xticklabels(wait_by_slot["start_time"])
    ax2.set_xlabel("Break / lunch slot start time")
    ax2.set_ylabel("Average wait time (minutes)")
    ax2.set_title("Wait Time by Pickup Slot", fontsize=12, fontweight="bold", pad=12)
    ax2.grid(axis="y", color=GRID, linestyle="--", linewidth=0.8, zorder=0)
    ax2.legend(frameon=False, loc="upper right", fontsize=9)
    ax2.set_ylim(0, float(wait_by_slot["baseline"].max()) + 3.0)

    fig.suptitle(
        "Campus Canteen Pre-Order Pilot (Simulated Data): Wait-Time Comparison",
        fontsize=13,
        fontweight="bold",
        y=1.01,
    )
    plt.tight_layout()
    plt.savefig(IMG_DIR / "before_after_wait_time.png", dpi=170, bbox_inches="tight")
    plt.close()

    # --- Chart 2: Orders by Pickup Slot ---
    fig, ax = plt.subplots(figsize=(8.6, 4.2))
    slot_labels = [f"{r['start_time']}\n({r['label']})" for _, r in slot_summary.iterrows()]
    bars = ax.bar(slot_labels, slot_summary["orders"], color=TEAL, width=0.58, zorder=3)
    ax.grid(axis="y", color=GRID, linestyle="--", linewidth=0.8, zorder=0)
    ax.set_ylabel("Total orders (2-week pilot)")
    ax.set_title("Order Demand by Pickup Slot (n=84, Simulated)", fontsize=12, fontweight="bold", pad=12)
    ax.set_ylim(0, int(slot_summary["orders"].max()) + 5)
    for bar, val in zip(bars, slot_summary["orders"]):
        ax.text(bar.get_x() + bar.get_width() / 2, val + 0.5, str(val), ha="center", va="bottom", fontweight="bold", fontsize=10)
    plt.xticks(fontsize=8.5)
    plt.tight_layout()
    plt.savefig(IMG_DIR / "orders_by_slot.png", dpi=170, bbox_inches="tight")
    plt.close()

    # --- Chart 3: Daily Orders Trend ---
    fig, ax = plt.subplots(figsize=(9.0, 4.0))
    day_labels = [d[5:] for d in daily_orders["order_date"]]
    ax.plot(day_labels, daily_orders["total"], marker="o", linewidth=2.4, color=TEAL, label="Total orders placed", zorder=3)
    ax.plot(day_labels, daily_orders["collected"], marker="s", linewidth=2.0, linestyle="--", color=AMBER, label="Collected orders", zorder=3)
    ax.fill_between(day_labels, daily_orders["total"], color=TEAL_LIGHT, alpha=0.55, zorder=1)
    ax.grid(axis="y", color=GRID, linestyle="--", linewidth=0.8, zorder=0)
    ax.set_ylabel("Orders per day")
    ax.set_xlabel("Pilot working day (MM-DD)")
    ax.set_title("Daily Order Volume Across Two-Week Pilot (Simulated)", fontsize=12, fontweight="bold", pad=12)
    ax.set_ylim(0, int(daily_orders["total"].max()) + 4)
    for x_idx, val in enumerate(daily_orders["total"]):
        ax.text(x_idx, val + 0.45, str(val), ha="center", fontsize=8.5, fontweight="bold", color=TEAL)
    ax.legend(frameon=False, loc="upper left", fontsize=9)
    plt.tight_layout()
    plt.savefig(IMG_DIR / "daily_orders_trend.png", dpi=170, bbox_inches="tight")
    plt.close()

    # --- Chart 4: Ratings Breakdown & Top Items ---
    fig, axes = plt.subplots(1, 2, figsize=(10.2, 4.1))
    ax = axes[0]
    r_keys = ["1", "2", "3", "4", "5"]
    r_vals = [rating_dist[k] for k in r_keys]
    r_colors = [CORAL, AMBER, GRAY_BAR, "#4B9E8A", TEAL]
    bars = ax.bar([f"{k} Star" for k in r_keys], r_vals, color=r_colors, width=0.56, zorder=3)
    ax.grid(axis="y", color=GRID, linestyle="--", linewidth=0.8, zorder=0)
    ax.set_ylabel("Responses")
    ax.set_title(f"Post-Pickup Ratings (avg {avg_rating}/5, n={rating_count})", fontsize=11.5, fontweight="bold", pad=10)
    ax.set_ylim(0, max(r_vals) + 4)
    for bar, v in zip(bars, r_vals):
        ax.text(bar.get_x() + bar.get_width() / 2, v + 0.3, str(v), ha="center", fontweight="bold", fontsize=9.5)

    ax2 = axes[1]
    top6 = item_totals.head(6).iloc[::-1]
    ax2.barh(top6["name"], top6["quantity"], color=TEAL, height=0.58, zorder=3)
    ax2.grid(axis="x", color=GRID, linestyle="--", linewidth=0.8, zorder=0)
    ax2.set_xlabel("Units ordered")
    ax2.set_title("Top 6 Ordered Items", fontsize=11.5, fontweight="bold", pad=10)
    for i, (_, row) in enumerate(top6.iterrows()):
        ax2.text(row["quantity"] + 0.35, i, str(int(row["quantity"])), va="center", fontweight="bold", fontsize=9.5)
    ax2.set_xlim(0, int(top6["quantity"].max()) + 4)

    fig.suptitle("Feedback & Menu Demand (Simulated Pilot Data)", fontsize=12.5, fontweight="bold", y=1.01)
    plt.tight_layout()
    plt.savefig(IMG_DIR / "ratings_breakdown.png", dpi=170, bbox_inches="tight")
    plt.close()

    # Save JSON summary for dashboard consumption
    metrics = {
        "data_notice": "Simulated 2-week anonymized pilot dataset (seed=42) for MVP verification.",
        "unique_users": unique_users,
        "total_orders": total_orders,
        "collected_orders": collected_count,
        "no_show_orders": no_show_count,
        "cancelled_orders": cancelled_count,
        "repeat_users": repeat_users,
        "repeat_rate_pct": repeat_rate,
        "no_show_rate_pct": no_show_rate,
        "cancellation_rate_pct": cancellation_rate,
        "baseline_avg_wait_min": baseline_avg,
        "baseline_median_wait_min": baseline_med,
        "baseline_samples": int(len(base_waits)),
        "pilot_avg_wait_min": pilot_avg,
        "pilot_median_wait_min": pilot_med,
        "pilot_samples": int(len(pilot_waits)),
        "wait_reduction_pct": wait_reduction_pct,
        "welch_test": welch,
        "avg_rating": avg_rating,
        "rating_responses": rating_count,
        "rating_distribution": rating_dist,
        "collected_revenue_inr": total_gmv,
        "avg_order_value_inr": avg_order_value,
        "upi_share_pct": upi_share,
        "survey_responses": int(len(survey)),
        "survey_avg_wait_min": survey_avg_wait,
        "survey_yes_pct": survey_yes_pct,
        "orders_by_slot": [
            {"slot_id": r["slot_id"], "start_time": r["start_time"], "label": r["label"], "orders": int(r["orders"]), "capacity": int(r["capacity"])}
            for _, r in slot_summary.iterrows()
        ],
        "wait_by_slot": [
            {
                "slot_id": r["slot_id"],
                "start_time": r["start_time"],
                "baseline": round(float(r["baseline"]), 2),
                "pilot": round(float(r["pilot_preorder"]), 2),
            }
            for _, r in wait_by_slot.iterrows()
        ],
        "daily_orders": [
            {"date": r["order_date"], "total": int(r["total"]), "collected": int(r["collected"])}
            for _, r in daily_orders.iterrows()
        ],
        "top_items": [
            {"name": r["name"], "category": r["category"], "quantity": int(r["quantity"])}
            for _, r in item_totals.head(8).iterrows()
        ],
    }

    with (DASH_DIR / "metrics.json").open("w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
