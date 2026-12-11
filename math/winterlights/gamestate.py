"""WINTERLIGHTS GameState: one simulation = one complete, independent betting round."""

from game_override import GameStateOverride


class GameState(GameStateOverride):
    def run_spin(self, sim: int, simulation_seed=None) -> None:
        self.reset_seed(sim)
        self.reset_book()
        self.run_base_round()
        self.evaluate_finalwin()
        self.repeat = False
        self.imprint_wins()

    def run_freespin(self) -> None:
        """Bonuses are run by run_bonus(); kept for the SDK abstract interface."""
        raise NotImplementedError("WINTERLIGHTS bonuses are entered via run_bonus().")
