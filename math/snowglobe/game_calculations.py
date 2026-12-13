"""SNOWGLOBE win evaluation: 3,125 ways paid at the current Snowfall multiplier."""

from src.calculations.ways import Ways
from src.executables.executables import Executables


class GameCalculations(Executables):
    """Ways evaluation for a tumble game, using the SDK Ways calculator."""

    def evaluate_ways_tumble(self) -> None:
        """Find ways wins on the current board, paid at the current Snowfall multiplier.

        Winning symbols (and the Wilds that completed them) are flagged to melt away
        in the next tumble. Snow Globes never pay and never melt.
        """
        self.win_data = Ways.get_ways_data(
            self.config,
            self.board,
            wild_key="wild",
            global_multiplier=self.global_multiplier,
            multiplier_strategy="global",
        )
        if self.win_data["totalWin"] > 0:
            for win in self.win_data["wins"]:
                for pos in win["positions"]:
                    self.board[pos["reel"]][pos["row"]].explode = True
            Ways.record_ways_wins(self)
            self.win_manager.update_spinwin(self.win_data["totalWin"])
        self.win_manager.tumble_win = self.win_data["totalWin"]
