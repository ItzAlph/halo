# Phase 29 — evidence gate and lagged selection diagnostic
Protocol dd8a36efb0b3f933028031ff483cb66a5c66278c; source Phase 19 annual-robustness-v19.json blob 4972ccd67005758c2c131f23969fd268e9849279. No new data, no Binance-derived inputs in this calculation, no model inference or real trades. Both spot candidates have positive base and stress 2026 returns but all adjusted lower bounds remain nonpositive; prospective evidence, rights and execution verification unresolved. Hard-coded fail-closed release state; no tool or user-supplied flag can promote a strategy. Not a replacement for Phase 19 paper protocol. 
## Selection diagnostic
Previous two complete annual reset periods only; candidate must be positive in both stressed periods, score is worse of the two. Choices: 2021 SMA, 2022 momentum, 2023 cash, 2024 cash, 2025 SMA, 2026 SMA. Annual-reset compounding includes repeated liquidation and entry costs; does not reconstruct daily portfolio drawdown. Results from Jan 2021 to Nov 28 2026:
| Arm | Base | Stress |
|---|---:|---:|
| Selector | +232.89% | +118.32% |
| Fixed SMA | +631.30% | +384.87% |
| Fixed momentum | +382.07% | +55.84% |
| Passive reset | +158.37% | +153.76% |
| Cash | 0% | 0% |
Selector misses 2023/2024 recovery after 2022 and loses money in 2022. Underperforms fixed SMA in both cost settings and passive under stress. Reject as superior selector; preserve failure. Causal annual lookup but design is retrospective on inspected history, not independent walk-forward proof. No optimization. Ten synthetic/data integrity assertions executed in JS on saved report; full CI to be checked separately.
## Next
Need new rights-cleared market data and genuinely unseen prospective evaluation; avoid selecting on these annual outcomes. Candidate gate prevents unsupported release claims; does not prove trading skill. 
