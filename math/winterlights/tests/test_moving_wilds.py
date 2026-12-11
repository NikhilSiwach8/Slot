"""Midnight Current: movement, Frost Marks, merges, Eternal Wilds."""

import random

import pytest


@pytest.fixture()
def cur(gs):
    gs.criteria = "base"
    gs.reset_book()
    return gs


def test_wild_steps_one_reel_left_with_bounded_drift(cur):
    random.seed(1)
    for _ in range(200):
        cur.reset_current()
        cur.moving_wilds = [{"reel": 4, "row": 2, "kind": "W", "mult": 1}]
        cur.advance_current(2)
        w = cur.moving_wilds[0]
        assert w["reel"] == 3 and abs(w["row"] - 2) <= 1


def test_wild_leaves_grid_from_reel_two(cur):
    cur.moving_wilds = [{"reel": 1, "row": 0, "kind": "W", "mult": 1}]
    cur.advance_current(2)
    assert cur.moving_wilds == []
    move = cur.book.events[-1]["moves"][0]
    assert move["to"] is None


def test_frost_trail_marks_and_expiry(cur):
    cur.config.current["drift"], saved = {0: 1}, cur.config.current["drift"]
    try:
        cur.moving_wilds = [{"reel": 4, "row": 1, "kind": "WF", "mult": 1}]
        cur.advance_current(2)
        assert {(f["reel"], f["row"], f["ttl"]) for f in cur.frost_marks} == {(4, 1, 2)}
        cur.advance_current(2)
        assert {(f["reel"], f["row"], f["ttl"]) for f in cur.frost_marks} == {(4, 1, 1), (3, 1, 2)}
        cur.advance_current(2)
        # (4,1) expired after 2 reveals; (3,1) aged; new mark at (2,1)
        assert {(f["reel"], f["row"], f["ttl"]) for f in cur.frost_marks} == {(3, 1, 1), (2, 1, 2)}
        frost_events = [e for e in cur.book.events if e["type"] == "frostMarks"]
        assert any(e["expired"] == [{"reel": 4, "row": 2}] for e in frost_events)  # padded row index
    finally:
        cur.config.current["drift"] = saved


def test_aurora_wild_leaves_no_frost(cur):
    cur.moving_wilds = [{"reel": 4, "row": 1, "kind": "W", "mult": 1}]
    cur.advance_current(2)
    assert cur.frost_marks == []


def test_wilds_meeting_in_one_cell_merge_and_add_multipliers(cur):
    cur.config.current["drift"], saved = {1: 1}, cur.config.current["drift"]
    try:
        cur.moving_wilds = [
            {"reel": 3, "row": 2, "kind": "W", "mult": 2},
            {"reel": 3, "row": 3, "kind": "WF", "mult": 3},
        ]
        cur.advance_current(2)
        assert len(cur.moving_wilds) == 1
        merged = cur.moving_wilds[0]
        assert (merged["reel"], merged["row"], merged["mult"], merged["kind"]) == (2, 3, 5, "WF")
    finally:
        cur.config.current["drift"] = saved


def test_wild_absorbed_by_eternal_reel(cur):
    cur.eternals = [{"reel": 2, "mult": 3, "ttl": None}]
    cur.moving_wilds = [{"reel": 3, "row": 0, "kind": "W", "mult": 2}]
    cur.advance_current(2)
    assert cur.moving_wilds == []
    assert cur.eternals[0]["mult"] == 5


def test_eternal_wild_expands_full_reel_and_expires(cur):
    cur.draw_board_from_strip("FE0")
    cur.eternals = [{"reel": 3, "mult": 4, "ttl": 2}]
    cur.overlay()
    assert all(s.name == "WE" and s.multiplier == 4 for s in cur.board[3])
    cur.advance_current(2)
    assert cur.eternals and cur.eternals[0]["ttl"] == 1
    cur.advance_current(2)
    assert cur.eternals == []


def test_eternal_absorbs_wilds_already_on_its_reel(cur):
    cur.moving_wilds = [{"reel": 2, "row": 1, "kind": "W", "mult": 3}]
    cur.frost_marks = [{"reel": 2, "row": 0, "ttl": 2}]
    eternal = {"reel": 2, "mult": 2, "ttl": None}
    cur.absorb_into_eternal(eternal)
    assert eternal["mult"] == 5 and cur.moving_wilds == [] and cur.frost_marks == []


def test_base_round_current_runs_until_wilds_exit(gs):
    from conftest import play

    seen = 0
    for sim in range(400):
        book = play(gs, "base", sim)
        types = [e["type"] for e in book["events"]]
        if "currentRespin" in types:
            seen += 1
            end = [e for e in book["events"] if e["type"] == "currentEnd"][0]
            assert end["reason"] in ("exited", "limit", "maxwin")
            assert end["respins"] == types.count("currentRespin") <= gs.config.current["max_respins"]
            # one reveal per respin plus the initial reveal
            assert types.count("reveal") == 1 + types.count("currentRespin")
    assert seen > 10
