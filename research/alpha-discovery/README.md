# Aurora Alpha Discovery
**Independent crypto strategy research, portfolio risk and evidence-driven AI evaluation**

[Research branch](https://github.com/ItzAlph/halo/tree/research/alpha-discovery) · [Verified CI run](https://github.com/ItzAlph/halo/actions/runs/49176750397) · [Full phase history](#research-history) · [Reproduction](#reproduce)

> **RESEARCH ONLY — 2026-12-13.** No verified profitable edge, no actual Aurora inference, no observed prospective paper session, no live trading. Historical simulated returns and cross-venue derivatives proxies are separate evidence classes. Do not treat these figures as expected future returns or an investment recommendation.

![Engineering verification: 223 regression assertions and 5 filesystem checks, 18 reports, zero prospective sessions](assets/verification.svg)

## ProfitQuarry — product prototype

![Verified local video and caption intake](assets/profitquarry-video-intake.svg)

Phase 44 adds private FFmpeg audio preparation and SRT/WebVTT caption intake with millisecond provenance and confirmed-claim audit. Actual generated-video conversion and authored caption tests passed; no ASR inference. [Phase 44](PHASE-44.md).

![Model Arena mock integration results](assets/profitquarry-model-arena.svg)

Phase 43 compares up to four configured local runtimes on identical tasks, tracks errors, token usage, estimated costs and latency, and prevents automatic approvals. Verified 75 mock HTTP requests and 15 assertions; no actual model scores. [Phase 43](PHASE-43.md) · [CI](https://github.com/ItzAlph/halo/actions/runs/49197491511).

![Approved ProfitQuarry logo — repository display copy](assets/profitquarry-logo-preview.jpg)

![Authored extraction challenge results](assets/profitquarry-extraction-benchmark.svg)

Phase 42 adds the approved logo display copy and a 25-case authored extraction challenge. Exact baseline: 7/13 supported candidates, 12/12 unsupported abstentions; no actual AI model score. [Phase 42](PHASE-42.md).

![Local model review architecture](assets/profitquarry-model-review.svg)

Phase 41 adds a loopback inference adapter, exact-span model proposal validation and source-hash-bound human review before audit. Mock inference only; actual model accuracy unverified. [Phase 41](PHASE-41.md).

![ProfitQuarry source-to-audit workflow](assets/profitquarry-source-workflow.svg)

Phase 40 renames the commercial product ProfitQuarry (working name; clearance pending) and adds a conservative structured transcript extractor with timestamp/line evidence, missing-rule and conflict rejection, explicit confirmation, source hashing and private report export. Aurora remains the research engine. [Phase 40](PHASE-40.md).

![Synthetic strategy evidence report](assets/strategy-evidence-lab.svg)

Phase 39 ships a bounded six-hypothesis discovery core and confirmed-claim fact checker, with a private browser prototype on [strategy discovery](https://github.com/ItzAlph/halo/tree/business/01-ai-strategy-discovery/research/business/prototype) and [strategy fact checker](https://github.com/ItzAlph/halo/tree/business/03-ai-strategy-fact-checker/research/business/prototype). Same pinned core, synthetic test results only. [Phase 39](PHASE-39.md).

## Executive summary

The project extends Aurora-R1 with deterministic research tools, cost-aware simulation, independent accounting, portfolio construction and a prospective paper framework. The original model benchmark is not evidence of positive alpha. Our first positive historical spot results appeared in Phase 18; subsequent tests revealed cost sensitivity, bear-market losses and unresolved statistical uncertainty. The latest verified engineering run ([49182628755](https://github.com/ItzAlph/halo/actions/runs/49182628755)) passed 233 research assertions and five distinct filesystem checks on Linux with Node 22, at commit b73b369. The older verification graphic is a Phase 26 snapshot. No new market observations were collected after Phase 18/20 inputs. The current visuals describe saved results, not a live dashboard.

## Original Aurora failure audit

![Aurora benchmark failure breakdown](assets/aurora-failure-audit.svg)

Only 7/60 original equity benchmark cases were both profitable and benchmark-beating. 36/60 were nonpositive on both measures. This is a saved benchmark audit, not new crypto performance. [Phase 28](PHASE-28.md) · [Audit JSON](aurora-benchmark-audit-v28.json).

**Data rights gate:** Binance Vision terms dated Aug 26, 2026 restrict commercial use and derivative redistribution. Existing mirror-derived research is not cleared for commercial use, training, or deployment; do not ingest more without rights review.

## Spot strategies | Jan 1–Nov 28, 2026

![Monthly sampled spot equity curves, including both positive candidates and failed channel breakout](assets/spot-equity-2026.svg)

| Fixed rule | Net simulated return | Max sampled drawdown | 25 bps + extra day delay |
|---|---:|---:|---:|
| 50-day SMA, half sleeves | +19.65% | 19.86% | +8.75% |
| 14-day positive relative momentum | +15.31% | 16.79% | +14.43% |
| 20/10 channel breakout | -14.09% | 22.47% | -13.07% |
| BTC/ETH equal initial buy and hold | -37.92% | 46.49% | -38.11% |
| Cash, zero yield | 0.00% | 0.00% | 0.00% |

Base scenario: 10 bps per dollar traded, previous completed close signal, next candle open, final liquidation. Bitstamp BTC/USD and ETH/USD daily OHLCV mirror. See [Phase 18](PHASE-18.md), [fixed protocol](PHASE-18-PROTOCOL.md), [report JSON](spot-replay-2026-v18.json).

![Annual spot results 2019–2026 including 2022 losses](assets/annual-spot.svg)

Both positive candidates were positive in seven of eight annual reset periods at base cost. SMA was positive seven of eight under combined stress; momentum five of eight. **All eight multiplicity-adjusted bootstrap intervals in Phase 19 include zero.** Neither passed the descriptive uncertainty hurdle. See [annual robustness](PHASE-19.md) and [complete report](annual-robustness-v19.json).

## Derivatives proxy | Jan 1–Nov 1, 2026

**Not actual futures P&L.** Bitstamp spot changes are combined with Binance daily funding aggregates. No derivative basis, exact settlement notionals, executable futures quotes, collateral yield, or exchange liquidation mechanics. Base 10 bps, stress 25 bps plus extra day delay and adverse absolute aggregate funding.

| Strategy | Base return | Base sampled DD | Combined stress |
|---|---:|---:|---:|
| Symmetric 50-day long/short | +26.02% | 16.07% | +12.20% |
| 50/200 trend agreement | +18.01% | 12.09% | +8.58% |
| Short-only trend | +14.75% | 12.09% | +7.65% |
| Dollar-neutral relative momentum | -3.92% | 8.56% | -9.20% |
| Four-rule ensemble | +16.18% | 9.05% | +9.09% |
| Dynamic risk ensemble | +12.40% | 3.61% | +8.86% |
| Regime + dynamic risk | +7.15% | 2.84% | +4.52% |

![Portfolio stress, drawdown and average gross exposure](assets/proxy-stress-2026.svg)

![Six annual portfolio base and stress results](assets/proxy-annual.svg)

Regime plus risk is positive six of six base periods, five of six under stress; 2022 remains negative under combined stress. Dynamic sizing beats same-period matched gross only two of six base periods. Matching average gross is not matching volatility or beta; the ex-post comparator is not deployable. No promotion. [Phase 20](PHASE-20.md) · [Phase 21](PHASE-21.md) · [Phase 22](PHASE-22.md).

## Strategy selection and qualification

![Annual lagged selector versus fixed benchmarks](assets/selection-diagnostic.svg)

The two-year lagged selector failed to improve on fixed SMA and missed the 2023–2024 recovery. It returned +232.89% base / +118.32% stress versus +631.30% / +384.87% for fixed SMA across the 2021–Nov 28, 2026 annual-reset simulation. Neither candidate qualifies for release. [Phase 29](PHASE-29.md) · [Selection JSON](candidate-selection-v29.json). These are compounded annual retrospective outcomes, not a fresh walk-forward test.

## Daily regime diagnostic

![Daily regime stress sensitivity](assets/daily-regime.svg)

Phase 30: 192 retrospective spot cases, exact parity with 128 prior baseline results. Adaptive daily selection slightly outperformed fixed SMA in compounded base results but lagged badly under stress and lost 3.79% under 2026 stress. Not a robust improvement. [Report](PHASE-30.md) · [Data](daily-regime-v30.json).

## Authorized dataset intake

Phase 31 introduces a private, fail-closed dataset contract and fixed-rule venue replication runner. Twelve intake checks passed in JS; no licensed new data acquired. See [provider rights review and local commands](PHASE-31.md) and [blocked example manifest](dataset-manifest-example.json). Public API access is not a commercial data license. 

## Independent replay verification

Phase 32: [verified CI](https://github.com/ItzAlph/halo/actions/runs/49184006700) passed 245 regression, five filesystem and 12 grouped synthetic end-to-end checks. Subsequent source classification hardening requires explicit synthetic/historical labels; new CI pending. No new market data. [Phase 32 report and licensing inquiry draft](PHASE-32.md).

## Coinbase market data

![Private Coinbase collection architecture](assets/coinbase-pipeline.svg)

Phase 34 adds private paginated collection, normalized files, manifest and receipt, and mock HTTP-to-replay integration tests. [Collection commands and verification](PHASE-34.md). Actual data collection requires written permission; no real data acquired.

Phase 33 adds a read-only Coinbase Exchange adapter (BTC-USD and ETH-USD daily candles and level-1 book), private six-column OHLCV intake and explicit AI written-consent checks. 14 adapter fixture assertions and 20 intake assertions executed in JS; no actual Coinbase market data collected. [Integration notes](PHASE-33.md) · [Blocked manifest](coinbase-manifest-example.json).

## Coinbase real-time streaming

![Coinbase streaming state machine](assets/coinbase-streaming.svg)

Phase 36 adds bounded read-only level2_batch/heartbeat diagnostics, exact decimal book maintenance, freshness and skew checks, and fail-closed state invalidation. No live connection made; 18 state fixture checks executed; transport CI verification pending. [Streaming report](PHASE-36.md).

## Market microstructure

![Synthetic prediction calibration](assets/microstructure-prediction.svg)

Phase 38 tested 384 synthetic train/test experiments, 192,000 test opportunities: weak predictable returns did not cover costs, while a deliberately planted strong signal did. This is software calibration, not discovered alpha. [Protocol](PHASE-38-PROTOCOL.md) · [Report](PHASE-38.md) · [Saved results](microstructure-prediction-v38.json).

![Synthetic displayed liquidity and hypothetical cost fixture](assets/microstructure-depth.svg)

Phase 37 adds spread, imbalance, microprice, depth bands and static displayed-depth sweep costs. Fifteen fixture assertions executed; no actual market observations or executable fills. [Report](PHASE-37.md) · [Synthetic result](microstructure-fixture-v37.json).

## Multi-asset research

![Eight-asset research architecture](assets/multiasset-research.svg)

Phase 35 extends Coinbase collection and fixed-rule research to BTC, ETH, SOL, XRP, ADA, AVAX, LINK and DOGE. Five arms, 20 cost/delay scenarios, 14 simulator fixture checks. No actual eight-asset history or new market results. [Protocol](PHASE-35-PROTOCOL.md) · [Implementation and operator commands](PHASE-35.md).

## Funding feasibility

![Gross funding and excess cash-flow budget deteriorate over three historical windows](assets/funding-economics.svg)

The latest funding cash-flow budget is negative after the central illustrative cash hurdle. This is not a hedged strategy backtest. [Phase 13](PHASE-13.md) · [Phase 16](PHASE-16.md).

## Architecture and release gates

![Architecture diagram with implemented components and blocked gates](assets/architecture.svg)

| Component | Evidence / status |
|---|---|
| Historical signal and portfolio simulator | Implemented; tested on pinned historical mirrors and fixtures |
| Independent accounting | 40 spot, 288 bearish and 96 ensemble parity comparisons; overlapping tests, not independent market samples |
| Research registry | 18 allowlisted reports, no order tools |
| Paper execution | 181 synthetic events, no prospective observations |
| Persistent journal | SHA-256, Linux filesystem tests pass; production crash/rewrite protection incomplete |
| Bitstamp capture | Read-only adapter; live request unverified, DNS blocked in prior environment |
| Model evaluation | Eight known-answer fixture cases; loopback adapter authored, actual inference not run |
| Prospective protocol | Phase 19 frozen, timing incompatibility identified in Phase 25; v2 proposed, not activated |
| Live execution | Not implemented or authorized |

## Reproduce

From this branch, use Node.js 22. No npm dependencies for the research suite and charts.

```sh
cd research/alpha-discovery
node run-all-tests.mjs
node test-paper-store.mjs
node generate-visuals.mjs
node generate-audit-visual.mjs
node generate-selection-visual.mjs
node generate-regime-visual.mjs
node generate-microstructure-visual.mjs
node generate-prediction-visual.mjs
```

The SVG generator uses committed report JSON; it does not fetch raw data. Historical replay itself requires authorized input, the exact pinned source revisions and assumptions in the protocols. Do not commit raw third-party datasets, credentials or private strategy details to this public fork. No model server is started by these commands. [Visual provenance](VISUALS.md) · [Phase 26](PHASE-26.md).

## Research history

| Phase | Evidence / result |
|---|---|
| [1](PHASE-1.md) | Synthetic signal discovery prototype |
| [2](PHASE-2.md) | First historical diagnostic |
| [3–7](PHASE-3-7.md) | Intraday events, walk-forward, volume profiles, ingestion and tools |
| [8](diversified-etf-v8.json) | Diversified ETF historical diagnostic (result JSON) |
| [9](funding-feature-v9.json) | Lagged funding feature diagnostic (result JSON) |
| [10](PHASE-10.md) | Hourly source failed data-quality gate |
| [11](PHASE-11.md) | Signed-volume candidate failed selection |
| [12](PHASE-12.md) | Synthetic null-control calibration |
| [13](PHASE-13.md) | Funding cash flows, no hedge P&L |
| [14](PHASE-14.md) | Paired hedge accounting prototype |
| [15](PHASE-15.md) | Synchronized hedge data gate |
| [16](PHASE-16.md) | Funding capital-hurdle scenarios |
| [17](PHASE-17-2026-REPLICATION.md) | External 2026 replication queue |
| [18](PHASE-18.md) | Positive historical spot candidates and parity |
| [19](PHASE-19.md) | Annual robustness, failed uncertainty gates |
| [20](PHASE-20.md) | Bearish cross-venue derivative proxy |
| [21](PHASE-21.md) | Ensemble and dynamic volatility sizing |
| [22](PHASE-22.md) | Exposure controls and regime filter |
| [23](PHASE-23.md) | Nine-branch audit, paper core |
| [24](PHASE-24.md) | Journal, storage, evidence interface |
| [25](PHASE-25.md) | Read-only capture, timing conflict, CI |
| [26](PHASE-26.md) | Verified CI and model-facing evaluation |
| [27 — Visual update](VISUALS.md) | Reproducible dashboard, provenance and limitations |
| [28](PHASE-28.md) | Original benchmark failure audit and data rights gate |
| [29](PHASE-29.md) | Fail-closed candidate gate and failed lagged selector |
| [30](PHASE-30.md) | Daily regime diagnostic; stress-sensitive adaptive selection |
| [31](PHASE-31.md) | Provider rights and private dataset intake |
| [32](PHASE-32.md) | End-to-end private replay verification and source classification |
| [33](PHASE-33.md) | Coinbase provider integration and consent gate |
| [34](PHASE-34.md) | Private Coinbase collection-to-replay pipeline |
| [35](PHASE-35.md) | Eight-asset Coinbase collection and cross-sectional strategies |
| [36](PHASE-36.md) | Read-only streaming state machine and transport diagnostic |
| [37](PHASE-37.md) | Market microstructure depth and static sweep diagnostics |
| [38](PHASE-38.md) | Synthetic causal signal and cost-aware prediction calibration |
| [39](PHASE-39.md) | Shared discovery and fact-check product core |
| [40](PHASE-40.md) | ProfitQuarry rebrand and source-grounded structured extraction |
| [41](PHASE-41.md) | Local model proposals and explicit semantic review |
| [42](PHASE-42.md) | Approved ProfitQuarry branding and authored extraction challenge |
| [43](PHASE-43.md) | Multi-model arena, error-aware scoring and mock HTTP integration |
| [44](PHASE-44.md) | Local media audio preparation and timestamped caption audit |

## Next release gates

1. Obtain authorized current and synchronized same-venue spot/perpetual data; establish feed clock and actual receipt times.
2. Independently reproduce execution, spreads, funding marks, margin, and cash yield.
3. Activate a separately frozen prospective paper protocol only after operational and data-rights checks; no backfill.
4. Connect pinned Aurora weights, compare against deterministic controls, and evaluate unseen prompts and future market outcomes.
5. Require independent review and explicit authorization before any future live release. No live orders in this branch.

Original upstream Aurora documentation is retained in the [root README](../../README.md). The branch is an independent research extension, not a claim of endorsement by the original author.
