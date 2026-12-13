# Phase 16 — capital hurdle results

Protocol f5a07b008351442077d6e9b93458baadac96eebd; input Phase 13 JSON blob 3d488989fbc68145dd1912a7eb76928e38f21d99. 13 synthetic software assertions executed in JS; 648 retrospective arithmetic scenarios computed. No new market history, no model integration or live trades. Fixed reference illustration: 50% collateral per derivative notional, 10 bps fee and 2 bps modeled spread/slippage per execution, 3% annual active-capital cash hurdle. These are assumptions, not verified fees or current cash yields.

| Period | Arm | Annualized gross funding / reserved capital | Annualized excess cash-flow budget / reserved capital | Additional P&L needed (bps of derivative notional, full period) |
|---|---|---:|---:|---:|
| 2020-01-01–2022-12-31 | continuous | 11.62% | 8.51% | 0.0 |
| 2020-01-01–2022-12-31 | conditional | 11.57% | 7.69% | 0.0 |
| 2023-01-01–2024-12-31 | continuous | 6.61% | 3.45% | 0.0 |
| 2023-01-01–2024-12-31 | conditional | 6.57% | 3.04% | 0.0 |
| 2025-01-01–2026-04-30 | continuous | 2.65% | -0.59% | 117.7 |
| 2025-01-01–2026-04-30 | conditional | 2.67% | -1.07% | 211.5 |

Periods annualized on complete weeks only; arithmetic annualization without compounding. No basis convergence/divergence, real trading P&L, mark risk, variable notional, liquidation losses, collateral income or execution uncertainty included. Spread/slippage proxy is per execution, not observed quotes. Idle cash yield cancels by assumption; cost hurdle measures incremental budget relative to cash. Nothing qualifies as a profitable strategy. The most recent inspected funding period can fall short even before basis losses under central assumptions; a favorable basis contribution could improve the budget, but is unmeasured. Do not treat it as an actual portfolio or trade recommendation.

Reproduce from authorized local report: node --input-type=module -e "import {frontier16,tests16} from './funding-frontier.mjs'; import {readFileSync} from 'node:fs'; console.log(tests16(),JSON.stringify(frontier16(JSON.parse(readFileSync('funding-carry-v13.json','utf8')))))". Exact functions executed here in JS, Node CLI and all-phase runner not executed. Existing data rights remain unresolved.

Next: synchronized same-venue spot and perp quote replay; test causal entry selection and basis convergence with costs, matched cash/continuous hedge benchmarks, independent forward validation. Do not pick the best scenario from this grid or use repeated historical outcomes as fresh holdout evidence.
