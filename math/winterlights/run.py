"""WINTERLIGHTS: simulate books, calibrate exact weights, write RGS configs, verify.

Usage (from the math-sdk root, game linked at games/winterlights):
    env/bin/python games/winterlights/run.py [sims_per_mode]
    env/bin/python games/winterlights/run.py --post   # re-calibrate/verify existing books only
"""

import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from gamestate import GameState  # noqa: E402
from game_config import GameConfig  # noqa: E402
from calibrate import calibrate  # noqa: E402
from report import write_reports  # noqa: E402
from src.state.run_sims import create_books  # noqa: E402
from src.write_data.write_configs import generate_configs  # noqa: E402
from utils.rgs_verification import execute_all_tests  # noqa: E402

if __name__ == "__main__":
    post_only = "--post" in sys.argv
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    sims = int(args[0]) if args else 400_000
    num_threads = 4
    batching_size = 50_000
    compression = True
    profiling = False

    config = GameConfig()
    gamestate = GameState(config)
    modes = [bm.get_name() for bm in config.bet_modes]
    num_sim_args = {m: sims for m in modes}

    if not post_only:
        create_books(gamestate, config, num_sim_args, batching_size, num_threads, compression, profiling)
    calibrate(modes)  # writes publish_files/lookUpTable_<mode>_0.csv and calibration.json
    config = GameConfig.__new__(GameConfig)  # singleton: reload calibration into the live config
    config.load_calibration()
    generate_configs(gamestate)  # config.json, config_fe_*.json, index.json (hashes the new LUTs)
    execute_all_tests(config)  # SDK RGS verification + Studio submission/risk checks
    write_reports(config)
