# Phase 22 — exposure and regime diagnostics
Protocol bf40197dd73a9cc8cf6af8174ce49186dea63492. Same pinned BTC/ETH Bitstamp spot and Binance daily aggregate funding proxy as Phase 21; no new data. 336 scenarios computed, all 96 Phase 21 ensemble/risk returns and drawdowns reproduced within 6.20e-14. Exact gross matching discrepancy <= 1.12e-15. No complete Node suite run. Annual reset windows. 2026 Jan1-Nov1 only.
| Year | Dynamic risk | Matched gross (ex post) | Regime + risk | Regime + risk stressed |
|---|---:|---:|---:|---:|
| 2021 | 10.68% | 10.71% | 8.00% | 12.21% |
| 2022 | -3.33% | -3.02% | 2.87% | -1.42% |
| 2023 | 15.32% | 15.47% | 10.62% | 8.92% |
| 2024 | 9.01% | 4.96% | 10.75% | 2.24% |
| 2025 | 9.89% | 10.13% | 6.74% | 0.55% |
| 2026 | 12.40% | 9.21% | 7.15% | 4.52% |
Risk beats exact matched gross in 2/6 base windows and 3/6 combined stress windows. 2026 risk vs matched gross DD 3.61% vs 5.22%; annual log vol 9.69% vs 9.20%; hence gross matching not volatility matching. Matched gross uses full-window information and cannot be deployed. Lagged gross is causal by year; 2021 starts .5. Regime + risk is positive all six base periods but loses 2022 under stress (-1.42%). Its 2026 base DD 2.84%, stressed DD 3.11%, mean target gross 9.06%; dynamic risk gross 17.87%. Do not infer regime alpha independently from exposure. No tuning, but adaptive research after prior results; no confirmatory evidence. No actual futures P&L, fills, settlement marks, margin, collateral return, cash yield or executable price verification. No model integration or real trades. Raw data not copied; rights unresolved.
Next: prioritize actual same-venue data and prospective paper engine; retain Phase 19 frozen spot protocol. Separate independent regime/risk forward protocol required before new candidate paper evaluation.
