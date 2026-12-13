# Phase 18 results — actual historical input, diagnostic only
Protocol af54d5b1eb2e2409efb6dc68ae57c5bb684d6bf4. Source repository https://github.com/thatssoheil/crypto-macro-analysis/tree/48cd58ecef16949f16f20b39c009c38062be2795/data/macro_dataset, mirrored Bitstamp BTCUSD and ETHUSD daily candles. Source blobs and complete 40 scenarios in spot-replay-2026-v18.json. Data received through GitHub; original exchange API DNS failed. No raw data republished. Mirror source/rights not independently confirmed; Nov 29 incomplete excluded. Fixed survivor universe, no shorts/funding, no real Hyperliquid replication. Both series have complete daily grids within the two study periods and 365-day warmups. Exact source functions ran in JS tool environment. Separate weight-based bisection accounting parity passed 40/40 cases; max return discrepancy 3.241851231905457e-13, max drawdown discrepancy 1.0769163338864018e-14. This is numerical cross-check, not independent data or strategy confirmation. Node CLI and full repository suite not run.

| Arm | 2023–2025 (10bps) | 2026 Jan1–Nov28 (10bps) | 2026 (25bps) | 2026 (25bps + extra day delay) | 2026 drawdown (10bps) |
|---|---:|---:|---:|---:|---:|
| Cash | 0% | 0% | 0% | 0% | 0% |
| Passive BTC/ETH | +290.82% | -37.92% | -38.11% | -38.11% | 46.49% |
| 20/10 channel | +60.92% | -14.09% | -15.57% | -13.07% | 22.47% |
| 14-day relative momentum | +140.87% | +15.31% | +4.76% | +14.43% | 16.79% |
| 50-day SMA half sleeves | +300.06% | +19.65% | +17.04% | +8.75% | 19.86% |

The SMA is the more consistent historical diagnostic across these fixed stress scenarios and both periods; momentum is sensitive to turnover and timing (2023–25 stressed 25bps+delay -13.98%). No significance or risk-adjusted excess test, no independent prospective sample, no executable spread or liquidity evidence, no market-neutral claim. Cash modeled at zero yield, so excess over real cash yield is not computed. Daily open price fills are illustrative; drawdown sampled at opens; spreads and slippage approximated by flat cost. The two positive 2026 arms are research candidates only. No selection/promotion to live; no trades or weights changed.

Reproduce: retrieve the pinned CSV blobs privately with rights verified, import parse18 and study18 from spot-replay-2026.mjs and replayParity18 from spot-replay-parity.mjs, run both date windows and compare all report scenarios. Future validation must freeze the exact two candidate rules now, collect new data from after Dec 13, 2026, include actual fees and spread, cash yield, intraday drawdown, no revisions to the rule or universe during evaluation, and compare with passive/cash. Full 30-asset Hyperliquid study remains blocked by direct API network access and historical listing/funding data.
