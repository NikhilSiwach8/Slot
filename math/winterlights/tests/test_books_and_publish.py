"""Book integrity, determinism and the published Stake Engine files."""

import csv
import hashlib
import json
import os
from collections import defaultdict

import pytest

from conftest import play
from game_config import STRATA


def test_books_are_deterministic_and_stateless(gs):
    for crit in STRATA:
        a = play(gs, crit, 11)
        play(gs, "vault", 99)  # an unrelated round in between must not leak state
        b = play(gs, crit, 11)
        assert a == b, crit


def test_payout_accounting_matches_events(gs, config):
    for crit in STRATA:
        for sim in range(40):
            book = play(gs, crit, sim)
            payout = book["payoutMultiplier"]
            assert payout % 10 == 0, "RGS requires 0.1x increments"
            final = [e for e in book["events"] if e["type"] == "finalWin"]
            assert len(final) == 1 and final[0]["amount"] == payout
            totals = [e["amount"] for e in book["events"] if e["type"] == "setTotalWin"]
            assert totals == sorted(totals), "running total never decreases"
            wins = sum(e["totalWin"] for e in book["events"] if e["type"] == "winInfo")
            wins += sum(e["topUp"] for e in book["events"] if e["type"] == "starGuarantee")
            if not any(e["type"] == "wincap" for e in book["events"]):
                assert wins == payout, (crit, sim)
            assert book["criteria"] == crit


def test_board_positions_reference_visible_rows(gs):
    for crit in ("base", "vault", "eternal", "mega"):
        for sim in range(30):
            book = play(gs, crit, sim)
            for e in book["events"]:
                for key in ("wilds", "positions"):
                    for p in e.get(key, []) if isinstance(e.get(key), list) else []:
                        if isinstance(p, dict) and "row" in p:
                            assert 1 <= p["row"] <= 4 and 0 <= p["reel"] <= 5


# ---------------------------------------------------------------- published files
@pytest.fixture(scope="module")
def publish(config):
    path = config.publish_path
    if not os.path.exists(os.path.join(path, "index.json")):
        pytest.skip("publish files not generated; run run.py first")
    return path


def read_lut(path):
    with open(path, encoding="UTF-8") as f:
        return [(int(i), int(w), int(p)) for i, w, p in csv.reader(f)]


def test_index_references_existing_files(publish):
    index = json.load(open(os.path.join(publish, "index.json")))
    assert {m["name"] for m in index["modes"]} == {"base", "ante", "superante"}
    for m in index["modes"]:
        assert os.path.exists(os.path.join(publish, m["events"]))
        assert os.path.exists(os.path.join(publish, m["weights"]))
        assert m["weights"] == f"lookUpTable_{m['name']}_0.csv"


def test_config_hashes_match_files(config, publish):
    cfg = json.load(open(os.path.join(config.library_path, "configs", "config.json")))
    for shelf in cfg["bookShelfConfig"]:
        lut = os.path.join(publish, shelf["tables"][0]["file"])
        assert hashlib.sha256(open(lut, "rb").read()).hexdigest() == shelf["tables"][0]["sha256"]
        books = os.path.join(publish, shelf["booksFile"]["file"])
        assert hashlib.sha256(open(books, "rb").read()).hexdigest() == shelf["booksFile"]["sha256"]
        assert shelf["maxWin"] == config.wincap


@pytest.mark.parametrize("mode", ["base", "ante", "superante"])
def test_lookup_table_weights_and_rtp(config, publish, mode):
    rows = read_lut(os.path.join(publish, f"lookUpTable_{mode}_0.csv"))
    raw = read_lut(os.path.join(config.library_path, "lookup_tables", f"lookUpTable_{mode}.csv"))
    assert [(i, p) for i, _, p in rows] == [(i, p) for i, _, p in raw], "weights file must reference the same books"
    assert all(w > 0 for _, w, _ in rows)
    assert all(p % 10 == 0 for _, _, p in rows)
    total = sum(w for _, w, _ in rows)
    rtp = sum(w * p for _, w, p in rows) / total / 100 / config.mode_params[mode]["cost"]
    assert 0.960 <= rtp <= 0.967, rtp
    assert max(p for _, _, p in rows) <= config.wincap * 100


@pytest.mark.parametrize("mode", ["base", "ante", "superante"])
def test_lookup_weights_preserve_mystery_split_and_strata(config, publish, mode):
    rows = read_lut(os.path.join(publish, f"lookUpTable_{mode}_0.csv"))
    criteria = {}
    with open(os.path.join(config.library_path, "lookup_tables", f"lookUpTableSegmented_{mode}.csv")) as f:
        for row in csv.reader(f):
            criteria[int(row[0])] = row[1]
    by = defaultdict(int)
    for i, w, _ in rows:
        by[criteria[i]] += w
    total = sum(by.values())
    probs = config.stratum_probabilities(mode)
    for c in STRATA:
        assert by[c] / total == pytest.approx(probs[c], rel=1e-6, abs=1e-12), c
    myst = sum(by[c] for c in STRATA if c.startswith("mystery"))
    assert by["mystery_none"] / myst == pytest.approx(0.4, rel=1e-6)
    assert by["mystery_super"] / myst == pytest.approx(0.4, rel=1e-6)
    assert by["mystery_hidden"] / myst == pytest.approx(0.1, rel=1e-6)
    assert by["mystery_reserved"] / myst == pytest.approx(0.1, rel=1e-6)


def test_hidden_bonus_books_all_pay_at_least_1000x(config, publish):
    for mode in ("base", "ante", "superante"):
        crit = {}
        with open(os.path.join(config.library_path, "lookup_tables", f"lookUpTableSegmented_{mode}.csv")) as f:
            for row in csv.reader(f):
                crit[int(row[0])] = row[1]
        for i, _, p in read_lut(os.path.join(publish, f"lookUpTable_{mode}_0.csv")):
            if crit[i] in ("forbidden", "mystery_hidden"):
                assert p >= 100_000, (mode, i, p)
