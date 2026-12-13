# SNOWGLOBE: The Keeper's Wish -- Math Report

All figures are computed from the published, weighted lookup tables (`library/publish_files/lookUpTable_<mode>_0.csv`), which is exactly what the RGS samples. The confidence interval is the sampling error of the per-stratum mean payouts used to build the weights.

| Mode | Cost | RTP (lookup table) | 95% CI (model) | Hit freq | Std dev / cost | Max win (10,000x) | Books |
|---|---:|---:|---|---:|---:|---:|---:|
| base | 1x | 96.2000% | 95.6696% - 96.7304% | 1 in 3 | 14.82 | 1 in 4,213,524 | 1,000,000 |
| bonus | 100x | 96.2000% | 95.7915% - 96.6085% | 1 in 1 | 1.87 | 1 in 55,081 | 1,000,000 |

## Mode `base` (cost 1x)

Free spins trigger: 1 in 210.1 paid spins.
Snow Globe split of features: 3 = 85.00%, 4 = 12.00%, 5 = 3.00%.

| Stratum | Probability | Books | Mean payout | Std dev | Hit | Max | Max-win books | RTP contribution |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Base round, no free spins | 1 in 1 | 699,700 | 0.52x | 1.72 | 0.285 | 144.6x | 0 | 51.6099% |
| Free spins from 3 Snow Globes | 1 in 247 | 150,000 | 82.31x | 162.99 | 1.000 | 10,000.0x | 3 | 33.3028% |
| Free spins from 4 Snow Globes | 1 in 1,751 | 100,000 | 132.74x | 232.26 | 1.000 | 10,000.0x | 4 | 7.5817% |
| Free spins from 5 Snow Globes | 1 in 7,003 | 50,000 | 250.75x | 375.56 | 1.000 | 10,000.0x | 3 | 3.5806% |
| Max win 10,000x (free spins on the FRWCAP strip) | 1 in 8,000,000 | 300 | 10000.00x | 0.00 | 1.000 | 10,000.0x | 300 | 0.1250% |

Payout distribution (probability per round):

| Payout | Probability |
|---|---:|
| 0x | 0.71141620 |
| [0.1x, 1x) | 0.13353640 |
| [1x, 2x) | 0.07957076 |
| [2x, 5x) | 0.05122164 |
| [5x, 10x) | 0.01511366 |
| [10x, 20x) | 0.00444108 |
| [20x, 50x) | 0.00232291 |
| [50x, 100x) | 0.00116886 |
| [100x, 250x) | 0.00087250 |
| [250x, 500x) | 0.00023227 |
| [500x, 1000x) | 0.00007711 |
| [1000x, 2500x) | 0.00002325 |
| [2500x, 5000x) | 0.00000257 |
| [5000x, 10000x) | 0.00000056 |
| 10000x (max win) | 0.00000024 |

SDK `rgs_verification` statistics:

- rtp: 0.962
- std: 14.821
- non_zero_hr: 3.465
- prob_nil: 0.7114
- hr_max: 4213524.465
- m2m: 0
- prob5k: 8.006e-07
- prob10k: 2.373e-07
- cvar: 287.001
- norm_etl10k: 0.002373
- num_events: 1000000

## Mode `bonus` (cost 100x)

Snow Globe split of features: 3 = 83.23%, 4 = 11.77%, 5 = 5.00%.

| Stratum | Probability | Books | Mean payout | Std dev | Hit | Max | Max-win books | RTP contribution |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Bought feature, 3 Snow Globes | 1 in 1 | 399,700 | 81.55x | 151.77 | 1.000 | 10,000.0x | 1 | 67.8681% |
| Bought feature, 4 Snow Globes | 1 in 8 | 350,000 | 133.27x | 228.90 | 1.000 | 10,000.0x | 2 | 15.6906% |
| Bought feature, 5 Snow Globes | 1 in 20 | 250,000 | 250.83x | 379.73 | 1.000 | 10,000.0x | 27 | 12.5413% |
| Max win 10,000x (free spins on the FRWCAP strip) | 1 in 100,000 | 300 | 10000.00x | 0.00 | 1.000 | 10,000.0x | 300 | 0.1000% |

Payout distribution (probability per round):

| Payout | Probability |
|---|---:|
| 0x | 0.00019627 |
| [0.1x, 1x) | 0.00214528 |
| [1x, 2x) | 0.00432551 |
| [2x, 5x) | 0.02499043 |
| [5x, 10x) | 0.05878904 |
| [10x, 20x) | 0.12739596 |
| [20x, 50x) | 0.29055006 |
| [50x, 100x) | 0.23213082 |
| [100x, 250x) | 0.18484483 |
| [250x, 500x) | 0.05104274 |
| [500x, 1000x) | 0.01771481 |
| [1000x, 2500x) | 0.00519508 |
| [2500x, 5000x) | 0.00055788 |
| [5000x, 10000x) | 0.00010313 |
| 10000x (max win) | 0.00001815 |

SDK `rgs_verification` statistics:

- rtp: 0.962
- std: 1.873
- non_zero_hr: 1.0
- prob_nil: 0.0001963
- hr_max: 55081.466
- m2m: 1.971
- prob5k: 0.0001213
- prob10k: 1.815e-05
- cvar: 34.212
- norm_etl10k: 0.001815
- num_events: 1000000
