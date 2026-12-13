"""Generate SNOWGLOBE reel strips (CSV, one column per reel) deterministically.

Rules the math relies on:
  * Glass Wilds ("W") never sit on reel 1. Ways start from reel-1 symbols, so a reel-1
    Wild could never pay; the game rules say Wilds land on reels 2-5.
  * Snow Globes ("S") are spaced >= ROWS apart cyclically, so a 5-row window holds at most
    one Snow Globe per reel. The SDK's forced-scatter board draw depends on this.
  * Snow Globes and Glass Wilds are spaced evenly along each reel (not dropped at random), so
    the feature strength comes from the design rather than from lucky clumps of Wilds.
  * Paying symbols are laid out in stacks. On a 5 x 5 ways grid, stacking is what keeps the
    hit rate and the length of tumble chains under control.
  * Every strip in a set has the same length (SDK CSV format).

Run:  python make_reels.py   (rewrites reels/*.csv)
"""

import os
import random

ROWS = 5
REELS = 5
LENGTH = 100

# Relative symbol weights on the strips (before stacking).
BASE = {"H1": 3, "H2": 4, "H3": 5, "H4": 6, "H5": 7, "L1": 15, "L2": 14, "L3": 15, "L4": 14}


def drop(profile, symbols):
    return {k: v for k, v in profile.items() if k not in symbols}


# Each reel leaves out a different symbol, so long ways are rarer than on uniform strips.
PROFILE = [
    BASE,
    drop(BASE, ["L1", "H4"]),
    drop(BASE, ["L2", "H5"]),
    drop(BASE, ["L3", "H3"]),
    drop(BASE, ["L4", "H2"]),
]

# Free-spin strips are mostly marbles, with fewer marble colours per reel. Cheap marble wins
# tumble often and push the Snowfall orb up; the rarer high symbols then land on a big
# multiplier. That is where the feature's long tail comes from.
FS = {"H1": 2, "H2": 2, "H3": 3, "H4": 3, "H5": 4, "L1": 14, "L2": 14, "L3": 14, "L4": 14}
PROFILE_FS = [
    drop(FS, ["L4"]),
    drop(FS, ["L1", "L4"]),
    drop(FS, ["L2", "L4"]),
    drop(FS, ["L3", "L1"]),
    drop(FS, ["L4", "L2"]),
]

STRIP_SETS = {
    # Base game: Snow Globes on every reel, Glass Wilds on reels 2-5.
    "BR0": {"S": [2, 2, 2, 2, 2], "W": [0, 1, 1, 1, 1], "stack": [2, 2, 3], "profile": PROFILE, "seed": 20261213},
    # Free spins: leaner symbol mix, more Glass Wilds, Snow Globes for retriggers.
    "FR0": {"S": [1, 1, 1, 1, 1], "W": [0, 2, 3, 2, 3], "stack": [1, 2, 3], "profile": PROFILE_FS, "seed": 20261218},
    # Max-win stratum only (see game_config.py): dense Glass Wilds so the orb climbs fast.
    "FRWCAP": {"S": [1, 1, 1, 1, 1], "W": [0, 10, 10, 10, 10], "stack": [1, 2, 3], "profile": PROFILE_FS, "seed": 20261219},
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
        assert gap >= ROWS, "Snow Globes too dense to keep one per window"
        offset = rng.randrange(gap)
        for k in range(n_scatter):
            i = (offset + k * gap) % LENGTH
            reel[i] = "S"
            special.add(i)
    if n_wild:
        gap = LENGTH / n_wild
        offset = rng.uniform(0, gap)
        for k in range(n_wild):
            i = int(offset + k * gap) % LENGTH
            while i in special:
                i = (i + 1) % LENGTH
            reel[i] = "W"
            special.add(i)
    return reel


def main():
    out_dir = os.path.join(os.path.dirname(os.path.realpath(__file__)), "reels")
    os.makedirs(out_dir, exist_ok=True)
    for name, spec in STRIP_SETS.items():
        rng = random.Random(spec["seed"])
        reels = [build_reel(spec["S"][r], spec["W"][r], spec["profile"][r], spec["stack"], rng) for r in range(REELS)]
        with open(os.path.join(out_dir, f"{name}.csv"), "w", encoding="UTF-8") as f:
            for i in range(LENGTH):
                f.write(",".join(reels[r][i] for r in range(REELS)) + "\n")
        print(f"wrote {name}.csv")


if __name__ == "__main__":
    main()
