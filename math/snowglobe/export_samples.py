"""Export a small, representative sample of published books for the frontend DEMO mode.

The demo (no RGS session in the URL) plays fun money only. It must still show real
outcomes, so it draws from books the SDK published: for each stratum it keeps a uniform
random sample of that stratum's books (all books in a stratum share one weight, so a
uniform sample is an unbiased sample of the stratum) and the stratum probability from the
calibrated lookup table. It also copies the SDK frontend config (paytable, mode RTPs).

Usage (from the math-sdk root):  env/bin/python games/snowglobe/export_samples.py [out_dir]
"""

import csv
import io
import json
import os
import random
import shutil
import sys

import zstandard

HERE = os.path.dirname(os.path.realpath(__file__))
sys.path.insert(0, HERE)

from game_config import GameConfig, STRATA  # noqa: E402


PER_STRATUM = {"base": 400}
DEFAULT_PER_STRATUM = 30


def export(out_dir: str) -> None:
    config = GameConfig()
    config.load_calibration()
    os.makedirs(out_dir, exist_ok=True)
    rng = random.Random(20261213)
    for bm in config.bet_modes:
        mode = bm.get_name()
        criteria = {}
        with open(os.path.join(config.library_path, "lookup_tables", f"lookUpTableSegmented_{mode}.csv")) as f:
            for row in csv.reader(f):
                criteria[int(row[0])] = row[1]
        by_stratum = {}
        for book_id, c in criteria.items():
            by_stratum.setdefault(c, []).append(book_id)
        wanted = {}
        for c, ids in by_stratum.items():
            k = min(len(ids), PER_STRATUM.get(c, DEFAULT_PER_STRATUM))
            for book_id in rng.sample(sorted(ids), k):
                wanted[book_id] = c
        books = {c: [] for c in STRATA[mode]}
        path = os.path.join(config.publish_path, f"books_{mode}.jsonl.zst")
        with open(path, "rb") as fh:
            reader = io.TextIOWrapper(zstandard.ZstdDecompressor().stream_reader(fh), encoding="utf-8")
            for line in reader:
                if not wanted:
                    break
                book = json.loads(line)
                c = wanted.pop(book["id"], None)
                if c is not None:
                    books[c].append({"id": book["id"], "payoutMultiplier": book["payoutMultiplier"], "events": book["events"]})
        probs = config.stratum_probabilities(mode)
        out = {
            "mode": mode,
            "cost": config.mode_params[mode]["cost"],
            "note": "Demo sample of published books. Fun money only; the live game uses the RGS.",
            "strata": [{"name": c, "probability": probs[c], "books": books[c]} for c in STRATA[mode]],
        }
        with open(os.path.join(out_dir, f"sample_{mode}.json"), "w") as f:
            json.dump(out, f, separators=(",", ":"))
        print(mode, {c: len(books[c]) for c in STRATA[mode]})
    shutil.copy(
        os.path.join(config.library_path, "configs", f"config_fe_{config.game_id}.json"),
        os.path.join(out_dir, "game_config.json"),
    )


if __name__ == "__main__":
    default = os.path.normpath(os.path.join(HERE, "..", "..", "frontend", "public", "books"))
    export(sys.argv[1] if len(sys.argv) > 1 else default)
