"""Dev harness: run rounds in memory per stratum and estimate mode RTP (no files written)."""
import os, sys, time, statistics, random
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from game_config import GameConfig, STRATA
from gamestate import GameState
from src.wins.win_manager import WinManager

def run(mode, n_per, strata=STRATA, seed0=0):
    cfg = GameConfig(); gs = GameState(cfg)
    gs.betmode = mode
    gs.win_manager = WinManager(cfg.basegame_type, cfg.freegame_type, cfg.wincap)
    probs = cfg.stratum_probabilities(mode)
    out = {}
    for c in strata:
        gs.criteria = c
        n = n_per if isinstance(n_per, int) else n_per[c]
        pays = []
        for i in range(n):
            gs.library, gs._library_lines, gs.recorded_events, gs._payout_ints = {}, [], {}, []
            gs.run_spin(seed0 + i)
            pays.append(gs.final_win)
        m = statistics.fmean(pays); sd = statistics.pstdev(pays)
        out[c] = (m, sd, max(pays), min(pays), sum(p >= cfg.wincap for p in pays), n)
    cost = cfg.mode_params[mode]["cost"]
    rtp = sum(probs[c] * out[c][0] for c in strata) / cost if set(strata) == set(STRATA) else None
    return out, probs, rtp, cost

if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "base"
    n = int(sys.argv[2]) if len(sys.argv) > 2 else 300
    t = time.time()
    out, probs, rtp, cost = run(mode, n)
    for c,(m,sd,mx,mn,caps,k) in out.items():
        print(f"{c:17s} P=1/{1/probs[c]:>12,.1f} mean={m:9.2f} sd={sd:9.2f} max={mx:8.1f} min={mn:7.1f} caps={caps} contrib={probs[c]*m/cost*100:6.2f}%")
    print(f"mode={mode} RTP~{rtp*100:.2f}%  ({time.time()-t:.1f}s)")
