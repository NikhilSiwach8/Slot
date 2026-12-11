"""WINTERLIGHTS: THE MIDNIGHT CURRENT -- game configuration (Stake Engine Math SDK).

Every number that shapes the math lives here. Feature trigger probabilities in
`mode_params[...]["p_mini"]` are calibration levers: calibrate.py re-solves them after
simulation so each bet mode lands inside the Stake submission RTP window.
"""

import os
import json
from itertools import product

from src.config.config import Config
from src.config.distributions import Distribution
from src.config.betmode import BetMode

ROWS = 4
REELS = 6
WILD_SYMBOLS = ["W", "WF", "FM", "WE"]  # Aurora Wild, Frost Trail Wild, Frost Mark, Eternal Wild

# Stratum (book criteria) names. Each book belongs to exactly one stratum; calibrate.py
# weights books by the exact stratum probability divided by the number of books in it.
STRATA = [
    "base",
    "mini",
    "mega",
    "vault",
    "eternal",
    "forbidden",
    "mystery_none",
    "mystery_super",
    "mystery_hidden",
    "mystery_reserved",
]

# Share of simulated books per stratum (sampling allocation only -- NOT probabilities).
# Rare, high-variance strata are over-sampled so their mean payout is measured precisely.
SIM_ALLOCATION = {
    "base": 0.50,
    "mini": 0.08,
    "mega": 0.08,
    "vault": 0.12,
    "eternal": 0.08,
    "forbidden": 0.05,
    "mystery_none": 0.01,
    "mystery_super": 0.03,
    "mystery_hidden": 0.03,
    "mystery_reserved": 0.02,
}

CALIBRATION_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "calibration.json")


class GameConfig(Config):
    """WINTERLIGHTS configuration."""

    _instance = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self):
        super().__init__()
        self.game_id = "winterlights"
        self.provider_name = "winterlights_studio"
        self.provider_number = 0
        self.game_name = "WINTERLIGHTS: THE MIDNIGHT CURRENT"
        self.working_name = "WINTERLIGHTS: THE MIDNIGHT CURRENT"
        self.wincap = 10000
        self.win_type = "ways"
        self.rtp = 0.962  # design target used for configs; the realised RTP is read from the lookup tables
        self.construct_paths()

        # ---------------------------------------------------------------- grid
        self.num_reels = REELS
        self.num_rows = [ROWS] * REELS  # 6 x 4 = 4,096 ways
        self.min_wild_reel = 1  # Wilds only ever occupy reels 2-6 (index >= 1)

        # ---------------------------------------------------------------- paytable (x base bet, per way)
        # All values are multiples of 0.1 so every payout is an RGS-legal multiple of 10 cents.
        pays = {
            "H1": (0.3, 0.6, 1.5, 5.0),  # Aurora Star
            "H2": (0.2, 0.5, 1.0, 3.0),  # Frost Bell
            "H3": (0.2, 0.4, 0.8, 2.0),  # Evergreen Heart
            "H4": (0.1, 0.3, 0.6, 1.5),  # Solstice Bloom
            "H5": (0.1, 0.2, 0.5, 1.0),  # Glass Bauble
            "L1": (0.1, 0.1, 0.2, 0.5),  # Silver Snowflake
            "L2": (0.1, 0.1, 0.2, 0.4),  # Blue Ice Crystal
            "L3": (0.1, 0.1, 0.2, 0.3),  # Gift Seal
        }
        self.paytable = {}
        for sym, values in pays.items():
            for kind, value in zip((3, 4, 5, 6), values):
                self.paytable[(kind, sym)] = value

        self.include_padding = True
        self.special_symbols = {
            "wild": list(WILD_SYMBOLS),
            "multiplier": list(WILD_SYMBOLS),
            "scatter": ["S"],
            "mystery": ["M"],
        }
        # Not used for triggering (WINTERLIGHTS triggers by Scatter count directly) but the SDK
        # board code reads these keys.
        self.freespin_triggers = {self.basegame_type: {3: 10, 4: 12, 5: 8, 6: 8}, self.freegame_type: {3: 5}}
        self.anticipation_triggers = {self.basegame_type: 2, self.freegame_type: 2}

        # ---------------------------------------------------------------- reels
        reel_files = ["BR0", "BRA", "BRS", "RS0", "FF0", "FV0", "FE0", "FS0"]
        self.reels = {}
        for r in reel_files:
            self.reels[r] = self.read_reels_csv(os.path.join(self.reels_path, f"{r}.csv"))
        self.scatter_tables = {r: self.build_scatter_table(self.reels[r]) for r in reel_files}

        # ---------------------------------------------------------------- Winter Current (Moving Wilds)
        self.current = {
            "drift": {0: 60, -1: 20, 1: 20},  # row change when a Wild steps one reel left
            "frost_ttl_base": 2,  # Frost Marks last this many reveals (base-game respins)
            "frost_ttl_bonus": 2,  # ... and this many free spins in the bonuses
            "max_respins": 8,  # hard limit on Current respins in one base round
        }

        # ---------------------------------------------------------------- Mini / Mega Feature Spins
        self.feature_spins = {
            "mini": {
                "wild_count": {1: 35, 2: 45, 3: 20},
                "multipliers": {2: 50, 3: 30, 5: 15, 10: 5},
                "reels": "FF0",
            },
            "mega": {
                "wild_count": {2: 75, 3: 22, 4: 3},
                "multipliers": {5: 55, 10: 28, 15: 11, 25: 4, 50: 2},
                "reels": "FF0",
            },
        }

        # ---------------------------------------------------------------- Bonuses
        self.bonuses = {
            "vault": {  # Solstice Vault (3 Scatters)
                "spins": 10,
                "retrigger_spins": 5,
                "max_spins": 30,
                "reels": "FV0",
                "wild_type": {"W": 60, "WF": 40},
                "wild_mults": {1: 70, 2: 22, 3: 8},
                "p_eternal": 0.0,
            },
            "eternal": {  # Eternal Solstice (4 Scatters)
                "spins": 12,
                "retrigger_spins": 5,
                "max_spins": 30,
                "reels": "FE0",
                "wild_type": {"W": 50, "WF": 50},
                "wild_mults": {1: 50, 2: 30, 3: 15, 5: 5},
                "p_eternal": 0.35,
                "eternal_mults": {2: 45, 3: 30, 5: 18, 10: 7},
                "eternal_ttl": 3,
            },
            "forbidden": {  # Forbidden Star (5+ Scatters or Mystery)
                "spins": 8,
                "retrigger_spins": 0,
                "max_spins": 8,
                "reels": "FS0",
                "wild_type": {"W": 40, "WF": 60},
                "wild_mults": {1: 30, 2: 35, 3: 25, 5: 10},
                "p_eternal": 0.50,
                "eternal_mults": {2: 30, 3: 30, 5: 25, 10: 12, 25: 3},
                "eternal_ttl": None,  # Eternal Wilds stay for the whole Forbidden Star
                "guaranteed_eternal_each_spin": True,
                "minimum_award": 1000.0,  # HARD guarantee, x base bet
            },
        }

        # ---------------------------------------------------------------- Mystery Bonus
        self.mystery = {
            "outcomes": {"none": 40, "super": 40, "hidden": 10, "reserved": 10},
            # The 10% reserved outcome is deliberately kept separate. Allowed values:
            # "none", "mini", "mega", "vault", "eternal", "forbidden"
            # Approved by product: the Reserved door awards one Mega Feature Spin.
            "reserved_award": "mega",
            "reels_for_symbol": [1, 2, 3, 4],  # Mystery emblem lands on reels 2-5
        }

        # ---------------------------------------------------------------- bet modes
        base_params = {
            "base": {
                "cost": 1.0,
                "reels": "BR0",
                "wild_type": {"W": 85, "WF": 15},
                "p_mini": 1 / 56,
                "p_mega": 1 / 2500,
                "p_mystery": 1 / 40000,
            },
            "ante": {
                "cost": 1.25,
                "reels": "BRA",
                "wild_type": {"W": 70, "WF": 30},
                "p_mini": 1 / 56,
                "p_mega": 1 / 2000,
                "p_mystery": 1 / 25000,
            },
            "superante": {
                "cost": 2.0,
                "reels": "BRS",
                "wild_type": {"W": 65, "WF": 35},
                "p_mini": 1 / 25,
                "p_mega": 1 / 400,
                "p_mystery": 1 / 20000,
            },
        }
        self.mode_params = base_params
        self.load_calibration()

        self.bet_modes = []
        for name, params in self.mode_params.items():
            self.bet_modes.append(
                BetMode(
                    name=name,
                    cost=params["cost"],
                    rtp=self.rtp,
                    max_win=self.wincap,
                    auto_close_disabled=False,
                    is_feature=True,
                    is_buybonus=False,
                    distributions=[
                        Distribution(
                            criteria=stratum,
                            quota=SIM_ALLOCATION[stratum],
                            conditions={"reel_weights": {self.basegame_type: {params["reels"]: 1}}},
                        )
                        for stratum in STRATA
                    ],
                )
            )

    # -------------------------------------------------------------------- helpers
    def load_calibration(self):
        """Apply calibrated trigger probabilities (written by calibrate.py) if present."""
        if os.path.exists(CALIBRATION_FILE):
            with open(CALIBRATION_FILE, "r", encoding="UTF-8") as f:
                cal = json.load(f)
            for mode, values in cal.get("modes", {}).items():
                if mode in self.mode_params:
                    for key in ("p_mini", "p_mega", "p_mystery"):
                        if key in values:
                            self.mode_params[mode][key] = values[key]

    def build_scatter_table(self, strip):
        """Per reel: stops whose 5-row window shows a Scatter / shows none, and the exact
        probability of every Scatter pattern (subset of reels)."""
        with_s, without_s, q = [], [], []
        for reel in strip:
            length = len(reel)
            hit = [s for s in range(length) if any(reel[(s + r) % length] == "S" for r in range(ROWS))]
            miss = [s for s in range(length) if s not in set(hit)]
            for s in hit:  # one Scatter per window is a design invariant (see make_reels.py)
                assert sum(reel[(s + r) % length] == "S" for r in range(ROWS)) == 1
            with_s.append(hit)
            without_s.append(miss)
            q.append(len(hit) / length)
        patterns = []
        for mask in product([0, 1], repeat=len(strip)):
            p = 1.0
            for hit, qr in zip(mask, q):
                p *= qr if hit else (1.0 - qr)
            if p > 0:
                patterns.append((mask, p))
        count_prob = [0.0] * (len(strip) + 1)
        for mask, p in patterns:
            count_prob[sum(mask)] += p
        return {"with": with_s, "without": without_s, "q": q, "patterns": patterns, "count_prob": count_prob}

    def stratum_probabilities(self, mode: str) -> dict:
        """Exact probability of each book stratum for a bet mode.

        Priority: 5+ Scatters > 4 > 3 > Mystery > Mega > Mini > plain base round.
        Random features (Mini, Mega, Mystery) can only occur on rounds with < 3 Scatters.
        """
        params = self.mode_params[mode]
        cp = self.scatter_tables[params["reels"]]["count_prob"]
        p_lt3 = cp[0] + cp[1] + cp[2]
        p_myst = params["p_mystery"]
        w = self.mystery["outcomes"]
        tot_w = sum(w.values())
        probs = {
            "vault": cp[3],
            "eternal": cp[4],
            "forbidden": sum(cp[5:]),
            "mini": p_lt3 * params["p_mini"],
            "mega": p_lt3 * params["p_mega"],
            "mystery_none": p_lt3 * p_myst * w["none"] / tot_w,
            "mystery_super": p_lt3 * p_myst * w["super"] / tot_w,
            "mystery_hidden": p_lt3 * p_myst * w["hidden"] / tot_w,
            "mystery_reserved": p_lt3 * p_myst * w["reserved"] / tot_w,
        }
        probs["base"] = p_lt3 * (1.0 - params["p_mini"] - params["p_mega"] - p_myst)
        assert abs(sum(probs.values()) - 1.0) < 1e-12
        return probs
