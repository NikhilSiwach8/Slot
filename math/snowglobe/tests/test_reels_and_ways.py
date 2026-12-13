"""Reel strip invariants and the 3,125-ways evaluation with the Snowfall multiplier."""

import pytest

from conftest import set_board


@pytest.mark.parametrize("strip", ["BR0", "FR0"])
def test_strip_invariants(config, strip):
    reels = config.reels[strip]
    assert len(reels) == 5
    assert len({len(r) for r in reels}) == 1, "all reels of a set share one length"
    assert "W" not in reels[0], "Glass Wilds only land on reels 2-5"
    for reel in reels:
        idx = [i for i, s in enumerate(reel) if s == "S"]
        n = len(reel)
        for a, b in zip(idx, idx[1:] + [idx[0] + n] if idx else []):
            assert b - a >= config.num_rows[0], "at most one Snow Globe per 5-row window"


def test_paytable_is_in_tenths(config):
    for value in config.paytable.values():
        assert round(value * 10) == pytest.approx(value * 10)
    assert {k for k, _ in config.paytable} == {3, 4, 5}


def test_ways_count_and_multiplier(gs, config):
    filler = ["L1", "L2", "L3", "L4", "H5"]
    set_board(
        gs,
        [
            ["H1", "H1", "L2", "L3", "L4"],  # 2 Robins on reel 1
            ["H1", "W", "L1", "L3", "L4"],  # Robin + Wild on reel 2
            ["H1", "L1", "L2", "L3", "L4"],  # 1 Robin on reel 3
            ["H2", "H3", "H4", "L1", "L2"],  # no Robin on reel 4: 3-of-a-kind
            filler,
        ],
    )
    gs.global_multiplier = 3
    gs.evaluate_ways_tumble()
    robin = [w for w in gs.win_data["wins"] if w["symbol"] == "H1"]
    assert len(robin) == 1
    w = robin[0]
    assert w["kind"] == 3 and w["meta"]["ways"] == 2 * 2 * 1
    assert w["win"] == pytest.approx(config.paytable[(3, "H1")] * 4 * 3)
    # winners and the Wild that completed them melt; the rest stays
    assert gs.board[0][0].explode and gs.board[1][1].explode and gs.board[2][0].explode
    assert not gs.board[3][0].explode


def test_snow_globes_never_pay_or_melt(gs):
    set_board(gs, [["S", "L1", "L2", "L3", "L4"], ["S", "H1", "H2", "H3", "H4"]] + [["H5", "H4", "H3", "H2", "H1"]] * 3)
    gs.global_multiplier = 1
    gs.evaluate_ways_tumble()
    assert all(w["symbol"] != "S" for w in gs.win_data["wins"])
    assert not gs.board[0][0].explode


def test_ladders(config):
    assert config.base_ladder == [1, 2, 3, 5, 8, 10]
    assert config.fs_ladder[0] == 1 and config.fs_ladder[-1] == 100
    assert config.fs_ladder == sorted(set(config.fs_ladder))
    assert config.wincap == 10000
