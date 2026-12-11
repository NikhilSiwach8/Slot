"""Reel strips, board sampling and Ways evaluation (SDK evaluator)."""

import random
from collections import Counter

from src.calculations.ways import Ways

from conftest import blank_board


def test_no_wild_on_reel_one_and_scatter_spacing(config):
    for name, strip in config.reels.items():
        assert "W" not in strip[0], f"{name}: Wild on reel 1 can never pay in SDK Ways"
        for reel in strip:
            length = len(reel)
            for start in range(length):
                window = [reel[(start + r) % length] for r in range(config.num_rows[0])]
                assert window.count("S") <= 1, f"{name}: two Scatters in one window"


def test_grid_is_4096_ways(config):
    ways = 1
    for rows in config.num_rows:
        ways *= rows
    assert ways == 4096


def test_paytable_values_are_rgs_legal(config):
    for (kind, sym), value in config.paytable.items():
        assert 3 <= kind <= 6
        assert abs(value * 10 - round(value * 10)) < 1e-9, "pays must be multiples of 0.1x"
        assert value > 0


def test_conditioned_board_has_exact_scatter_count(gs):
    for allowed in ({0, 1, 2}, {3}, {4}, {5, 6}):
        for seed in range(200):
            random.seed(seed)
            gs.draw_board_from_strip("BR0", allowed)
            assert len(gs.scatter_positions()) in allowed


def test_conditioned_sampling_matches_exact_pattern_distribution(gs, config):
    """Scatter patterns drawn under the 3-Scatter condition follow the exact conditional law."""
    table = config.scatter_tables["BR0"]
    expected = {m: p for m, p in table["patterns"] if sum(m) == 3}
    total = sum(expected.values())
    n = 20000
    random.seed(7)
    counts = Counter()
    for _ in range(n):
        gs.draw_board_from_strip("BR0", {3})
        mask = tuple(int(any(s.name == "S" for s in reel)) for reel in gs.board)
        counts[mask] += 1
    chi2 = sum((counts[m] - n * p / total) ** 2 / (n * p / total) for m, p in expected.items())
    # 20 patterns -> 19 dof; 99.9th percentile of chi2(19) is ~43.8
    assert chi2 < 43.8, chi2


def test_wild_substitutes(gs, config):
    board = blank_board(gs)
    board[1][0] = gs.create_symbol("W")
    board[2][0] = gs.create_symbol("W")
    data = Ways.get_ways_data(config, board)
    h1 = [w for w in data["wins"] if w["symbol"] == "H1"]
    assert len(h1) == 1 and h1[0]["kind"] == 3
    assert h1[0]["meta"]["ways"] == 4  # 4 H1 on reel 1 x 1 x 1
    assert abs(data["totalWin"] - config.paytable[(3, "H1")] * 4) < 1e-9


def test_multipliers_multiply_across_reels(gs, config):
    board = blank_board(gs)
    gs.place_symbol(1, 0, "W", 3)
    gs.place_symbol(2, 0, "W", 2)
    data = Ways.get_ways_data(config, board)
    assert data["wins"][0]["meta"]["ways"] == 4 * 3 * 2
    assert abs(data["totalWin"] - config.paytable[(3, "H1")] * 24) < 1e-9


def test_multipliers_add_on_same_reel(gs, config):
    board = blank_board(gs)
    gs.place_symbol(1, 0, "W", 2)
    gs.place_symbol(1, 1, "W", 3)
    gs.place_symbol(2, 0, "W", 1)
    data = Ways.get_ways_data(config, board)
    assert data["wins"][0]["meta"]["ways"] == 4 * (2 + 3) * 1


def test_every_wild_kind_substitutes(gs, config):
    for kind in ("W", "WF", "FM", "WE"):
        board = blank_board(gs)
        gs.place_symbol(1, 2, kind, 1)
        gs.place_symbol(2, 3, kind, 1)
        assert Ways.get_ways_data(config, board)["totalWin"] > 0, kind


def test_symbol_payouts_6_of_a_kind(gs, config):
    for sym in ("H1", "H5", "L3"):
        board = [[gs.create_symbol(sym if row == 0 else "S") for row in range(4)] for _ in range(6)]
        data = Ways.get_ways_data(config, board)
        assert abs(data["totalWin"] - config.paytable[(6, sym)]) < 1e-9
