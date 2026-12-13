# SNOWGLOBE: The Keeper's Wish -- Math Report

All figures are computed from the published, weighted lookup tables (`library/publish_files/lookUpTable_<mode>_0.csv`), which is exactly what the RGS samples. The confidence interval is the sampling error of the per-stratum mean payouts used to build the weights.

| Mode | Cost | RTP (lookup table) | 95% CI (model) | Hit freq | Std dev / cost | Max win (10,000x) | Books |
|---|---:|---:|---|---:|---:|---:|---:|
| base | 1x | 96.2000% | 95.4140% - 96.9860% | 1 in 5 | 13.11 | 1 in 1,988,959 | 1,000,000 |
| bonus | 100x | 96.2000% | 95.8214% - 96.5786% | 1 in 1 | 1.95 | 1 in 31,568 | 1,000,000 |

## Mode `base` (cost 1x)

Free spins trigger: 1 in 216.2 paid spins.
Snow Globe split of features: 3 = 85.00%, 4 = 12.00%, 5 = 3.00%.

| Stratum | Probability | Books | Mean payout | Std dev | Hit | Max | Max-win books | RTP contribution |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Base round, no free spins | 1 in 1 | 699,700 | 0.63x | 3.18 | 0.189 | 240.0x | 0 | 63.1600% |
| Free spins from 3 Snow Globes | 1 in 254 | 150,000 | 64.91x | 126.04 | 0.983 | 6,303.2x | 0 | 25.5230% |
| Free spins from 4 Snow Globes | 1 in 1,801 | 100,000 | 91.06x | 173.82 | 0.992 | 7,760.8x | 0 | 5.0550% |
| Free spins from 5 Snow Globes | 1 in 7,206 | 50,000 | 141.38x | 258.37 | 0.998 | 10,000.0x | 1 | 1.9620% |
| Max win 10,000x (free spins on the FRWCAP strip) | 1 in 2,000,000 | 300 | 10000.00x | 0.00 | 1.000 | 10,000.0x | 300 | 0.5000% |

Payout distribution (probability per round):

| Payout | Probability |
|---|---:|
| 0x | 0.80736982 |
| [0.1x, 1x) | 0.07204431 |
| [1x, 2x) | 0.04602714 |
| [2x, 5x) | 0.04154471 |
| [5x, 10x) | 0.01622385 |
| [10x, 20x) | 0.00956762 |
| [20x, 50x) | 0.00502819 |
| [50x, 100x) | 0.00125619 |
| [100x, 250x) | 0.00068994 |
| [250x, 500x) | 0.00017624 |
| [500x, 1000x) | 0.00005637 |
| [1000x, 2500x) | 0.00001400 |
| [2500x, 5000x) | 0.00000105 |
| [5000x, 10000x) | 0.00000008 |
| 10000x (max win) | 0.00000050 |

SDK `rgs_verification` statistics:

- rtp: 0.962
- std: 13.114
- non_zero_hr: 5.191
- prob_nil: 0.8074
- hr_max: 1988959.109
- m2m: 0
- prob5k: 5.817e-07
- prob10k: 5.028e-07
- cvar: 235.91
- norm_etl10k: 0.005028
- num_events: 1000000

## Mode `bonus` (cost 100x)

Snow Globe split of features: 3 = 35.46%, 4 = 35.46%, 5 = 29.07%.

| Stratum | Probability | Books | Mean payout | Std dev | Hit | Max | Max-win books | RTP contribution |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Bought feature, 3 Snow Globes | 1 in 3 | 399,700 | 65.81x | 131.84 | 0.983 | 7,387.9x | 0 | 23.3379% |
| Bought feature, 4 Snow Globes | 1 in 3 | 350,000 | 90.52x | 170.23 | 0.993 | 10,000.0x | 2 | 32.1030% |
| Bought feature, 5 Snow Globes | 1 in 3 | 250,000 | 139.35x | 251.74 | 0.998 | 10,000.0x | 4 | 40.5092% |
| Max win 10,000x (free spins on the FRWCAP strip) | 1 in 40,000 | 300 | 10000.00x | 0.00 | 1.000 | 10,000.0x | 300 | 0.2500% |

Payout distribution (probability per round):

| Payout | Probability |
|---|---:|
| 0x | 0.00915830 |
| [0.1x, 1x) | 0.01444136 |
| [1x, 2x) | 0.01741858 |
| [2x, 5x) | 0.05066686 |
| [5x, 10x) | 0.07726450 |
| [10x, 20x) | 0.13063920 |
| [20x, 50x) | 0.24974900 |
| [50x, 100x) | 0.19299831 |
| [100x, 250x) | 0.17242943 |
| [250x, 500x) | 0.05806014 |
| [500x, 1000x) | 0.02065129 |
| [1000x, 2500x) | 0.00584497 |
| [2500x, 5000x) | 0.00056528 |
| [5000x, 10000x) | 0.00008110 |
| 10000x (max win) | 0.00003168 |

SDK `rgs_verification` statistics:

- rtp: 0.962
- std: 1.954
- non_zero_hr: 1.009
- prob_nil: 0.009158
- hr_max: 31567.992
- m2m: 2.28
- prob5k: 0.0001128
- prob10k: 3.168e-05
- cvar: 33.829
- norm_etl10k: 0.003168
- num_events: 1000000
