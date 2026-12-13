"""Generate SNOWGLOBE reel strips (CSV, one column per reel) deterministically.

Rules the math relies on:
  * Glass Wilds ("W") never sit on reel 1. Ways start from reel-1 symbols, so a reel-1
    Wild could never pay; the game rules say Wilds land on reels 2-5.
  * Snow Globes ("S") are spaced >= ROWS apart cyclically, so a 5-row window holds at most
    one Snow Globe per reel. The SDK's forced-scatter board draw depends on this.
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
BASE = {"H1": 3, "H2": 4, "H3": 5, "H4": 6, "H5": 7, "L1": 10, "L2": 10, "L3": 11, "L4": 11}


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

# Free-spin strips carry fewer distinct symbols per reel, so wins and tumble chains are
# more frequent there: that is what lets the Snowfall orb climb during the feature.
PROFILE_FS = [
    drop(BASE, ["L4"]),
    drop(BASE, ["L1", "L4", "H4"]),
    drop(BASE, ["L2", "L4", "H5"]),
    drop(BASE, ["L3", "L1", "H3"]),
    drop(BASE, ["L4", "L2", "H2"]),
]

STRIP_SETS = {
    # Base game: Snow Globes on every reel, Glass Wilds on reels 2-5.
    "BR0": {"S": [2, 2, 2, 2, 2], "W": [0, 1, 1, 1, 1], "stack": [2, 3, 4], "profile": PROFILE},
    # Free spins: leaner symbol mix, more Glass Wilds, Snow Globes for retriggers.
    "FR0": {"S": [1, 1, 1, 1, 1], "W": [0, 5, 5, 5, 5], "stack": [2, 3, 4], "profile": PROFILE_FS},
    # Max-win stratum only (see game_config.py): dense Glass Wilds so the orb climbs fast.
    "FRWCAP": {"S": [1, 1, 1, 1, 1], "W": [0, 14, 14, 14, 14], "stack": [3, 4, 5], "profile": PROFILE_FS},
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
    free = [i for i in range(LENGTH) if i not in special]
    for i in rng.sample(free, n_wild):
        reel[i] = "W"
    return reel


def main():
    out_dir = os.path.join(os.path.dirname(os.path.realpath(__file__)), "reels")
    os.makedirs(out_dir, exist_ok=True)
    for idx, (name, spec) in enumerate(STRIP_SETS.items()):
        rng = random.Random(20261213 + idx)
        reels = [build_reel(spec["S"][r], spec["W"][r], spec["profile"][r], spec["stack"], rng) for r in range(REELS)]
        with open(os.path.join(out_dir, f"{name}.csv"), "w", encoding="UTF-8") as f:
            for i in range(LENGTH):
                f.write(",".join(reels[r][i] for r in range(REELS)) + "\n")
        print(f"wrote {name}.csv")


if __name__ == "__main__":
    main()
