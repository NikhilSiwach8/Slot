"""Exact stratified lookup weights for WINTERLIGHTS.

Why this replaces the SDK's Rust optimizer for this game
---------------------------------------------------------
The SDK optimizer re-weights books by win range to hit an RTP. That would silently change
the conditional frequency of feature outcomes -- e.g. the Mystery Bonus split, which the
specification fixes at 40% / 40% / 10% / 10%. WINTERLIGHTS instead derives every weight
from probabilities that are known exactly:

    weight(book) = P(stratum of book) / N(books simulated in that stratum)

P(stratum) comes from the reel strips analytically (Scatter patterns) and from the trigger
probabilities in game_config.py. Books inside a stratum are i.i.d. draws from the exact
conditional distribution (see game_calculations.py), so the weighted lookup table IS the
game's outcome distribution, with sampling error only in the per-stratum mean payouts.

The one free lever per bet mode is `p_mini` (Mini Feature trigger probability). RTP is
linear in it, so it is solved in closed form to land on TARGET_RTP. The solved value is
written to calibration.json and becomes part of the game configuration. Book contents
never depend on p_mini, so no re-simulation is needed.

Outputs (per mode): library/publish_files/lookUpTable_<mode>_0.csv (weights used by the
RGS), calibration.json, library/reports/stratum_report_<mode>.json.
"""

import csv
import json
import math
import os
import sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from game_config import GameConfig, STRATA, CALIBRATION_FILE  # noqa: E402

TARGET_RTP = 0.9620  # inside Stake's 96.0%-96.7% submission window, with margin above 96.00%
TOTAL_WEIGHT = 10**15  # integer weights; sum stays far below uint64 max
P_MINI_BOUNDS = (1 / 1000, 1 / 10)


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


def stratum_stats(payouts, criteria, wincap_cents):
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
            "min": min(pays),
            "maxwin_share": sum(p * 100 >= wincap_cents for p in pays) / n,
        }
    return stats


def solve_p_mini(config, mode, stats):
    """RTP is linear in p_mini; solve for TARGET_RTP."""
    params = config.mode_params[mode]
    cost = params["cost"]

    def rtp_for(p):
        params["p_mini"] = p
        probs = config.stratum_probabilities(mode)
        return sum(probs[c] * stats[c]["mean"] for c in STRATA) / cost

    r0, r1 = rtp_for(0.0), rtp_for(1e-3)
    slope = (r1 - r0) / 1e-3
    p = (TARGET_RTP - r0) / slope
    if not (P_MINI_BOUNDS[0] <= p <= P_MINI_BOUNDS[1]):
        raise RuntimeError(
            f"[{mode}] calibrated p_mini={p:.6f} outside {P_MINI_BOUNDS}; "
            f"RTP without Mini = {r0:.4%}. Re-balance reels/paytable before publishing."
        )
    params["p_mini"] = p
    return p


def write_weights(config, mode, payouts, criteria, stats):
    probs = config.stratum_probabilities(mode)
    out_path = os.path.join(config.publish_path, f"lookUpTable_{mode}_0.csv")
    # Integer weights whose per-stratum sums are exact: each stratum receives
    # round(P(stratum) * TOTAL_WEIGHT), split as evenly as integers allow (largest remainder,
    # deterministic by book id). This keeps e.g. the 40/40/10/10 Mystery split exact.
    weights = {}
    members = {}
    for book_id in sorted(payouts):
        members.setdefault(criteria[book_id], []).append(book_id)
    for c, ids in members.items():
        target = round(probs[c] * TOTAL_WEIGHT)
        base, extra = divmod(target, len(ids))
        if base < 1:
            raise ValueError(f"stratum {c}: weight below 1 per book; raise TOTAL_WEIGHT")
        for k, book_id in enumerate(ids):
            weights[book_id] = base + (1 if k < extra else 0)
    with open(out_path, "w", encoding="UTF-8") as f:
        for book_id in sorted(payouts):
            f.write(f"{book_id},{weights[book_id]},{payouts[book_id]}\n")
    return weights, probs


def distribution_report(config, mode, payouts, criteria, weights, probs, stats):
    cost = config.mode_params[mode]["cost"]
    tot_w = sum(weights.values())
    pays = [(payouts[i] / 100.0, weights[i] / tot_w) for i in payouts]
    rtp = sum(p * w for p, w in pays) / cost
    mean = sum(p * w for p, w in pays)
    var = sum(w * (p - mean) ** 2 for p, w in pays)
    hit = sum(w for p, w in pays if p > 0)
    p_max = sum(w for p, w in pays if p >= config.wincap)
    # Stratified standard error of the RTP estimate (sampling error of per-stratum means)
    se = math.sqrt(sum((probs[c] ** 2) * (stats[c]["sd"] ** 2) / stats[c]["n"] for c in STRATA)) / cost
    edges = [0.1, 1, 2, 5, 10, 20, 50, 100, 250, 500, 1000, 2500, 5000, 10000]
    dist = [{"range": "0x", "probability": sum(w for p, w in pays if p == 0)}]
    for lo, hi in zip(edges[:-1], edges[1:]):
        dist.append({"range": f"[{lo:g}x, {hi:g}x)", "probability": sum(w for p, w in pays if lo <= p < hi)})
    dist.append({"range": f"{config.wincap:g}x (max win)", "probability": sum(w for p, w in pays if p >= config.wincap)})
    contributions = {c: probs[c] * stats[c]["mean"] / cost for c in STRATA}
    feature_freq = {
        "mini_feature": probs["mini"],
        "mega_feature": probs["mega"],
        "mega_feature_any": probs["mega"]
        + (probs["mystery_reserved"] if config.mystery["reserved_award"] == "mega" else 0),
        "solstice_vault_scatter": probs["vault"],
        "eternal_solstice_scatter": probs["eternal"],
        "forbidden_star_scatter": probs["forbidden"],
        "mystery_bonus": sum(probs[c] for c in STRATA if c.startswith("mystery")),
        "forbidden_star_any": probs["forbidden"] + probs["mystery_hidden"]
        + (probs["mystery_reserved"] if config.mystery["reserved_award"] == "forbidden" else 0),
        "eternal_solstice_any": probs["eternal"] + probs["mystery_super"]
        + (probs["mystery_reserved"] if config.mystery["reserved_award"] == "eternal" else 0),
    }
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
        "rtp_contribution_by_stratum": contributions,
        "feature_frequency": feature_freq,
        "stratum_statistics": stats,
        "payout_distribution": dist,
        "calibrated": {k: config.mode_params[mode][k] for k in ("p_mini", "p_mega", "p_mystery")},
    }


def calibrate(modes=None):
    config = GameConfig()
    modes = modes or [bm.get_name() for bm in config.bet_modes]
    report_dir = os.path.join(config.library_path, "reports")
    os.makedirs(report_dir, exist_ok=True)
    calibration = {"target_rtp": TARGET_RTP, "modes": {}}
    reports = {}
    for mode in modes:
        payouts, criteria = read_mode_books(config, mode)
        stats = stratum_stats(payouts, criteria, config.wincap * 100)
        missing = [c for c in STRATA if c not in stats]
        assert not missing, f"[{mode}] strata without books: {missing}"
        p_mini = solve_p_mini(config, mode, stats)
        weights, probs = write_weights(config, mode, payouts, criteria, stats)
        report = distribution_report(config, mode, payouts, criteria, weights, probs, stats)
        reports[mode] = report
        calibration["modes"][mode] = report["calibrated"]
        with open(os.path.join(report_dir, f"stratum_report_{mode}.json"), "w", encoding="UTF-8") as f:
            json.dump(report, f, indent=2)
        print(
            f"[{mode}] p_mini=1/{1/p_mini:.1f}  RTP={report['rtp']:.4%} "
            f"(95% CI {report['rtp_95ci'][0]:.3%}..{report['rtp_95ci'][1]:.3%})  "
            f"hit={report['hit_frequency']:.3f}  sd={report['std_dev_per_cost']:.2f}  "
            f"maxwin=1/{report['max_win_one_in']:,.0f}"
        )
    with open(CALIBRATION_FILE, "w", encoding="UTF-8") as f:
        json.dump(calibration, f, indent=2)
    return reports


if __name__ == "__main__":
    calibrate(sys.argv[1:] or None)
