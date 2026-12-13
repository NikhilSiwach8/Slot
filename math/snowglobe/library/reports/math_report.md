# SNOWGLOBE: The Keeper's Wish -- Math Report

All figures are computed from the published, weighted lookup tables (`library/publish_files/lookUpTable_<mode>_0.csv`), which is exactly what the RGS samples. The confidence interval is the sampling error of the per-stratum mean payouts used to build the weights.

| Mode | Cost | RTP (lookup table) | 95% CI (model) | Hit freq | Std dev / cost | Max win (10,000x) | Books |
|---|---:|---:|---|---:|---:|---:|---:|
| base | 1x | 96.2000% | 95.6576% - 96.7424% | 1 in 4 | 15.35 | 1 in 4,108,589 | 1,000,000 |
| bonus | 100x | 96.2000% | 95.7731% - 96.6269% | 1 in 1 | 1.89 | 1 in 49,453 | 1,000,000 |

## Mode `base` (cost 1x)

Free spins trigger: 1 in 199.3 paid spins.
Snow Globe split of features: 3 = 85.00%, 4 = 12.00%, 5 = 3.00%.

| Stratum | Probability | Books | Mean payout | Std dev | Hit | Max | Max-win books | RTP contribution |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Base round, no free spins | 1 in 1 | 699,700 | 0.49x | 1.70 | 0.256 | 216.6x | 0 | 48.6720% |
| Free spins from 3 Snow Globes | 1 in 235 | 150,000 | 83.32x | 164.92 | 1.000 | 10,000.0x | 3 | 35.5305% |
| Free spins from 4 Snow Globes | 1 in 1,661 | 100,000 | 134.46x | 236.46 | 1.000 | 10,000.0x | 4 | 8.0947% |
| Free spins from 5 Snow Globes | 1 in 6,645 | 50,000 | 251.02x | 375.56 | 1.000 | 10,000.0x | 3 | 3.7778% |
| Max win 10,000x (free spins on the FRWCAP strip) | 1 in 8,000,000 | 300 | 10000.00x | 0.00 | 1.000 | 10,000.0x | 300 | 0.1250% |

Payout distribution (probability per round):

| Payout | Probability |
|---|---:|
| 0x | 0.74017508 |
| [0.1x, 1x) | 0.11798548 |
| [1x, 2x) | 0.06873724 |
| [2x, 5x) | 0.04853986 |
| [5x, 10x) | 0.01514396 |
| [10x, 20x) | 0.00457178 |
| [20x, 50x) | 0.00234385 |
| [50x, 100x) | 0.00121998 |
| [100x, 250x) | 0.00092049 |
| [250x, 500x) | 0.00025081 |
| [500x, 1000x) | 0.00008344 |
| [1000x, 2500x) | 0.00002445 |
| [2500x, 5000x) | 0.00000271 |
| [5000x, 10000x) | 0.00000063 |
| 10000x (max win) | 0.00000024 |

SDK `rgs_verification` statistics:

- rtp: 0.962
- std: 15.347
- non_zero_hr: 3.849
- prob_nil: 0.7402
- hr_max: 4108589.174
- m2m: 0
- prob5k: 8.775e-07
- prob10k: 2.434e-07
- cvar: 299.524
- norm_etl10k: 0.002434
- num_events: 1000000

## Mode `bonus` (cost 100x)

Snow Globe split of features: 3 = 85.46%, 4 = 9.54%, 5 = 5.00%.

| Stratum | Probability | Books | Mean payout | Std dev | Hit | Max | Max-win books | RTP contribution |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Bought feature, 3 Snow Globes | 1 in 1 | 399,700 | 82.71x | 156.25 | 1.000 | 10,000.0x | 2 | 70.6804% |
| Bought feature, 4 Snow Globes | 1 in 10 | 350,000 | 134.81x | 232.13 | 1.000 | 10,000.0x | 2 | 12.8652% |
| Bought feature, 5 Snow Globes | 1 in 20 | 250,000 | 251.09x | 379.73 | 1.000 | 10,000.0x | 27 | 12.5544% |
| Max win 10,000x (free spins on the FRWCAP strip) | 1 in 100,000 | 300 | 10000.00x | 0.00 | 1.000 | 10,000.0x | 300 | 0.1000% |

Payout distribution (probability per round):

| Payout | Probability |
|---|---:|
| 0x | 0.00018477 |
| [0.1x, 1x) | 0.00194737 |
| [1x, 2x) | 0.00416380 |
| [2x, 5x) | 0.02448598 |
| [5x, 10x) | 0.05861944 |
| [10x, 20x) | 0.12773398 |
| [20x, 50x) | 0.29127891 |
| [50x, 100x) | 0.23250263 |
| [100x, 250x) | 0.18468887 |
| [250x, 500x) | 0.05084918 |
| [500x, 1000x) | 0.01765909 |
| [1000x, 2500x) | 0.00519754 |
| [2500x, 5000x) | 0.00055570 |
| [5000x, 10000x) | 0.00011252 |
| 10000x (max win) | 0.00002022 |

SDK `rgs_verification` statistics:

- rtp: 0.962
- std: 1.889
- non_zero_hr: 1.0
- prob_nil: 0.0001848
- hr_max: 49452.882
- m2m: 1.971
- prob5k: 0.0001327
- prob10k: 2.022e-05
- cvar: 34.889
- norm_etl10k: 0.002022
- num_events: 1000000
