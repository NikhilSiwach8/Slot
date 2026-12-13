"""SNOWGLOBE overrides of universal GameState behaviour."""

from game_executables import GameExecutables


class GameStateOverride(GameExecutables):
    """Game-specific book resets and symbol functions."""

    def reset_book(self) -> None:
        super().reset_book()
        self.snowfall_level = 0  # base-game orb starts every paid spin at 1x

    def assign_special_sym_function(self) -> None:
        self.special_symbol_functions = {}  # no symbol carries attributes in SNOWGLOBE
