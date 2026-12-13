"""SNOWGLOBE round flow: tumbles with the Snowfall multiplier, then free spins."""

from game_override import GameStateOverride


class GameState(GameStateOverride):
    """Handle base-game and free-spin rounds."""

    def run_spin(self, sim: int, simulation_seed=None) -> None:
        self.reset_seed(sim)
        self.repeat = True
        while self.repeat:
            self.reset_book()
            self.draw_board(emit_event=True)
            self.play_tumble_sequence()
            self.win_manager.update_gametype_wins(self.gametype)

            # Snow Globes are counted after the tumbles. Rounds drawn for the plain
            # base stratum that end with 3+ are redrawn (check_freespin_entry).
            if self.check_fs_condition() and self.check_freespin_entry():
                self.run_freespin_from_base()

            self.evaluate_finalwin()
            self.check_repeat()

        self.imprint_wins()

    def run_freespin(self) -> None:
        self.reset_fs_spin()
        self.set_snowfall_level(0)  # the free-spin orb starts at 1x and never resets
        while self.fs < self.tot_fs and not self.wincap_triggered:
            self.update_freespin()
            self.draw_board(emit_event=True)
            self.play_tumble_sequence()
            if self.check_fs_condition() and not self.wincap_triggered:
                self.update_fs_retrigger_amt()
            self.win_manager.update_gametype_wins(self.gametype)
        self.end_freespin()
