"""SNOWGLOBE -- The Keeper's Wish: game configuration (Stake Engine Math SDK).

5 x 5 grid, 3,125 ways, tumbles, the Snowfall multiplier and free spins.
Every number that shapes the math lives here. `mode_params[...]["p_fs"]` (base mode) and
`mode_params["bonus"]["tier_mix"]` (bonus buy) are calibration levers: calibrate.py solves
them after simulation so each bet mode lands on the target RTP. They are written to
calibration.json and read back here.
"""

import json
import os

from src.config.betmode import BetMode
from src.config.config import Config
from src.config.distributions import Distribution

ROWS = 5
REELS = 5

# Snowfall multiplier ladders. The orb steps up one rung after every tumble.
# Base game: resets every paid spin and tops out at 10x.
BASE_LADDER = [1, 2, 3, 5, 8, 10]
# Free spins: never resets during the feature and climbs further, so 10,000x is reachable.
FS_LADDER = [1, 2, 3, 5, 8, 10, 15, 20, 25, 30, 40, 50, 75, 100]

# Book strata (criteria). Each book belongs to exactly one stratum; calibrate.py weights
# books by P(stratum) / N(books in stratum).
BASE_STRATA = ["base", "fs3", "fs4", "fs5", "wincap"]
BONUS_STRATA = ["buy3", "buy4", "buy5", "wincap"]
STRATA = {"base": BASE_STRATA, "bonus": BONUS_STRATA}

# Share of simulated books per stratum (sampling allocation only -- NOT probabilities).
SIM_ALLOCATION = {
    "base": {"base": 0.6997, "fs3": 0.15, "fs4": 0.10, "fs5": 0.05, "wincap": 0.0003},
    "bonus": {"buy3": 0.3997, "buy4": 0.35, "buy5": 0.25, "wincap": 0.0003},
}
# The 10,000x max win stratum. Its books are free-spin features played on the FRWCAP strip
# (dense Glass Wilds) and kept only if they end on the 10,000x cap -- the same pattern as the
# SDK sample games (force_wincap + a dedicated wincap reel). Its probability per paid round is
# fixed here and reported; calibration then balances the rest of the mode around it.
P_WINCAP = {"base": 1 / 8_000_000, "bonus": 1 / 100_000}
# Bought features: share that starts with 5 Snow Globes (fixed); the 3 / 4 split is calibrated.
BUY_Q5 = 0.05
WINCAP_SCATTERS = {4: 1, 5: 1}
# Number of Snow Globes forced onto the first reveal for each feature stratum.
FORCED_SCATTERS = {"fs3": 3, "fs4": 4, "fs5": 5, "buy3": 3, "buy4": 4, "buy5": 5}

CALIBRATION_FILE = os.path.join(os.path.dirname(os.path.realpath(__file__)), "calibration.json")


class GameConfig(Config):
    """SNOWGLOBE configuration."""

    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self):
        super().__init__()
        self.game_id = "snowglobe"
        self.provider_name = "snowglobe_studio"
        self.provider_number = 0
        self.game_name = "SNOWGLOBE: The Keeper's Wish"
        self.working_name = "SNOWGLOBE: The Keeper's Wish"
        self.wincap = 10000
        self.win_type = "ways"
        self.rtp = 0.962  # design target; the realised RTP is read from the lookup tables
        self.construct_paths()

        # ---------------------------------------------------------------- grid
        self.num_reels = REELS
        self.num_rows = [ROWS] * REELS  # 5 x 5 = 3,125 ways

        # ---------------------------------------------------------------- paytable (x bet, per way)
        # All values are multiples of 0.1, so every payout is a whole number of 10-cent steps.
        pays = {
            "H1": (0.3, 0.8, 3.0),  # Clockwork Robin
            "H2": (0.3, 0.6, 2.0),  # Brass Winding Key
            "H3": (0.2, 0.5, 1.5),  # Music Box
            "H4": (0.2, 0.4, 1.0),  # Tiny Lighthouse
            "H5": (0.1, 0.3, 0.8),  # Glass Sleigh-Bell
            "L1": (0.1, 0.2, 0.4),  # Ruby Marble
            "L2": (0.1, 0.2, 0.4),  # Emerald Marble
            "L3": (0.1, 0.1, 0.3),  # Sapphire Marble
            "L4": (0.1, 0.1, 0.3),  # Amber Marble
        }
        self.paytable = {}
        for sym, values in pays.items():
            for kind, value in zip((3, 4, 5), values):
                self.paytable[(kind, sym)] = value

        self.include_padding = True
        self.special_symbols = {"wild": ["W"], "scatter": ["S"], "multiplier": []}
        self.freespin_triggers = {
            self.basegame_type: {3: 10, 4: 12, 5: 15},
            self.freegame_type: {3: 5, 4: 5, 5: 5},
        }
        self.anticipation_triggers = {self.basegame_type: 2, self.freegame_type: 2}
        self.max_free_spins = 50  # hard limit on the number of free spins in one feature
        self.base_ladder = list(BASE_LADDER)
        self.fs_ladder = list(FS_LADDER)

        # ---------------------------------------------------------------- reels
        self.reels = {}
        for r in ("BR0", "FR0", "FRWCAP"):
            self.reels[r] = self.read_reels_csv(os.path.join(self.reels_path, f"{r}.csv"))

        # ---------------------------------------------------------------- bet modes
        self.mode_params = {
            "base": {
                "cost": 1.0,
                "p_fs": 1 / 200,  # calibrated
                "tier_mix": {"3": 0.85, "4": 0.12, "5": 0.03},  # split of free-spin triggers
            },
            "bonus": {
                "cost": 100.0,
                "tier_mix": {"3": 0.80, "4": 0.15, "5": BUY_Q5},  # calibrated (3 vs 4; 5 fixed)
            },
        }
        self.load_calibration()

        reel_weights = {self.basegame_type: {"BR0": 1}, self.freegame_type: {"FR0": 1}}

        def dist(criteria, mode):
            if criteria == "wincap":
                return Distribution(
                    criteria="wincap",
                    quota=SIM_ALLOCATION[mode]["wincap"],
                    win_criteria=self.wincap,
                    conditions={
                        "reel_weights": {self.basegame_type: {"BR0": 1}, self.freegame_type: {"FRWCAP": 1}},
                        "force_wincap": True,
                        "force_freegame": True,
                        "scatter_triggers": dict(WINCAP_SCATTERS),
                    },
                )
            forced = FORCED_SCATTERS.get(criteria)
            return Distribution(
                criteria=criteria,
                quota=SIM_ALLOCATION[mode][criteria],
                conditions={
                    "reel_weights": reel_weights,
                    "force_wincap": False,
                    "force_freegame": forced is not None,
                    "scatter_triggers": {forced: 1} if forced else {},
                },
            )

        self.bet_modes = [
            BetMode(
                name="base",
                cost=1.0,
                rtp=self.rtp,
                max_win=self.wincap,
                auto_close_disabled=False,
                is_feature=True,
                is_buybonus=False,
                distributions=[dist(c, "base") for c in BASE_STRATA],
            ),
            BetMode(
                name="bonus",
                cost=100.0,
                rtp=self.rtp,
                max_win=self.wincap,
                auto_close_disabled=False,
                is_feature=False,
                is_buybonus=True,
                distributions=[dist(c, "bonus") for c in BONUS_STRATA],
            ),
        ]

    # -------------------------------------------------------------------- helpers
    def load_calibration(self):
        """Apply calibrated levers (written by calibrate.py) if present."""
        if os.path.exists(CALIBRATION_FILE):
            with open(CALIBRATION_FILE, "r", encoding="UTF-8") as f:
                cal = json.load(f)
            for mode, values in cal.get("modes", {}).items():
                if mode in self.mode_params:
                    for key in ("p_fs", "tier_mix"):
                        if key in values:
                            self.mode_params[mode][key] = values[key]

    def stratum_probabilities(self, mode: str) -> dict:
        """Probability of each book stratum for a bet mode (used for the lookup weights)."""
        params = self.mode_params[mode]
        mix = params["tier_mix"]
        cap = P_WINCAP[mode]
        if mode == "base":
            p = params["p_fs"]
            probs = {"base": 1.0 - p - cap, "fs3": p * mix["3"], "fs4": p * mix["4"], "fs5": p * mix["5"]}
        else:
            probs = {k: (1.0 - cap) * mix[t] for k, t in (("buy3", "3"), ("buy4", "4"), ("buy5", "5"))}
        probs["wincap"] = cap
        assert abs(sum(probs.values()) - 1.0) < 1e-12
        return probs
