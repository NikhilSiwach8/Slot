"""Round flow: tumbles, Snowfall multiplier, free spins and payout accounting."""

from conftest import play
from game_config import STRATA

ALL = STRATA["base"] + STRATA["bonus"]


def events(book, kind):
    return [e for e in book["events"] if e["type"] == kind]


def test_books_are_deterministic_and_stateless(gs):
    for crit in ALL:
        a = play(gs, crit, 11)
        play(gs, "fs5", 99)  # an unrelated round in between must not leak state
        b = play(gs, crit, 11)
        assert a == b, crit


def test_payout_accounting(gs, config):
    for crit in ALL:
        for sim in range(25):
            book = play(gs, crit, sim)
            payout = book["payoutMultiplier"]
            assert payout % 10 == 0, "payouts are whole 0.1x steps"
            assert 0 <= payout <= config.wincap * 100
            final = events(book, "finalWin")
            assert len(final) == 1 and final[0]["amount"] == payout
            totals = [e["amount"] for e in events(book, "setTotalWin")]
            assert totals == sorted(totals), "running total never decreases"
            if not events(book, "wincap"):
                assert sum(e["totalWin"] for e in events(book, "winInfo")) == payout, (crit, sim)
            assert book["criteria"] == crit


def test_snowfall_climbs_one_rung_per_tumble_in_base(gs, config):
    seen_tumbles = 0
    for sim in range(400):
        book = play(gs, "base", sim)
        assert not events(book, "freeSpinTrigger")
        ladder_steps = [e["globalMult"] for e in events(book, "updateGlobalMult")]
        tumbles = len(events(book, "tumbleBoard"))
        seen_tumbles += tumbles
        expected = config.base_ladder[1 : 1 + tumbles]
        assert ladder_steps == expected[: len(config.base_ladder) - 1], sim
        # each win is paid at the rung the orb showed when it landed
        rung = 1
        for e in book["events"]:
            if e["type"] == "updateGlobalMult":
                rung = e["globalMult"]
            if e["type"] == "winInfo":
                assert all(w["meta"]["globalMult"] == rung for w in e["wins"])
    assert seen_tumbles > 0


def test_free_spins_flow(gs, config):
    for crit in ("fs3", "fs4", "fs5", "buy3", "buy5"):
        for sim in range(20):
            book = play(gs, crit, sim)
            trig = events(book, "freeSpinTrigger")
            assert trig, "feature strata always trigger"
            first = trig[0]
            assert first["totalFs"] in (10, 12, 15)
            assert len(first["positions"]) >= int(crit[-1])
            spins = events(book, "updateFreeSpin")
            total = max(e["total"] for e in spins)
            assert total <= config.max_free_spins
            if not events(book, "wincap"):
                assert len(spins) == total
            mults = [e["globalMult"] for e in events(book, "updateGlobalMult")
                     if e["index"] > first["index"]]
            assert mults[0] == 1, "free-spin orb starts at 1x"
            assert mults == sorted(mults), "free-spin orb never falls back"
            assert set(mults) <= set(config.fs_ladder)
            assert len(events(book, "freeSpinEnd")) == 1


def test_positions_reference_visible_rows(gs):
    for crit in ("base", "fs3"):
        for sim in range(30):
            book = play(gs, crit, sim)
            for e in book["events"]:
                for key in ("positions", "explodingSymbols"):
                    for p in e.get(key, []) if isinstance(e.get(key), list) else []:
                        assert 1 <= p["row"] <= 5 and 0 <= p["reel"] <= 4
                for w in e.get("wins", []):
                    for p in w["positions"]:
                        assert 1 <= p["row"] <= 5
            for r in events(book, "reveal"):
                assert all(len(reel) == 7 for reel in r["board"]), "5 visible rows + 2 padding"


def test_wincap_stratum_always_pays_exactly_the_cap(gs, config):
    for mode in ("base", "bonus"):
        for sim in range(5):
            book = play(gs, "wincap", sim, mode=mode)
            assert book["payoutMultiplier"] == config.wincap * 100
            assert len(events(book, "wincap")) == 1
            assert events(book, "freeSpinTrigger")
            # nothing is paid after the cap is reached
            cap_at = events(book, "wincap")[0]["index"]
            assert not [e for e in events(book, "winInfo") if e["index"] > cap_at]
