"""Render the simulation / verification results as a Markdown math report."""

import json
import os


def pct(x):
    return f"{x * 100:.4f}%"


def one_in(p):
    return f"1 in {1 / p:,.0f}" if p > 0 else "never"


NAMES = {
    "base": "Base round (no feature)",
    "mini": "Mini Feature Spins",
    "mega": "Mega Feature Spins",
    "vault": "Solstice Vault (3 Scatters)",
    "eternal": "Eternal Solstice (4 Scatters)",
    "forbidden": "Forbidden Star (5+ Scatters)",
    "mystery_none": "Mystery -> No Bonus",
    "mystery_super": "Mystery -> Eternal Solstice",
    "mystery_hidden": "Mystery -> Forbidden Star",
    "mystery_reserved": "Mystery -> Reserved outcome",
}


AWARD_NAMES = {"none": "No Bonus", "mini": "Mini Feature Spin", "mega": "Mega Feature Spin",
               "vault": "Solstice Vault", "eternal": "Eternal Solstice", "forbidden": "Forbidden Star"}


def name_of(c, config):
    if c == "mystery_reserved":
        return f"Mystery -> Reserved ({AWARD_NAMES[config.mystery['reserved_award']]})"
    return NAMES.get(c, c)


def write_reports(config):
    rep_dir = os.path.join(config.library_path, "reports")
    stats_path = os.path.join(config.library_path, "stats_summary.json")
    sdk_stats = json.load(open(stats_path)) if os.path.exists(stats_path) else {}
    lines = ["# WINTERLIGHTS: THE MIDNIGHT CURRENT -- Math Report", ""]
    lines.append(
        "All figures are computed from the published, weighted lookup tables "
        "(`library/publish_files/lookUpTable_<mode>_0.csv`). They are exactly what the RGS will "
        "sample. The confidence interval describes the sampling error of the per-stratum mean payouts "
        "used to build those weights."
    )
    lines.append("")
    lines.append("| Mode | Cost | RTP (lookup table) | 95% CI (model) | Hit freq | Std dev / cost | Max win (10,000x) | Books |")
    lines.append("|---|---:|---:|---|---:|---:|---:|---:|")
    reports = {}
    for bm in config.bet_modes:
        mode = bm.get_name()
        path = os.path.join(rep_dir, f"stratum_report_{mode}.json")
        if not os.path.exists(path):
            continue
        r = json.load(open(path))
        reports[mode] = r
        lines.append(
            f"| {mode} | {r['cost']}x | {pct(r['rtp'])} | {pct(r['rtp_95ci'][0])} - {pct(r['rtp_95ci'][1])} | "
            f"{one_in(r['hit_frequency'])} | {r['std_dev_per_cost']:.2f} | {one_in(r['max_win_probability'])} | {r['books']:,} |"
        )
    for mode, r in reports.items():
        lines += ["", f"## Mode `{mode}` (cost {r['cost']}x)", ""]
        lines.append(f"Calibrated trigger probabilities: Mini 1 in {1 / r['calibrated']['p_mini']:,.1f}, "
                     f"Mega 1 in {1 / r['calibrated']['p_mega']:,.0f}, Mystery 1 in {1 / r['calibrated']['p_mystery']:,.0f} "
                     "(random features are evaluated only on rounds with fewer than 3 Scatters).")
        lines += ["", "| Stratum | Probability | Books | Mean payout | Std dev | Hit | Max | Max-win share | RTP contribution |",
                  "|---|---:|---:|---:|---:|---:|---:|---:|---:|"]
        for c, p in r["stratum_probabilities"].items():
            s = r["stratum_statistics"][c]
            lines.append(
                f"| {name_of(c, config)} | {one_in(p)} | {s['n']:,} | {s['mean']:.2f}x | {s['sd']:.2f} | {s['hit']:.3f} | "
                f"{s['max']:,.1f}x | {s['maxwin_share']:.4f} | {pct(r['rtp_contribution_by_stratum'][c])} |"
            )
        lines += ["", "Feature frequencies:", ""]
        for k, v in r["feature_frequency"].items():
            lines.append(f"- {k.replace('_', ' ')}: {one_in(v)}")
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
