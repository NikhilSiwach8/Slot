"""Board generation for WINTERLIGHTS.

`draw_board_from_strip` samples a board from the EXACT conditional distribution of the
natural reel-strip spin given that the number of visible Scatters lies in `allowed_counts`:

  1. pick the Scatter pattern (which reels show a Scatter) with probability proportional to
     its natural probability, restricted to patterns with an allowed count;
  2. on reels in the pattern pick a stop uniformly among stops whose window shows a Scatter,
     on the other reels uniformly among stops whose window shows none.

Because reel stops are independent and uniform, this reproduces the natural distribution
conditioned on the pattern exactly, so a book drawn here can be weighted by the analytic
stratum probability (see calibrate.py). It replaces SDK `force_special_board`, whose
sequential reel choice is not an exact conditional draw.
"""

import random

from src.executables.executables import Executables
from src.calculations.statistics import get_random_outcome


class GameCalculations(Executables):
    """Board drawing and small helpers shared by the game executables."""

    def draw_board_from_strip(self, strip_id: str, allowed_counts=None) -> None:
        strip = self.config.reels[strip_id]
        if allowed_counts is None:
            stops = [random.randrange(len(strip[r])) for r in range(self.config.num_reels)]
        else:
            table = self.config.scatter_tables[strip_id]
            patterns = [(m, p) for m, p in table["patterns"] if sum(m) in allowed_counts]
            total = sum(p for _, p in patterns)
            roll = random.uniform(0, total)
            acc = 0.0
            mask = patterns[-1][0]
            for m, p in patterns:
                acc += p
                if acc >= roll:
                    mask = m
                    break
            stops = [
                random.choice(table["with"][r] if mask[r] else table["without"][r])
                for r in range(self.config.num_reels)
            ]
        self.build_board(strip_id, stops)

    def build_board(self, strip_id: str, stops: list) -> None:
        """Create the board (plus SDK padding symbols) from explicit reel stops."""
        strip = self.config.reels[strip_id]
        self.reelstrip_id = strip_id
        board, top, bottom = [], [], []
        for reel in range(self.config.num_reels):
            length = len(strip[reel])
            pos = stops[reel]
            board.append([self.create_symbol(strip[reel][(pos + row) % length]) for row in range(self.config.num_rows[reel])])
            top.append(self.create_symbol(strip[reel][(pos - 1) % length]))
            bottom.append(self.create_symbol(strip[reel][(pos + self.config.num_rows[reel]) % length]))
        self.board = board
        self.top_symbols = top
        self.bottom_symbols = bottom
        self.reel_positions = list(stops)
        self.padding_position = [(stops[r] + self.config.num_rows[r] + 1) % len(strip[r]) for r in range(self.config.num_reels)]
        self.get_special_symbols_on_board()
        self.anticipation = self.compute_anticipation()

    def compute_anticipation(self) -> list:
        """Reels after the second Scatter spin longer (presentation only)."""
        anticipation = [0] * self.config.num_reels
        seen = 0
        count = 0
        for reel in range(self.config.num_reels):
            if seen >= 2:
                count += 1
                anticipation[reel] = count
            if any(sym.name == "S" for sym in self.board[reel]):
                seen += 1
        return anticipation

    def scatter_positions(self) -> list:
        return [
            (reel, row)
            for reel in range(self.config.num_reels)
            for row in range(self.config.num_rows[reel])
            if self.board[reel][row].name == "S"
        ]

    def place_symbol(self, reel: int, row: int, name: str, mult: int = None) -> None:
        sym = self.create_symbol(name)
        if mult is not None:
            sym.assign_attribute({"multiplier": mult})
        self.board[reel][row] = sym

    @staticmethod
    def draw(distribution: dict):
        return get_random_outcome(distribution)
