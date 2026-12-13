"""Render the simulation / verification results as a Markdown math report."""

import json
import os

NAMES = {
    "base": "Base round, no free spins",
    "fs3": "Free spins from 3 Snow Globes",
    "fs4": "Free spins from 4 Snow Globes",
    "fs5": "Free spins from 5 Snow Globes",
    "buy3": "Bought feature, 3 Snow Globes",
    "buy4": "Bought feature, 4 Snow Globes",
    "buy5": "Bought feature, 5 Snow Globes",
    "wincap": "Max win 10,000x (free spins on the FRWCAP strip)",
}


def pct(x):
    return f"{x * 100:.4f}%"


def one_in(p):
    return f"1 in {1 / p:,.0f}" if p > 0 else "never"


def write_reports(config):
    rep_dir = os.path.join(config.library_path, "reports")
    stats_path = os.path.join(config.library_path, "stats_summary.json")
    sdk_stats = json.load(open(stats_path)) if os.path.exists(stats_path) else {}
    lines = ["# SNOWGLOBE: The Keeper's Wish -- Math Report", ""]
    lines.append(
        "All figures are computed from the published, weighted lookup tables "
        "(`library/publish_files/lookUpTable_<mode>_0.csv`), which is exactly what the RGS samples. "
        "The confidence interval is the sampling error of the per-stratum mean payouts used to build the weights."
    )
    lines += ["", "| Mode | Cost | RTP (lookup table) | 95% CI (model) | Hit freq | Std dev / cost | Max win (10,000x) | Books |",
              "|---|---:|---:|---|---:|---:|---:|---:|"]
    reports = {}
    for bm in config.bet_modes:
        mode = bm.get_name()
        path = os.path.join(rep_dir, f"stratum_report_{mode}.json")
        if not os.path.exists(path):
            continue
        r = json.load(open(path))
        reports[mode] = r
        lines.append(
            f"| {mode} | {r['cost']:g}x | {pct(r['rtp'])} | {pct(r['rtp_95ci'][0])} - {pct(r['rtp_95ci'][1])} | "
            f"{one_in(r['hit_frequency'])} | {r['std_dev_per_cost']:.2f} | {one_in(r['max_win_probability'])} | {r['books']:,} |"
        )
    for mode, r in reports.items():
        lines += ["", f"## Mode `{mode}` (cost {r['cost']:g}x)", ""]
        cal = r["calibrated"]
        if "p_fs" in cal:
            lines.append(f"Free spins trigger: 1 in {1 / cal['p_fs']:,.1f} paid spins.")
        mix = cal["tier_mix"]
        lines.append(f"Snow Globe split of features: 3 = {mix['3']:.2%}, 4 = {mix['4']:.2%}, 5 = {mix['5']:.2%}.")
        lines += ["", "| Stratum | Probability | Books | Mean payout | Std dev | Hit | Max | Max-win books | RTP contribution |",
                  "|---|---:|---:|---:|---:|---:|---:|---:|---:|"]
        for c, p in r["stratum_probabilities"].items():
            s = r["stratum_statistics"][c]
            lines.append(
                f"| {NAMES.get(c, c)} | {one_in(p)} | {s['n']:,} | {s['mean']:.2f}x | {s['sd']:.2f} | {s['hit']:.3f} | "
                f"{s['max']:,.1f}x | {s['maxwin_books']} | {pct(r['rtp_contribution_by_stratum'][c])} |"
            )
        lines += ["", "Payout distribution (probability per round):", "", "| Payout | Probability |", "|---|---:|"]
        for d in r["payout_distribution"]:
            lines.append(f"| {d['range']} | {d['probability']:.8f} |")
        if mode in sdk_stats:
            s = sdk_stats[mode]
            lines += ["", "SDK `rgs_verification` statistics:", ""]
            for key in ("rtp", "std", "non_zero_hr", "prob_nil", "hr_max", "m2m", "prob5k", "prob10k", "cvar", "norm_etl10k", "num_events"):
                if key in s:
                    lines.append(f"- {key}: {s[key]}")
    out = os.path.join(rep_dir, "math_report.md")
    with open(out, "w", encoding="UTF-8") as f:
        f.write("\n".join(lines) + "\n")
    print(f"Wrote {out}")
