"""WINTERLIGHTS game mechanics.

All payouts are computed by the SDK `Ways` evaluator (src/calculations/ways.py) on the
board this module builds. This module only decides WHERE Wilds are and WHAT multiplier
they carry; it never computes a win amount itself, except the Forbidden Star guarantee
top-up (a fixed award equal to the shortfall below 1,000x).

Multiplier stacking rule (SDK Ways, "symbol" strategy):
  * on one reel, symbol counts ADD: a x3 Wild counts as 3 ways on its reel;
  * across reels, counts MULTIPLY: x2 on reel 3 and x5 on reel 4 give that way x10.
  * An Eternal reel (5 Wilds, each x m) therefore multiplies every way through it by m
    compared with a plain full-Wild reel.
"""

import random

from game_calculations import GameCalculations
from src.calculations.ways import Ways
import game_events as ev


class GameExecutables(GameCalculations):
    """Midnight Current, Feature Spins, Bonuses and Mystery Bonus."""

    # ------------------------------------------------------------------ state
    def reset_current(self) -> None:
        self.moving_wilds = []  # {"reel","row","kind": "W"|"WF","mult"}
        self.frost_marks = []  # {"reel","row","ttl"}
        self.eternals = []  # {"reel","mult","ttl"}  (ttl None = permanent)

    @property
    def mode(self) -> dict:
        return self.config.mode_params[self.betmode]

    def eternal_reels(self) -> set:
        return {e["reel"] for e in self.eternals}

    # ------------------------------------------------------------------ wins
    def evaluate_ways(self) -> float:
        """Evaluate the current board with the SDK Ways evaluator and emit win events."""
        self.win_data = Ways.get_ways_data(self.config, self.board)
        if self.win_data["totalWin"] > 0:
            self.win_manager.update_spinwin(self.win_data["totalWin"])
        Ways.emit_wayswin_events(self)
        self.win_manager.update_gametype_wins(self.gametype)
        return self.win_data["totalWin"]

    # ------------------------------------------------------------------ Midnight Current
    def land_new_wilds(self, wild_type: dict, wild_mults: dict = None, p_eternal: float = 0.0,
                       eternal_mults: dict = None, eternal_ttl=None) -> tuple:
        """Convert "W" symbols on a freshly drawn board into Moving Wilds or Eternal Wilds.
        Must be called BEFORE overlay(); cells already held by the Current are skipped."""
        held = {(w["reel"], w["row"]) for w in self.moving_wilds} | {(f["reel"], f["row"]) for f in self.frost_marks}
        landed, new_eternals = [], []
        for reel in range(self.config.min_wild_reel, self.config.num_reels):
            for row in range(self.config.num_rows[reel]):
                if self.board[reel][row].name != "W" or (reel, row) in held or reel in self.eternal_reels():
                    continue
                if p_eternal > 0 and random.random() < p_eternal:
                    eternal = {"reel": reel, "mult": self.draw(eternal_mults), "ttl": eternal_ttl}
                    self.absorb_into_eternal(eternal)
                    self.eternals.append(eternal)
                    new_eternals.append(eternal)
                    landed.append({"reel": reel, "row": row, "kind": "WE", "mult": eternal["mult"]})
                else:
                    wild = {
                        "reel": reel,
                        "row": row,
                        "kind": self.draw(wild_type),
                        "mult": self.draw(wild_mults) if wild_mults else 1,
                    }
                    self.moving_wilds.append(wild)
                    landed.append(dict(wild))
        return landed, new_eternals

    def absorb_into_eternal(self, eternal: dict) -> None:
        """Moving Wilds already on a reel that turns Eternal add their multiplier to it;
        Frost Marks on that reel are covered."""
        for w in [w for w in self.moving_wilds if w["reel"] == eternal["reel"]]:
            eternal["mult"] += w["mult"]
            self.moving_wilds.remove(w)
        self.frost_marks = [f for f in self.frost_marks if f["reel"] != eternal["reel"]]

    def advance_current(self, frost_ttl: int) -> None:
        """One step of the Midnight Current: Frost Marks and Eternal Wilds age, then every
        Moving Wild steps one reel left (row drift drawn from config), leaving a Frost Mark
        if it is a Frost Trail Wild. Emits wildMove / frostMarks / eternalWilds events."""
        expired_frost = []
        for f in self.frost_marks:
            f["ttl"] -= 1
        expired_frost = [f for f in self.frost_marks if f["ttl"] <= 0]
        self.frost_marks = [f for f in self.frost_marks if f["ttl"] > 0]

        expired_eternal = []
        for e in self.eternals:
            if e["ttl"] is not None:
                e["ttl"] -= 1
        expired_eternal = [e for e in self.eternals if e["ttl"] is not None and e["ttl"] <= 0]
        self.eternals = [e for e in self.eternals if e["ttl"] is None or e["ttl"] > 0]

        moves, added_frost, moved = [], [], {}
        eternal_by_reel = {e["reel"]: e for e in self.eternals}
        for w in sorted(self.moving_wilds, key=lambda x: (x["reel"], x["row"])):
            origin = (w["reel"], w["row"])
            if w["kind"] == "WF" and origin[0] not in eternal_by_reel:
                self.frost_marks = [f for f in self.frost_marks if (f["reel"], f["row"]) != origin]
                mark = {"reel": origin[0], "row": origin[1], "ttl": frost_ttl}
                self.frost_marks.append(mark)
                added_frost.append(mark)
            new_reel = w["reel"] - 1
            move = {"kind": w["kind"], "mult": w["mult"], "from": origin, "to": None}
            if new_reel < self.config.min_wild_reel:
                moves.append(move)  # leaves the grid
                continue
            drift = self.draw(self.config.current["drift"])
            new_row = min(max(w["row"] + drift, 0), self.config.num_rows[new_reel] - 1)
            move["to"] = (new_reel, new_row)
            if new_reel in eternal_by_reel:
                target = eternal_by_reel[new_reel]
                target["mult"] += w["mult"]
                move["absorbedBy"] = new_reel
                move["resultMult"] = target["mult"]
            elif (new_reel, new_row) in moved:
                target = moved[(new_reel, new_row)]
                target["mult"] += w["mult"]
                if w["kind"] == "WF":
                    target["kind"] = "WF"
                move["mergedWith"] = (new_reel, new_row)
                move["resultMult"] = target["mult"]
            else:
                w["reel"], w["row"] = new_reel, new_row
                moved[(new_reel, new_row)] = w
            moves.append(move)
        self.moving_wilds = list(moved.values())

        if moves:
            ev.wild_move_event(self, moves)
        if added_frost or expired_frost:
            ev.frost_marks_event(self, added_frost, expired_frost, self.frost_marks)
        if expired_eternal:
            ev.eternal_wilds_event(self, [], expired_eternal, self.eternals)

    def overlay(self) -> None:
        """Write the Current onto the board: Frost Marks, then Moving Wilds, then Eternal reels."""
        eternal_reels = self.eternal_reels()
        for f in self.frost_marks:
            if f["reel"] not in eternal_reels:
                self.place_symbol(f["reel"], f["row"], "FM", 1)
        for w in self.moving_wilds:
            self.place_symbol(w["reel"], w["row"], w["kind"], w["mult"])
        for e in self.eternals:
            for row in range(self.config.num_rows[e["reel"]]):
                self.place_symbol(e["reel"], row, "WE", e["mult"])
        self.get_special_symbols_on_board()

    def clear_current(self, respins: int, reason: str) -> None:
        if respins or self.frost_marks or self.moving_wilds or self.eternals:
            ev.current_end_event(self, respins, reason)
        self.reset_current()

    # ------------------------------------------------------------------ base round
    def run_base_round(self) -> None:
        crit = self.criteria
        self.gametype = self.config.basegame_type
        self.reset_current()
        allowed = {"vault": {3}, "eternal": {4}, "forbidden": {5, 6}}.get(crit, {0, 1, 2})
        self.draw_board_from_strip(self.mode["reels"], allowed)
        scatters = self.scatter_positions()

        mystery_cell = None
        if crit.startswith("mystery"):
            cells = [
                (r, c)
                for r in self.config.mystery["reels_for_symbol"]
                for c in range(self.config.num_rows[r])
                if self.board[r][c].name not in ("W", "S")
            ]
            mystery_cell = random.choice(cells)
            self.place_symbol(*mystery_cell, "M")

        landed, _ = self.land_new_wilds(self.mode["wild_type"])
        self.overlay()
        self.win_manager.reset_spin_win()
        ev.reveal(self)
        if landed:
            ev.wilds_landed_event(self, landed)
        if mystery_cell is not None:
            ev.mystery_trigger_event(self, *mystery_cell)
        self.evaluate_ways()

        # Scatters are evaluated on the initial reveal only, before the Current moves.
        award = {3: "vault", 4: "eternal"}.get(len(scatters), "forbidden" if len(scatters) >= 5 else "none")
        if scatters:
            ev.scatter_check_event(self, scatters, award)

        # Midnight Current respins: Wilds step left until every Wild has left the grid.
        respins = 0
        while self.moving_wilds and respins < self.config.current["max_respins"] and not self.wincap_triggered:
            respins += 1
            self.win_manager.reset_spin_win()
            ev.current_respin_event(self, respins)
            self.advance_current(self.config.current["frost_ttl_base"])
            self.draw_board_from_strip("RS0")
            landed, _ = self.land_new_wilds(self.mode["wild_type"])
            self.overlay()
            ev.reveal(self)
            if landed:
                ev.wilds_landed_event(self, landed)
            self.evaluate_ways()
        reason = "maxwin" if self.wincap_triggered else ("limit" if self.moving_wilds else "exited")
        self.clear_current(respins, reason)

        if self.wincap_triggered:
            return
        if award != "none":
            self.run_bonus(award, source="scatter", positions=scatters)
        elif crit in ("mini", "mega"):
            self.run_feature_spin(crit)
        elif crit.startswith("mystery"):
            self.run_mystery(crit.split("_", 1)[1])

    # ------------------------------------------------------------------ Mini / Mega Feature Spins
    def run_feature_spin(self, feature: str) -> None:
        """Exactly ONE feature spin with Wilds placed and multiplied by the math."""
        spec = self.config.feature_spins[feature]
        ev.feature_trigger_event(self, feature, "random")
        self.gametype = self.config.freegame_type
        self.win_manager.reset_spin_win()
        self.draw_board_from_strip(spec["reels"])
        cells = [
            (r, c) for r in range(self.config.min_wild_reel, self.config.num_reels) for c in range(self.config.num_rows[r])
        ]
        count = self.draw(spec["wild_count"])
        wilds = [{"reel": r, "row": c, "mult": self.draw(spec["multipliers"])} for r, c in random.sample(cells, count)]
        for w in wilds:
            self.place_symbol(w["reel"], w["row"], "W", w["mult"])
        self.get_special_symbols_on_board()
        ev.feature_wilds_event(self, feature, wilds)
        ev.reveal(self)
        win = self.evaluate_ways()
        ev.feature_end_event(self, feature, win)
        self.gametype = self.config.basegame_type

    # ------------------------------------------------------------------ Mystery Bonus
    def run_mystery(self, outcome: str) -> None:
        """Outcome is fixed by the book's stratum before any reveal animation."""
        reserved = self.config.mystery["reserved_award"]
        awarded = {"none": "none", "super": "eternal", "hidden": "forbidden", "reserved": reserved}[outcome]
        options = [o for o in self.config.mystery["outcomes"] if o != outcome]
        doors = random.sample(options, 2) + [outcome]
        random.shuffle(doors)
        ev.feature_trigger_event(self, "mystery", "mystery_symbol")
        ev.mystery_reveal_event(self, outcome, awarded, doors, doors.index(outcome))
        if awarded in ("vault", "eternal", "forbidden"):
            self.run_bonus(awarded, source="mystery")
        elif awarded in ("mini", "mega"):
            self.run_feature_spin(awarded)
        ev.feature_end_event(self, "mystery", self.win_manager.freegame_wins)

    # ------------------------------------------------------------------ Bonuses
    def run_bonus(self, bonus: str, source: str, positions: list = None) -> None:
        spec = self.config.bonuses[bonus]
        self.gametype = self.config.freegame_type
        self.reset_current()
        self.fs = 0
        self.tot_fs = spec["spins"]
        start_total = self.win_manager.running_bet_win
        ev.feature_trigger_event(self, bonus, source)
        ev.bonus_enter_event(self, bonus, self.tot_fs, source)

        while self.fs < self.tot_fs and not self.wincap_triggered:
            self.update_freespin()  # SDK: updateFreeSpin event, fs += 1, spin win reset
            if self.fs > 1:
                self.advance_current(self.config.current["frost_ttl_bonus"])
            self.draw_board_from_strip(spec["reels"])
            landed, new_eternals = self.land_new_wilds(
                spec["wild_type"],
                spec["wild_mults"],
                spec.get("p_eternal", 0.0),
                spec.get("eternal_mults"),
                spec.get("eternal_ttl"),
            )
            if spec.get("guaranteed_eternal_each_spin") and not self.eternals:
                free = [r for r in range(self.config.min_wild_reel, self.config.num_reels)]
                eternal = {"reel": random.choice(free), "mult": self.draw(spec["eternal_mults"]), "ttl": spec["eternal_ttl"]}
                self.absorb_into_eternal(eternal)
                self.eternals.append(eternal)
                new_eternals.append(eternal)
                landed.append({"reel": eternal["reel"], "row": 0, "kind": "WE", "mult": eternal["mult"]})
            self.overlay()
            ev.reveal(self)
            if landed:
                ev.wilds_landed_event(self, landed)
            if new_eternals:
                ev.eternal_wilds_event(self, new_eternals, [], self.eternals)
            self.evaluate_ways()

            scatters = self.scatter_positions()
            if spec["retrigger_spins"] and len(scatters) >= 3 and self.tot_fs < spec["max_spins"]:
                added = min(spec["retrigger_spins"], spec["max_spins"] - self.tot_fs)
                self.tot_fs += added
                ev.bonus_retrigger_event(self, bonus, added, self.tot_fs, scatters)

        self.clear_current(0, "bonusEnd")
        bonus_win = self.win_manager.running_bet_win - start_total
        minimum = spec.get("minimum_award")
        if minimum is not None and not self.wincap_triggered and bonus_win < minimum:
            top_up = round(minimum - bonus_win, 2)
            self.win_manager.reset_spin_win()
            self.win_manager.update_spinwin(top_up)
            self.win_manager.update_gametype_wins(self.gametype)
            ev.star_guarantee_event(self, bonus_win, top_up, minimum)
            bonus_win += top_up
        self.end_freespin()  # SDK freeSpinEnd event
        ev.feature_end_event(self, bonus, bonus_win)
        self.gametype = self.config.basegame_type
