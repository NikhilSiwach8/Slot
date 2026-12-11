"""Mini/Mega Feature Spins, Scatter bonuses, Mystery Bonus, Forbidden Star guarantee, max win."""

import pytest

from conftest import play
from game_config import STRATA

N = 150


def events(book, kind):
    return [e for e in book["events"] if e["type"] == kind]


def visible_scatters(reveal_event):
    return sum(sym["name"] == "S" for reel in reveal_event["board"] for sym in reel[1:-1])


@pytest.mark.parametrize("feature", ["mini", "mega"])
def test_feature_spin_is_exactly_one_spin(gs, config, feature):
    spec = config.feature_spins[feature]
    for sim in range(N):
        book = play(gs, feature, sim)
        types = [e["type"] for e in book["events"]]
        start = types.index("featureTrigger")
        assert types[start:].count("reveal") == 1, "exactly one feature spin"
        assert "bonusEnter" not in types and "updateFreeSpin" not in types, "no free-spin sequence, no retrigger"
        fw = events(book, "featureWilds")[0]
        assert fw["feature"] == feature
        assert len(fw["wilds"]) in spec["wild_count"]
        assert len({(w["reel"], w["row"]) for w in fw["wilds"]}) == len(fw["wilds"])
        for w in fw["wilds"]:
            assert w["mult"] in spec["multipliers"] and w["reel"] >= 1
        # the revealed board carries exactly those Wilds with those multipliers
        reveal = [e for e in book["events"][start:] if e["type"] == "reveal"][0]
        for w in fw["wilds"]:
            sym = reveal["board"][w["reel"]][w["row"]]
            assert sym["name"] == "W" and sym["multiplier"] == w["mult"]


def test_mega_is_stronger_than_mini(config):
    def mean(d):
        return sum(k * v for k, v in d.items()) / sum(d.values())

    mini, mega = config.feature_spins["mini"], config.feature_spins["mega"]
    assert min(mega["multipliers"]) >= 5 and max(mini["multipliers"]) <= 10
    assert mean(mega["multipliers"]) > 2.5 * mean(mini["multipliers"])
    assert mean(mega["wild_count"]) > mean(mini["wild_count"])


def test_mega_pays_far_more_than_mini_per_trigger(config):
    import json
    import os

    path = os.path.join(config.library_path, "reports", "stratum_report_base.json")
    if not os.path.exists(path):
        pytest.skip("run run.py first")
    stats = json.load(open(path))["stratum_statistics"]
    assert stats["mega"]["mean"] > 5 * stats["mini"]["mean"]


@pytest.mark.parametrize("criteria,bonus,counts", [("vault", "vault", {3}), ("eternal", "eternal", {4}), ("forbidden", "forbidden", {5, 6})])
def test_scatter_bonus_triggers_and_priority(gs, criteria, bonus, counts):
    for sim in range(60):
        book = play(gs, criteria, sim)
        first = events(book, "reveal")[0]
        assert visible_scatters(first) in counts
        check = events(book, "scatterCheck")[0]
        assert check["count"] in counts and check["award"] == bonus
        entered = events(book, "bonusEnter")
        assert len(entered) == 1 and entered[0]["bonus"] == bonus, "exactly one bonus, highest priority"
        assert events(book, "featureTrigger")[0]["feature"] == bonus


def test_no_bonus_below_three_scatters(gs):
    for crit in ("base", "mini", "mega", "mystery_none"):
        for sim in range(40):
            book = play(gs, crit, sim)
            assert visible_scatters(events(book, "reveal")[0]) < 3
            assert not events(book, "bonusEnter")


def test_mystery_outcome_weights_are_exactly_40_40_10_10(config):
    for mode in config.mode_params:
        p = config.stratum_probabilities(mode)
        total = sum(p[c] for c in STRATA if c.startswith("mystery"))
        assert p["mystery_none"] / total == pytest.approx(0.40, abs=1e-12)
        assert p["mystery_super"] / total == pytest.approx(0.40, abs=1e-12)
        assert p["mystery_hidden"] / total == pytest.approx(0.10, abs=1e-12)
        assert p["mystery_reserved"] / total == pytest.approx(0.10, abs=1e-12)


@pytest.mark.parametrize("outcome,awarded", [("none", "none"), ("super", "eternal"), ("hidden", "forbidden")])
def test_mystery_reveal_awards_predetermined_outcome(gs, outcome, awarded):
    for sim in range(30):
        book = play(gs, f"mystery_{outcome}", sim)
        rev = events(book, "mysteryReveal")[0]
        assert rev["outcome"] == outcome and rev["awardedFeature"] == awarded
        assert len(rev["doors"]) == 3 and len(set(rev["doors"])) == 3
        assert rev["doors"][rev["chosenDoor"]] == outcome
        assert len(events(book, "mysteryTrigger")) == 1
        bonuses = [e["bonus"] for e in events(book, "bonusEnter")]
        assert bonuses == ([] if awarded == "none" else [awarded])


@pytest.mark.parametrize("reserved", ["none", "mini", "mega", "vault", "eternal", "forbidden"])
def test_reserved_outcome_is_configurable(gs, config, reserved):
    saved = config.mystery["reserved_award"]
    config.mystery["reserved_award"] = reserved
    try:
        book = play(gs, "mystery_reserved", 3)
        rev = events(book, "mysteryReveal")[0]
        assert rev["outcome"] == "reserved" and rev["awardedFeature"] == reserved
        triggered = [e["feature"] for e in events(book, "featureTrigger")]
        assert triggered[0] == "mystery"
        if reserved != "none":
            assert triggered[1] == reserved
    finally:
        config.mystery["reserved_award"] = saved


@pytest.mark.parametrize("entry", ["forbidden", "mystery_hidden"])
def test_forbidden_star_guarantees_1000x_and_respects_cap(gs, config, entry):
    minimum = config.bonuses["forbidden"]["minimum_award"]
    for sim in range(N):
        book = play(gs, entry, sim)
        end = [e for e in events(book, "featureEnd") if e["feature"] == "forbidden"][0]
        assert end["amount"] >= minimum * 100 or events(book, "wincap"), "bonus pays >= 1,000x"
        assert book["payoutMultiplier"] >= minimum * 100
        assert book["payoutMultiplier"] <= config.wincap * 100
        for g in events(book, "starGuarantee"):
            assert g["bonusWin"] + g["topUp"] == g["guaranteed"] == minimum * 100


def test_max_win_cap_never_exceeded_and_ends_round(gs, config):
    capped = 0
    for crit in ("mega", "eternal", "forbidden", "mystery_hidden"):
        for sim in range(N):
            book = play(gs, crit, sim)
            assert book["payoutMultiplier"] <= config.wincap * 100
            caps = events(book, "wincap")
            if caps:
                capped += 1
                assert book["payoutMultiplier"] == config.wincap * 100
                # nothing is revealed after the max win is reached
                idx = book["events"].index(caps[0])
                assert not [e for e in book["events"][idx:] if e["type"] in ("reveal", "updateFreeSpin")]
    assert capped > 0


def test_reserved_outcome_awards_mega_feature_spin(gs, config):
    """Product decision: the Reserved Mystery door awards one Mega Feature Spin."""
    assert config.mystery["reserved_award"] == "mega"
    book = play(gs, "mystery_reserved", 5)
    rev = next(e for e in book["events"] if e["type"] == "mysteryReveal")
    assert rev["outcome"] == "reserved" and rev["awardedFeature"] == "mega"
    feats = [e["feature"] for e in book["events"] if e["type"] == "featureTrigger"]
    assert feats == ["mystery", "mega"]
    assert sum(1 for e in book["events"] if e["type"] == "featureWilds") == 1
