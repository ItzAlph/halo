# Phase 20 — bearish exposure proxy results
Protocol 6766f54143d1de14deb08e5169898fd0acfb425a. Source pinned mirror thatssoheil/crypto-macro-analysis commit 48cd58ecef16949f16f20b39c009c38062be2795. Actual historical Bitstamp spot OHLC and Binance daily funding aggregates, combined as a cross-venue derivative proxy. Source identities and exact blob hashes recorded in JSON. Actual accessible Bybit perpetual daily candles end Dec 4 2025, so were not used. Funding ends Oct 31 2026; final exit Nov 1 open. No actual futures execution, settlement notionals, basis movements, intraday liquidation or maintenance tiers, collateral yield or actual fee tiers. All 288 scenarios computed in JS tool runtime, 0 proxy intraday equity guard breaches; this does not establish absence of liquidation risk. No live orders or Aurora inference. Complete Node suite not run. No independent numerical parity test of this new code.
## Results
| Year | Symmetric 50 SMA | Short-only | 50/200 agreement | Relative L/S | Matched long-only |
|---|---:|---:|---:|---:|---:|
| 2021 | 23.25% | -16.47% | 13.45% | 11.78% | 46.22% |
| 2022 | -14.16% | 10.77% | 6.28% | 6.97% | -22.67% |
| 2023 | 26.27% | -7.91% | 19.89% | -5.04% | 37.03% |
| 2024 | -0.79% | -15.07% | 8.28% | -10.96% | 16.35% |
| 2025 | 37.86% | 15.10% | 12.55% | 1.93% | 19.44% |
| 2026 to Nov 1 | 26.02% | 14.75% | 18.01% | -3.92% | 9.72% |
Base cost 10 bps per traded notional, prior close signal next open, signed proxy funding. Stress 25 bps, extra day delay, adverse absolute funding: 2026 +12.20%, +7.65%, +8.58%, -9.20%, +4.14% respectively. 2022 stress -28.56%, -0.42%, -7.00%, -12.40%, -28.49% respectively. Agreement arm positive all six base years but negative 2022 and 2024 under combined stress. Short-only is not robust standalone. The relative two-asset arm failed in 2026. No candidate promotion; all years are retrospectively inspected and strategy design is adaptive across phases. Funding proxy uses start-of-day notional, not actual exchange settlement marks. Marked drawdown is sampled at opens, simultaneous daily adverse extremes used only for simplified equity guard. Absolute daily aggregate funding stress does not bound actual intraday transfers. A 50% gross target is not an exchange-specific leverage or safety guarantee. No independent data rights clearance; do not publish raw source datasets.
## Next
Acquire same-venue linear perpetual OHLC and actual funding settlement marks, verify accounting independently, compare actual fills, collateral and margin. Keep Phase 19 prospective spot rules frozen, no modifications from these results. Evaluate distinct bearish candidate in a separate future preregistered paper study. No proven edge or trade recommendation.
