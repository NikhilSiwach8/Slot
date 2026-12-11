"""Extends the SDK GeneralGameState for WINTERLIGHTS."""

from game_executables import GameExecutables


class GameStateOverride(GameExecutables):
    def reset_book(self):
        super().reset_book()
        self.reset_current()

    def assign_special_sym_function(self):
        # Multipliers are assigned explicitly by the Current / features, never on symbol creation.
        self.special_symbol_functions = {}
