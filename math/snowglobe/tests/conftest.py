import os
import sys

import pytest

GAME_DIR = os.path.dirname(os.path.dirname(os.path.realpath(__file__)))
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


def play(state, criteria, sim, mode=None):
    """Run one complete round and return its book as JSON."""
    state.betmode = mode or ("bonus" if criteria.startswith("buy") else "base")
    state.criteria = criteria
    state.library, state._library_lines, state.recorded_events, state._payout_ints = {}, [], {}, []
    state.win_manager = WinManager(state.config.basegame_type, state.config.freegame_type, state.config.wincap)
    state.run_spin(sim)
    return state.book.to_json()


def set_board(state, columns):
    """Place a board given as a list of reels (each a list of 5 symbol names)."""
    state.board = [[state.create_symbol(name) for name in reel] for reel in columns]
    return state.board
