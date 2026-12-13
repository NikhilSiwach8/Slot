"""Exact stratified lookup weights for SNOWGLOBE.

    weight(book) = P(stratum of book) * TOTAL_WEIGHT / N(books simulated in that stratum)

Books inside a stratum are i.i.d. draws from that stratum's conditional distribution (the SDK
draws plain base rounds by redrawing any round that ends with 3+ Snow Globes, and draws
feature rounds with the given number of Snow Globes forced onto the first reveal). Each
stratum therefore gets exactly its probability mass in the lookup table.

One lever per bet mode, solved in closed form (RTP is linear in it):
  * base:  p_fs  -- probability that a paid spin triggers free spins. The 3/4/5 Snow Globe
           split of those triggers is fixed in game_config.py.
  * bonus: q4    -- share of bought features that start with 4 Snow Globes. The 5 Snow Globe
           share is fixed (BUY_Q5 in game_config.py); the rest start with 3.
Book contents never depend on the levers, so no re-simulation is needed.

Outputs (per mode): library/publish_files/lookUpTable_<mode>_0.csv, calibration.json,
library/reports/stratum_report_<mode>.json.
"""

import csv
import json
import math
import os
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.realpath(__file__))
sys.path.insert(0, HERE)

from game_config import BUY_Q5, CALIBRATION_FILE, STRATA, GameConfig  # noqa: E402

TARGET_RTP = 0.9620  # inside Stake's submission window with margin; both modes identical
TOTAL_WEIGHT = 10**15  # integer weights; sum stays far below uint64 max
P_FS_BOUNDS = (1 / 600, 1 / 80)
Q4_BOUNDS = (0.01, 0.40)


def read_mode_books(config, mode):
    lut_path = os.path.join(config.library_path, "lookup_tables", f"lookUpTable_{mode}.csv")
    seg_path = os.path.join(config.library_path, "lookup_tables", f"lookUpTableSegmented_{mode}.csv")
    payouts = {}
    with open(lut_path, encoding="UTF-8") as f:
        for book_id, _, pay in csv.reader(f):
            payouts[int(book_id)] = int(pay)
    criteria = {}
    with open(seg_path, encoding="UTF-8") as f:
        for row in csv.reader(f):
            criteria[int(row[0])] = row[1]
    assert set(payouts) == set(criteria), "lookup table and segmented table disagree on book ids"
    return payouts, criteria


def stratum_stats(payouts, criteria, wincap):
    groups = defaultdict(list)
    for book_id, pay in payouts.items():
        groups[criteria[book_id]].append(pay / 100.0)
    stats = {}
    for c, pays in groups.items():
        n = len(pays)
        mean = sum(pays) / n
        var = sum((p - mean) ** 2 for p in pays) / (n - 1) if n > 1 else 0.0
        stats[c] = {
            "n": n,
            "mean": mean,
            "sd": math.sqrt(var),
            "hit": sum(p > 0 for p in pays) / n,
            "max": max(pays),
            "maxwin_books": sum(p >= wincap for p in pays),
        }
    return stats


def rtp_of(config, mode, stats):
    probs = config.stratum_probabilities(mode)
    return sum(probs[c] * stats[c]["mean"] for c in STRATA[mode]) / config.mode_params[mode]["cost"]


def solve_lever(config, mode, stats):
    params = config.mode_params[mode]
    if mode == "base":

        def set_lever(x):
            params["p_fs"] = x

        bounds, name = P_FS_BOUNDS, "p_fs"
    else:

        def set_lever(x):
            params["tier_mix"] = {"3": 1 - BUY_Q5 - x, "4": x, "5": BUY_Q5}

        bounds, name = Q4_BOUNDS, "q4"
    set_lever(0.0)
    r0 = rtp_of(config, mode, stats)
    set_lever(0.01)
    slope = (rtp_of(config, mode, stats) - r0) / 0.01
    x = (TARGET_RTP - r0) / slope
    if not (bounds[0] <= x <= bounds[1]):
        raise RuntimeError(f"[{mode}] calibrated {name}={x:.6f} outside {bounds}; re-balance reels/paytable.")
    set_lever(x)
    return x


def write_weights(config, mode, payouts, criteria):
    probs = config.stratum_probabilities(mode)
    out_path = os.path.join(config.publish_path, f"lookUpTable_{mode}_0.csv")
    # Each stratum receives round(P * TOTAL_WEIGHT), split as evenly as integers allow
    # (largest remainder, deterministic by book id), so stratum sums are exact.
    members = defaultdict(list)
    for book_id in sorted(payouts):
        members[criteria[book_id]].append(book_id)
    weights = {}
    for c, ids in members.items():
        target = round(probs[c] * TOTAL_WEIGHT)
        base, extra = divmod(target, len(ids))
        if base < 1:
            raise ValueError(f"stratum {c}: weight below 1 per book; raise TOTAL_WEIGHT")
        for k, book_id in enumerate(ids):
            weights[book_id] = base + (1 if k < extra else 0)
    os.makedirs(config.publish_path, exist_ok=True)
    with open(out_path, "w", encoding="UTF-8") as f:
        for book_id in sorted(payouts):
            f.write(f"{book_id},{weights[book_id]},{payouts[book_id]}\n")
    return weights, probs


def distribution_report(config, mode, payouts, weights, probs, stats):
    cost = config.mode_params[mode]["cost"]
    tot_w = sum(weights.values())
    pays = [(payouts[i] / 100.0, weights[i] / tot_w) for i in payouts]
    mean = sum(p * w for p, w in pays)
    var = sum(w * (p - mean) ** 2 for p, w in pays)
    hit = sum(w for p, w in pays if p > 0)
    p_max = sum(w for p, w in pays if p >= config.wincap)
    se = math.sqrt(sum((probs[c] ** 2) * (stats[c]["sd"] ** 2) / stats[c]["n"] for c in STRATA[mode])) / cost
    rtp = mean / cost
    edges = [0.1, 1, 2, 5, 10, 20, 50, 100, 250, 500, 1000, 2500, 5000, 10000]
    dist = [{"range": "0x", "probability": sum(w for p, w in pays if p == 0)}]
    for lo, hi in zip(edges[:-1], edges[1:]):
        dist.append({"range": f"[{lo:g}x, {hi:g}x)", "probability": sum(w for p, w in pays if lo <= p < hi)})
    dist.append({"range": f"{config.wincap:g}x (max win)", "probability": p_max})
    params = config.mode_params[mode]
    calibrated = {"tier_mix": params["tier_mix"]}
    if mode == "base":
        calibrated["p_fs"] = params["p_fs"]
    return {
        "mode": mode,
        "cost": cost,
        "rtp": rtp,
        "rtp_standard_error": se,
        "rtp_95ci": [rtp - 1.96 * se, rtp + 1.96 * se],
        "std_dev_per_cost": math.sqrt(var) / cost,
        "hit_frequency": hit,
        "average_win_when_hit": mean / hit if hit else 0,
        "max_win_probability": p_max,
        "max_win_one_in": (1 / p_max) if p_max else None,
        "books": len(payouts),
        "stratum_probabilities": probs,
        "rtp_contribution_by_stratum": {c: probs[c] * stats[c]["mean"] / cost for c in STRATA[mode]},
        "stratum_statistics": stats,
        "payout_distribution": dist,
        "calibrated": calibrated,
    }


def calibrate(modes=None):
    config = GameConfig()
    modes = modes or [bm.get_name() for bm in config.bet_modes]
    report_dir = os.path.join(config.library_path, "reports")
    os.makedirs(report_dir, exist_ok=True)
    calibration = {"target_rtp": TARGET_RTP, "modes": {}}
    if os.path.exists(CALIBRATION_FILE):
        with open(CALIBRATION_FILE, encoding="UTF-8") as f:
            calibration["modes"] = json.load(f).get("modes", {})
    reports = {}
    for mode in modes:
        payouts, criteria = read_mode_books(config, mode)
        stats = stratum_stats(payouts, criteria, config.wincap)
        missing = [c for c in STRATA[mode] if c not in stats]
        assert not missing, f"[{mode}] strata without books: {missing}"
        lever = solve_lever(config, mode, stats)
        weights, probs = write_weights(config, mode, payouts, criteria)
        report = distribution_report(config, mode, payouts, weights, probs, stats)
        reports[mode] = report
        calibration["modes"][mode] = report["calibrated"]
        with open(os.path.join(report_dir, f"stratum_report_{mode}.json"), "w", encoding="UTF-8") as f:
            json.dump(report, f, indent=2)
        mw = f"1/{report['max_win_one_in']:,.0f}" if report["max_win_one_in"] else "never"
        print(
            f"[{mode}] lever={lever:.6f} RTP={report['rtp']:.4%} "
            f"(95% CI {report['rtp_95ci'][0]:.3%}..{report['rtp_95ci'][1]:.3%}) "
            f"hit={report['hit_frequency']:.3f} sd={report['std_dev_per_cost']:.2f} maxwin={mw}"
        )
    with open(CALIBRATION_FILE, "w", encoding="UTF-8") as f:
        json.dump(calibration, f, indent=2)
    return reports


if __name__ == "__main__":
    calibrate(sys.argv[1:] or None)
