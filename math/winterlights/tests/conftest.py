import os
import sys

import pytest

GAME_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, GAME_DIR)

from game_config import GameConfig  # noqa: E402
from gamestate import GameState  # noqa: E402
from src.wins.win_manager import WinManager  # noqa: E402


@pytest.fixture(scope="session")
def config():
    return GameConfig()


@pytest.fixture()
def gs(config):
    """A fresh game state in base mode, ready to run single rounds in memory."""
    state = GameState(config)
    state.betmode = "base"
    state.criteria = "base"
    state.win_manager = WinManager(config.basegame_type, config.freegame_type, config.wincap)
    return state


def play(state, criteria, sim, mode="base"):
    """Run one complete round and return its book as JSON."""
    state.betmode = mode
    state.criteria = criteria
    state.library, state._library_lines, state.recorded_events, state._payout_ints = {}, [], {}, []
    state.run_spin(sim)
    return state.book.to_json()


def blank_board(state, symbol="L3"):
    """A board with no wins: reel 1 is H1, everything else `symbol` unless overridden."""
    state.board = [[state.create_symbol("H1" if r == 0 else symbol) for _ in range(state.config.num_rows[r])]
                   for r in range(state.config.num_reels)]
    return state.board
