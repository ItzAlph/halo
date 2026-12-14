# Phase 30 — daily market regime selector
Protocol 66b5219f585b8464c17a2b40b60dea4f0077f927. Actual pinned Bitstamp mirror prices, same Phase 19 input, no new market observations. 192 scenarios, 128 baseline return/drawdown comparisons reproduced exactly (same accounting convention, not independent simulator). Results computed in JS. No Binance funding inputs, no actual model inference, new data, training or prospective observation.
| Strategy | 2021–Nov28 2026 compounded reset base | Stress | 2026 base | 2026 stress | 2026 base DD |
|---|---:|---:|---:|---:|---:|
| Fixed SMA | +631.30% | +384.87% | +19.65% | +8.75% | 19.86% |
| Momentum | +382.07% | +55.84% | +15.31% | +14.43% | 16.79% |
| Equal blend | +541.44% | +195.12% | +18.09% | +12.03% | 16.65% |
| Daily regime | +658.76% | +202.41% | +14.14% | -3.79% | 21.39% |
| Passive reset | +158.37% | +153.76% | -37.92% | -38.11% | 46.49% |
Adaptive beat SMA at base compounded return but not under stress; 2022 base -42.30%, stress -51.09%, 2024 stress -11.18%. 2026 choices cash 113, SMA 175, momentum 43; these count classifier choices, not positions or trades. The blend is a useful comparator, not qualified. Adaptive selector rejected as robust improvement. No thresholds tuned within this test, but repeated research on inspected history is adaptive and subject to selection bias. No evidence of independent edge; no live release. 
Next: cease adding thresholds to the same history in lieu of fresh evidence. Obtain rights-cleared new data, validate actual capture timing and fees, and preserve prospective holdout. Phase 19 protocol unchanged. Chart generated from saved report; rendering and latest CI not yet verified. 
