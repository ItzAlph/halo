# Phase 21 — multi-strategy ensemble proxy results
Protocol e72048f5df8f5ca882bf7573f6c280b7ca00a15c. Source pinned to thatssoheil/crypto-macro-analysis commit 48cd58ecef16949f16f20b39c009c38062be2795. Actual Bitstamp BTC/ETH spot OHLC and Binance daily funding sums, cross-venue derivative proxy only. 432 annual-reset scenarios computed in JS tool runtime. Independent weight-based accounting and fixed-point fee solver reproduced all 288 Phase 20 scenarios within 4.974e-14 maximum absolute return/drawdown difference. This is arithmetic verification, not independent market evidence. No full Node suite, exchange fills, actual futures P&L, margin/liquidation, or actual Aurora inference.
| Year | Ensemble return | Risk-controlled return | Risk-controlled open DD | Risk-controlled stressed return |
|---|---:|---:|---:|---:|
| 2021 | 32.42% | 10.68% | 6.56% | 13.94% |
| 2022 | -8.86% | -3.33% | 7.25% | -10.48% |
| 2023 | 26.33% | 15.32% | 7.65% | 14.26% |
| 2024 | 9.38% | 9.01% | 10.28% | -0.29% |
| 2025 | 20.99% | 9.89% | 5.40% | 2.58% |
| 2026 to Nov 1 | 16.18% | 12.40% | 3.61% | 8.86% |
Base 10bps, next open, signed funding proxy. Stress 25bps, extra day delay, absolute adverse funding. 2026 stressed DD 5.59% for risk variant, 12.79% for standard ensemble. 2026 mean gross exposure 17.87% risk vs 31.33% ensemble; lower exposure explains some risk reduction, no risk-matched proof of superior alpha. Risk multiplier is based on trailing 30-day equal-weight underlying asset volatility, not strategy volatility, and can only reduce exposure. Risk-controlled model remains negative in 2022 and 2024 combined stress. No candidate promotion. Prior periods inspected; adaptive research, survivor universe, unknown derivative basis and actual execution, no cash yield, daily open sampled drawdowns. No guarantee of actual profitability. Source rights not independently confirmed. No raw source data copied. No live trades.
Next: evaluate against exposure-matched and lagged-volatility baselines; get synchronized same-venue perpetual candles/funding and prospective data. Do not change Phase 19 frozen spot protocol.
