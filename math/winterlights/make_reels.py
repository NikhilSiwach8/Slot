"""Generate WINTERLIGHTS reel strips (CSV, one column per reel) deterministically.

Rules enforced here (the math relies on them):
  * Wild symbols ("W") never appear on reel 1 (index 0). The SDK Ways evaluator only
    starts ways from reel-1 symbols, so a reel-1 Wild could never pay.
  * Scatters ("S") are spaced >= ROWS apart cyclically, so a 5-row window shows at most one
    Scatter per reel. This makes P(window contains S) = ROWS * nS / L exactly, which the
    stratified weighting in calibrate.py depends on.
  * Every strip set has the same length on all reels (SDK CSV format requirement).

Paying symbols are laid out in stacks (runs of 1-3 identical symbols) and some reels omit
a symbol entirely. On a 6 x 5 ways grid this is what keeps hit rate and the frequency of
6-of-a-kind under control; it raises volatility rather than RTP.

Run:  python make_reels.py   (rewrites reels/*.csv and prints scatter statistics)
"""

import os
import random
from itertools import product

ROWS = 4
LENGTH = 120

BASE = {"H1": 4, "H2": 5, "H3": 6, "H4": 7, "H5": 8, "L1": 12, "L2": 12, "L3": 13}


def drop(profile, symbols):
    return {k: v for k, v in profile.items() if k not in symbols}


# Per-reel paying-symbol profiles: each reel omits a different symbol so long ways are rarer.
PROFILE_STD = [BASE, drop(BASE, ["L1"]), drop(BASE, ["L2"]), drop(BASE, ["L3"]), drop(BASE, ["H5", "L1"]), drop(BASE, ["L2"])]
# Feature / respin backdrop: harsher gaps so repeated evaluations stay affordable.
PROFILE_HARSH = [
    BASE,
    drop(BASE, ["L1", "H4", "H2"]),
    drop(BASE, ["L2", "H5", "H1"]),
    drop(BASE, ["L3", "H3", "L1"]),
    drop(BASE, ["H5", "L1", "H2"]),
    drop(BASE, ["L2", "H2", "L3"]),
]
PROFILE_LEAN = [
    BASE,
    drop(BASE, ["L1", "H4"]),
    drop(BASE, ["L2", "H5"]),
    drop(BASE, ["L3", "H3"]),
    drop(BASE, ["H5", "L1"]),
    drop(BASE, ["L2", "H2"]),
]

# Strip sets: Scatters and Wilds per reel (reel 1 first), symbol profile and stack sizes.
STRIP_SETS = {
    # Base game (bet mode "base")
    "BR0": {"S": [2, 2, 3, 3, 2, 1], "W": [0, 1, 0, 1, 0, 1], "profile": PROFILE_STD, "stack": [1, 2, 3]},
    # Ante: extra Scatters on reels 2 and 5 only (not a uniform uplift of all specials)
    "BRA": {"S": [2, 3, 3, 3, 3, 1], "W": [0, 1, 0, 1, 0, 1], "profile": PROFILE_STD, "stack": [1, 2, 3]},
    # Super Ante: denser Winter Wilds, base Scatter layout
    "BRS": {"S": [2, 2, 3, 3, 2, 1], "W": [0, 1, 1, 1, 0, 1], "profile": PROFILE_STD, "stack": [1, 2, 3]},
    # Midnight Current respins (no Scatters, no new Wilds: the Current is carried by the landed Wilds)
    "RS0": {"S": [0, 0, 0, 0, 0, 0], "W": [0, 0, 0, 0, 0, 0], "profile": PROFILE_HARSH, "stack": [2, 3, 4]},
    # Mini / Mega feature spin backdrop (Wilds are placed by the feature, not the strips)
    "FF0": {"S": [0, 0, 0, 0, 0, 0], "W": [0, 0, 0, 0, 0, 0], "profile": PROFILE_LEAN, "stack": [1, 2, 3]},
    # Solstice Vault free spins
    "FV0": {"S": [2, 2, 2, 2, 2, 2], "W": [0, 2, 2, 2, 2, 2], "profile": PROFILE_LEAN, "stack": [1, 2, 3]},
    # Eternal Solstice free spins
    "FE0": {"S": [2, 2, 2, 2, 2, 2], "W": [0, 2, 2, 2, 2, 2], "profile": PROFILE_LEAN, "stack": [1, 2, 3]},
    # Forbidden Star free spins (no retriggers)
    "FS0": {"S": [0, 0, 0, 0, 0, 0], "W": [0, 2, 2, 2, 2, 2], "profile": PROFILE_LEAN, "stack": [1, 2, 3]},
}


def stacked_sequence(rng, length, profile, stack):
    syms = list(profile)
    weights = [profile[s] for s in syms]
    out, prev = [], None
    while len(out) < length:
        s = rng.choices(syms, weights)[0]
        if s == prev:
            continue
        out += [s] * rng.choice(stack)
        prev = s
    return out[:length]


def build_reel(n_scatter, n_wild, profile, stack, rng):
    reel = stacked_sequence(rng, LENGTH, profile, stack)
    special = set()
    if n_scatter:
        gap = LENGTH // n_scatter
        assert gap >= ROWS, "Scatters too dense to keep one per window"
        offset = rng.randrange(gap)
        for k in range(n_scatter):
            i = (offset + k * gap) % LENGTH
            reel[i] = "S"
            special.add(i)
    free = [i for i in range(LENGTH) if i not in special]
    for i in rng.sample(free, n_wild):
        reel[i] = "W"
    return reel


def scatter_distribution(q):
    """Exact P(k Scatters visible) from per-reel window probabilities (Poisson-binomial)."""
    dist = [0.0] * (len(q) + 1)
    for mask in product([0, 1], repeat=len(q)):
        p = 1.0
        for hit, qr in zip(mask, q):
            p *= qr if hit else (1 - qr)
        dist[sum(mask)] += p
    return dist


def main():
    out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "reels")
    os.makedirs(out_dir, exist_ok=True)
    for idx, (name, spec) in enumerate(STRIP_SETS.items()):
        rng = random.Random(20261211 + idx)
        reels = [build_reel(spec["S"][r], spec["W"][r], spec["profile"][r], spec["stack"], rng) for r in range(6)]
        with open(os.path.join(out_dir, f"{name}.csv"), "w", encoding="UTF-8") as f:
            for i in range(LENGTH):
                f.write(",".join(reels[r][i] for r in range(6)) + "\n")
        q = [ROWS * spec["S"][r] / LENGTH for r in range(6)]
        d = scatter_distribution(q)
        if any(spec["S"]):
            print(f"{name}: P(3S)=1/{1/d[3]:,.0f}  P(4S)=1/{1/d[4]:,.0f}  P(5+S)=1/{1/(d[5]+d[6]):,.0f}")
        else:
            print(f"{name}: no scatters")


if __name__ == "__main__":
    main()
