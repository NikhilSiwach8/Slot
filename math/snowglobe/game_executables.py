"""SNOWGLOBE grouped actions: the tumble sequence and the Snowfall multiplier."""

from game_calculations import GameCalculations
from src.events.events import fs_trigger_event, update_global_mult_event


class GameExecutables(GameCalculations):
    """Game-specific actions built from SDK executables."""

    # ------------------------------------------------------------ Snowfall multiplier
    def snowfall_ladder(self) -> list:
        if self.gametype == self.config.freegame_type:
            return self.config.fs_ladder
        return self.config.base_ladder

    def set_snowfall_level(self, level: int, emit: bool = True) -> None:
        """Move the Snowfall orb to a rung of the current ladder (and tell the frontend)."""
        ladder = self.snowfall_ladder()
        self.snowfall_level = min(level, len(ladder) - 1)
        self.global_multiplier = ladder[self.snowfall_level]
        if emit:
            update_global_mult_event(self)

    def advance_snowfall(self) -> None:
        """One rung up after every tumble; stays put once the ladder's top is reached."""
        if self.snowfall_level < len(self.snowfall_ladder()) - 1:
            self.set_snowfall_level(self.snowfall_level + 1)

    # ------------------------------------------------------------ tumble sequence
    def play_tumble_sequence(self) -> None:
        """Evaluate, melt winners, snow new symbols down, climb the orb; repeat until no win."""
        self.evaluate_ways_tumble()
        self.emit_tumble_win_events()
        while self.win_data["totalWin"] > 0 and not self.wincap_triggered:
            self.tumble_game_board()
            self.advance_snowfall()
            self.evaluate_ways_tumble()
            self.emit_tumble_win_events()
        self.set_end_tumble_event()

    # ------------------------------------------------------------ free spins
    def scatter_count(self) -> int:
        """Snow Globes on the board after the tumbles (pays from the 3/4/5 table, 5+ = 5)."""
        return min(self.count_special_symbols("scatter"), 5)

    def update_freespin_amount(self, scatter_key: str = "scatter") -> None:
        self.tot_fs = self.config.freespin_triggers[self.gametype][self.scatter_count()]
        fs_trigger_event(self, basegame_trigger=True, freegame_trigger=False)

    def update_fs_retrigger_amt(self, scatter_key: str = "scatter") -> None:
        """3+ Snow Globes in free spins add 5 spins, up to the feature's spin limit."""
        extra = self.config.freespin_triggers[self.gametype][self.scatter_count()]
        self.tot_fs = min(self.tot_fs + extra, self.config.max_free_spins)
        fs_trigger_event(self, freegame_trigger=True, basegame_trigger=False)

    def run_freespin_from_base(self, scatter_key: str = "scatter") -> None:
        self.record({"kind": self.scatter_count(), "symbol": scatter_key, "gametype": self.gametype})
        self.update_freespin_amount()
        self.run_freespin()
