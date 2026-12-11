# WINTERLIGHTS: THE MIDNIGHT CURRENT -- Math Report

All figures are computed from the published, weighted lookup tables (`library/publish_files/lookUpTable_<mode>_0.csv`). They are exactly what the RGS will sample. The confidence interval describes the sampling error of the per-stratum mean payouts used to build those weights.

| Mode | Cost | RTP (lookup table) | 95% CI (model) | Hit freq | Std dev / cost | Max win (10,000x) | Books |
|---|---:|---:|---|---:|---:|---:|---:|
| base | 1.0x | 96.2000% | 94.9171% - 97.4829% | 1 in 4 | 34.67 | 1 in 156,728 | 1,000,000 |
| ante | 1.25x | 96.2000% | 95.0652% - 97.3348% | 1 in 5 | 34.30 | 1 in 98,216 | 1,000,000 |
| superante | 2.0x | 96.2000% | 94.6585% - 97.7415% | 1 in 3 | 30.65 | 1 in 49,413 | 1,000,000 |

## Mode `base` (cost 1.0x)

Calibrated trigger probabilities: Mini 1 in 143.8, Mega 1 in 2,500, Mystery 1 in 40,000 (random features are evaluated only on rounds with fewer than 3 Scatters).

| Stratum | Probability | Books | Mean payout | Std dev | Hit | Max | Max-win share | RTP contribution |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Solstice Vault (3 Scatters) | 1 in 174 | 120,000 | 36.01x | 87.42 | 0.995 | 3,543.4x | 0.0000 | 20.6455% |
| Eternal Solstice (4 Scatters) | 1 in 3,199 | 80,000 | 314.85x | 1145.24 | 0.974 | 10,000.0x | 0.0074 | 9.8419% |
| Forbidden Star (5+ Scatters) | 1 in 112,500 | 50,000 | 2704.07x | 3206.77 | 1.000 | 10,000.0x | 0.1334 | 2.4036% |
| Mini Feature Spins | 1 in 145 | 80,000 | 11.55x | 82.51 | 0.623 | 10,000.0x | 0.0000 | 7.9789% |
| Mega Feature Spins | 1 in 2,515 | 80,000 | 209.18x | 1017.95 | 0.664 | 10,000.0x | 0.0060 | 8.3167% |
| Mystery -> No Bonus | 1 in 100,609 | 10,000 | 0.47x | 6.21 | 0.246 | 445.0x | 0.0000 | 0.0005% |
| Mystery -> Eternal Solstice | 1 in 100,609 | 30,000 | 320.70x | 1176.24 | 0.978 | 10,000.0x | 0.0081 | 0.3188% |
| Mystery -> Forbidden Star | 1 in 402,437 | 30,000 | 2656.69x | 3162.16 | 1.000 | 10,000.0x | 0.1279 | 0.6602% |
| Mystery -> Reserved (Mega Feature Spin) | 1 in 402,437 | 20,000 | 211.31x | 1028.04 | 0.664 | 10,000.0x | 0.0060 | 0.0525% |
| Base round (no feature) | 1 in 1 | 500,000 | 0.47x | 4.12 | 0.258 | 732.2x | 0.0000 | 45.9815% |

Feature frequencies:

- mini feature: 1 in 145
- mega feature: 1 in 2,515
- mega feature any: 1 in 2,500
- solstice vault scatter: 1 in 174
- eternal solstice scatter: 1 in 3,199
- forbidden star scatter: 1 in 112,500
- mystery bonus: 1 in 40,244
- forbidden star any: 1 in 87,922
- eternal solstice any: 1 in 3,100

Payout distribution (probability per round):

| Payout | Probability |
|---|---:|
| 0x | 0.73514258 |
| [0.1x, 1x) | 0.18027052 |
| [1x, 2x) | 0.04008393 |
| [2x, 5x) | 0.02363683 |
| [5x, 10x) | 0.00958549 |
| [10x, 20x) | 0.00533195 |
| [20x, 50x) | 0.00351640 |
| [50x, 100x) | 0.00134499 |
| [100x, 250x) | 0.00078138 |
| [250x, 500x) | 0.00017719 |
| [500x, 1000x) | 0.00006817 |
| [1000x, 2500x) | 0.00003872 |
| [2500x, 5000x) | 0.00001014 |
| [5000x, 10000x) | 0.00000534 |
| 10000x (max win) | 0.00000638 |

SDK `rgs_verification` statistics:

- rtp: 0.962
- std: 34.668
- non_zero_hr: 3.776
- prob_nil: 0.7351
- hr_max: 156728.266
- m2m: 0
- prob5k: 1.172e-05
- prob10k: 6.38e-06
- cvar: 401.09
- norm_etl10k: 0.0638
- num_events: 1000000

## Mode `ante` (cost 1.25x)

Calibrated trigger probabilities: Mini 1 in 220.8, Mega 1 in 2,000, Mystery 1 in 25,000 (random features are evaluated only on rounds with fewer than 3 Scatters).

| Stratum | Probability | Books | Mean payout | Std dev | Hit | Max | Max-win share | RTP contribution |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Solstice Vault (3 Scatters) | 1 in 117 | 120,000 | 36.04x | 88.03 | 0.995 | 3,955.4x | 0.0000 | 24.6202% |
| Eternal Solstice (4 Scatters) | 1 in 1,844 | 80,000 | 316.70x | 1148.85 | 0.973 | 10,000.0x | 0.0075 | 13.7379% |
| Forbidden Star (5+ Scatters) | 1 in 56,250 | 50,000 | 2702.28x | 3205.26 | 1.000 | 10,000.0x | 0.1333 | 3.8432% |
| Mini Feature Spins | 1 in 223 | 80,000 | 11.67x | 84.98 | 0.594 | 10,000.0x | 0.0000 | 4.1911% |
| Mega Feature Spins | 1 in 2,018 | 80,000 | 207.87x | 1015.03 | 0.641 | 10,000.0x | 0.0061 | 8.2390% |
| Mystery -> No Bonus | 1 in 63,074 | 10,000 | 0.42x | 3.50 | 0.189 | 162.0x | 0.0000 | 0.0005% |
| Mystery -> Eternal Solstice | 1 in 63,074 | 30,000 | 327.53x | 1198.67 | 0.976 | 10,000.0x | 0.0084 | 0.4154% |
| Mystery -> Forbidden Star | 1 in 252,296 | 30,000 | 2632.86x | 3149.75 | 1.000 | 10,000.0x | 0.1273 | 0.8348% |
| Mystery -> Reserved (Mega Feature Spin) | 1 in 252,296 | 20,000 | 204.72x | 1002.70 | 0.642 | 10,000.0x | 0.0056 | 0.0649% |
| Base round (no feature) | 1 in 1 | 500,000 | 0.51x | 4.41 | 0.201 | 548.2x | 0.0000 | 40.2528% |

Feature frequencies:

- mini feature: 1 in 223
- mega feature: 1 in 2,018
- mega feature any: 1 in 2,002
- solstice vault scatter: 1 in 117
- eternal solstice scatter: 1 in 1,844
- forbidden star scatter: 1 in 56,250
- mystery bonus: 1 in 25,230
- forbidden star any: 1 in 45,995
- eternal solstice any: 1 in 1,792

Payout distribution (probability per round):

| Payout | Probability |
|---|---:|
| 0x | 0.78997554 |
| [0.1x, 1x) | 0.12753300 |
| [1x, 2x) | 0.03233111 |
| [2x, 5x) | 0.02332753 |
| [5x, 10x) | 0.01198936 |
| [10x, 20x) | 0.00693460 |
| [20x, 50x) | 0.00466151 |
| [50x, 100x) | 0.00183522 |
| [100x, 250x) | 0.00100148 |
| [250x, 500x) | 0.00022993 |
| [500x, 1000x) | 0.00008975 |
| [1000x, 2500x) | 0.00005788 |
| [2500x, 5000x) | 0.00001489 |
| [5000x, 10000x) | 0.00000800 |
| 10000x (max win) | 0.00001018 |

SDK `rgs_verification` statistics:

- rtp: 0.962
- std: 34.298
- non_zero_hr: 4.761
- prob_nil: 0.79
- hr_max: 98215.994
- m2m: 0
- prob5k: 1.819e-05
- prob10k: 1.018e-05
- cvar: 425.494
- norm_etl10k: 0.08145
- num_events: 1000000

## Mode `superante` (cost 2.0x)

Calibrated trigger probabilities: Mini 1 in 27.4, Mega 1 in 400, Mystery 1 in 20,000 (random features are evaluated only on rounds with fewer than 3 Scatters).

| Stratum | Probability | Books | Mean payout | Std dev | Hit | Max | Max-win share | RTP contribution |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Solstice Vault (3 Scatters) | 1 in 174 | 120,000 | 36.21x | 89.11 | 0.995 | 4,107.4x | 0.0000 | 10.3813% |
| Eternal Solstice (4 Scatters) | 1 in 3,199 | 80,000 | 313.52x | 1144.52 | 0.974 | 10,000.0x | 0.0075 | 4.9002% |
| Forbidden Star (5+ Scatters) | 1 in 112,500 | 50,000 | 2707.57x | 3210.34 | 1.000 | 10,000.0x | 0.1336 | 1.2034% |
| Mini Feature Spins | 1 in 28 | 80,000 | 11.58x | 81.86 | 0.633 | 10,000.0x | 0.0000 | 21.0204% |
| Mega Feature Spins | 1 in 402 | 80,000 | 211.49x | 1023.83 | 0.675 | 10,000.0x | 0.0062 | 26.2758% |
| Mystery -> No Bonus | 1 in 50,305 | 10,000 | 0.56x | 3.42 | 0.267 | 113.8x | 0.0000 | 0.0006% |
| Mystery -> Eternal Solstice | 1 in 50,305 | 30,000 | 324.00x | 1186.21 | 0.979 | 10,000.0x | 0.0080 | 0.3220% |
| Mystery -> Forbidden Star | 1 in 201,218 | 30,000 | 2656.14x | 3162.88 | 1.000 | 10,000.0x | 0.1284 | 0.6600% |
| Mystery -> Reserved (Mega Feature Spin) | 1 in 201,218 | 20,000 | 216.11x | 1041.12 | 0.673 | 10,000.0x | 0.0060 | 0.0537% |
| Base round (no feature) | 1 in 1 | 500,000 | 0.66x | 5.36 | 0.277 | 1,080.0x | 0.0000 | 31.3825% |

Feature frequencies:

- mini feature: 1 in 28
- mega feature: 1 in 402
- mega feature any: 1 in 402
- solstice vault scatter: 1 in 174
- eternal solstice scatter: 1 in 3,199
- forbidden star scatter: 1 in 112,500
- mystery bonus: 1 in 20,122
- forbidden star any: 1 in 72,157
- eternal solstice any: 1 in 3,008

Payout distribution (probability per round):

| Payout | Probability |
|---|---:|
| 0x | 0.70475576 |
| [0.1x, 1x) | 0.17583859 |
| [1x, 2x) | 0.04813610 |
| [2x, 5x) | 0.03491166 |
| [5x, 10x) | 0.01655821 |
| [10x, 20x) | 0.00913572 |
| [20x, 50x) | 0.00611792 |
| [50x, 100x) | 0.00234926 |
| [100x, 250x) | 0.00145525 |
| [250x, 500x) | 0.00037587 |
| [500x, 1000x) | 0.00018285 |
| [1000x, 2500x) | 0.00011152 |
| [2500x, 5000x) | 0.00003310 |
| [5000x, 10000x) | 0.00001793 |
| 10000x (max win) | 0.00002024 |

SDK `rgs_verification` statistics:

- rtp: 0.962
- std: 30.653
- non_zero_hr: 3.387
- prob_nil: 0.7048
- hr_max: 49413.287
- m2m: 0
- prob5k: 3.817e-05
- prob10k: 2.024e-05
- cvar: 456.495
- norm_etl10k: 0.1012
- num_events: 1000000
