"""The published Stake Engine files: index, hashes, weights, RTP and strata."""

import csv
import hashlib
import json
import os
from collections import defaultdict

import pytest

from game_config import STRATA

MODES = ["base", "bonus"]


@pytest.fixture(scope="module")
def publish(config):
    path = config.publish_path
    if not os.path.exists(os.path.join(path, "index.json")):
        pytest.skip("publish files not generated; run run.py first")
    return path


def read_lut(path):
    with open(path, encoding="UTF-8") as f:
        return [(int(i), int(w), int(p)) for i, w, p in csv.reader(f)]


def read_criteria(config, mode):
    with open(os.path.join(config.library_path, "lookup_tables", f"lookUpTableSegmented_{mode}.csv")) as f:
        return {int(row[0]): row[1] for row in csv.reader(f)}


def test_index_references_existing_files(publish):
    index = json.load(open(os.path.join(publish, "index.json")))
    assert {m["name"] for m in index["modes"]} == set(MODES)
    for m in index["modes"]:
        assert os.path.exists(os.path.join(publish, m["events"]))
        assert m["weights"] == f"lookUpTable_{m['name']}_0.csv"
        assert os.path.exists(os.path.join(publish, m["weights"]))


def test_config_hashes_match_files(config, publish):
    cfg = json.load(open(os.path.join(config.library_path, "configs", "config.json")))
    for shelf in cfg["bookShelfConfig"]:
        lut = os.path.join(publish, shelf["tables"][0]["file"])
        assert hashlib.sha256(open(lut, "rb").read()).hexdigest() == shelf["tables"][0]["sha256"]
        books = os.path.join(publish, shelf["booksFile"]["file"])
        assert hashlib.sha256(open(books, "rb").read()).hexdigest() == shelf["booksFile"]["sha256"]
        assert shelf["maxWin"] == config.wincap


@pytest.mark.parametrize("mode", MODES)
def test_lookup_table_weights_and_rtp(config, publish, mode):
    rows = read_lut(os.path.join(publish, f"lookUpTable_{mode}_0.csv"))
    raw = read_lut(os.path.join(config.library_path, "lookup_tables", f"lookUpTable_{mode}.csv"))
    assert [(i, p) for i, _, p in rows] == [(i, p) for i, _, p in raw], "weights must reference the same books"
    assert all(w > 0 for _, w, _ in rows)
    assert all(p % 10 == 0 for _, _, p in rows)
    total = sum(w for _, w, _ in rows)
    rtp = sum(w * p for _, w, p in rows) / total / 100 / config.mode_params[mode]["cost"]
    assert rtp == pytest.approx(0.962, abs=5e-5)
    assert max(p for _, _, p in rows) <= config.wincap * 100


@pytest.mark.parametrize("mode", MODES)
def test_lookup_weights_match_stratum_probabilities(config, publish, mode):
    rows = read_lut(os.path.join(publish, f"lookUpTable_{mode}_0.csv"))
    crit = read_criteria(config, mode)
    by = defaultdict(int)
    for i, w, _ in rows:
        by[crit[i]] += w
    total = sum(by.values())
    probs = config.stratum_probabilities(mode)
    for c in STRATA[mode]:
        assert by[c] / total == pytest.approx(probs[c], rel=1e-9), c


def test_rtp_spread_between_modes(config):
    rtps = []
    for mode in MODES:
        path = os.path.join(config.library_path, "reports", f"stratum_report_{mode}.json")
        if not os.path.exists(path):
            pytest.skip("reports not generated")
        rtps.append(json.load(open(path))["rtp"])
    assert max(rtps) - min(rtps) <= 0.005
