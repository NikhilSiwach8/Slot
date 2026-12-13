"""Quick in-memory exploration of stratum payouts (tuning aid; not part of publishing).

Usage (from the math-sdk root): env/bin/python games/snowglobe/explore.py [n_per_stratum]
"""

import os
import statistics
import sys
import time

HERE = os.path.dirname(os.path.realpath(__file__))
sys.path.insert(0, HERE)

from game_config import GameConfig, STRATA  # noqa: E402
from gamestate import GameState  # noqa: E402
from src.wins.win_manager import WinManager  # noqa: E402


def run(mode, criteria, n, seed0=0):
    config = GameConfig()
    gs = GameState(config)
    gs.betmode = mode
    gs.criteria = criteria
    pays = []
    for i in range(n):
        gs.win_manager = WinManager(config.basegame_type, config.freegame_type, config.wincap)
        gs.run_spin(seed0 + i)
        pays.append(gs.final_win)
    return pays


if __name__ == "__main__":
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 2000
    for mode, strata in STRATA.items():
        for c in strata:
            t = time.time()
            m = n * (10 if c == "base" else 1)
            p = run(mode, c, m)
            print(
                f"{mode:5s} {c:5s} n={m:6d} mean={statistics.fmean(p):8.3f} sd={statistics.pstdev(p):8.2f} "
                f"hit={sum(x > 0 for x in p) / m:.3f} max={max(p):9.1f} cap={sum(x >= 10000 for x in p)} "
                f"({time.time() - t:.1f}s)"
            )
