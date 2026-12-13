# Alpha Discovery — current research index

Updated 2026-12-13. [Phase 26 CI and model evidence evaluation](PHASE-26.md): verified Phase 25 CI 219 regression and 5 filesystem checks; evidence-only fixture benchmark implemented; actual model not connected. [Phase 25 market capture](PHASE-25.md): read-only Bitstamp parser, 9 synthetic checks, actual feed blocked by DNS; strict prospective timing unresolved. [Phase 24 journal and evidence interface](PHASE-24.md): durable-storage wrapper authored, 15 journal-core and 22 evidence-tool checks executed in JS; disk tests and actual model/feed connection pending. [Phase 23 branch audit and forward paper core](PHASE-23.md): 19 synthetic checks, 181 synthetic events, prospective testing not started. [Phase 22 exposure and regime](PHASE-22.md): 336 proxy scenarios, 96 parity checks, dynamic sizing beats matched gross in only two of six base periods; regime-risk positive six of six base periods but not under all stress. [Phase 21 portfolio ensemble](PHASE-21.md): 432 retrospective proxy scenarios, 288 independent accounting comparisons; risk-controlled portfolio positive in five of six base periods, no verified edge. [Phase 20 bearish proxy](PHASE-20.md): 288 scenarios, cross-venue spot and funding proxy, no executable futures performance or verified edge. [Phase 19 annual robustness](PHASE-19.md): 128 retrospective scenarios, both candidates positive in seven of eight periods at base cost, all corrected bootstrap intervals include zero; prospective paper protocol frozen but not started. [Phase 18 historical spot replay](PHASE-18.md) reports two positive 2026 retrospective diagnostics on mirrored Bitstamp data, 40 accounting parity cases, no prospective qualification. [Phase 16 capital hurdle](PHASE-16.md) reports 648 retrospective funding cash-flow scenarios and 13 software checks; no new market data or hedge performance. [Phase 15 synchronized data gate](PHASE-15.md) adds an 18-check synthetic audit and private sample downloader; network DNS blocked actual acquisition. Latest: [Phase 13 funding cash-flow feasibility](PHASE-13.md) and [Phase 14 paired hedge accounting](PHASE-14.md). The latter is synthetic software validation only; synchronized executable market data remains required. See [Phase 2](PHASE-2.md) and [Phases 3–7](PHASE-3-7.md) for current real-market diagnostic results, exact trade profile and read-only research interface. The original Phase 1 description below is retained for history. No verified profitable edge, no actual Aurora integration, no live execution. Run the local all-phase suite with `node run-all-tests.mjs`.

---

# Signal-first alpha discovery — Phase 1 prototype

**Status:** implemented and tested on synthetic fixtures, not on market data. No live trading, no Aurora weight changes, no claim of real alpha. This branch is public; do not commit restricted market data, private strategies or credentials.

## Run

Node.js 18+; no npm packages required.

```sh
cd research/alpha-discovery
node run-study.mjs --self-test
node run-study.mjs /path/to/authorized-daily-bars.json /path/to/new-report.json
```

Input JSON schema (metadata values must describe your actual dataset):
```json
{
  "symbol": "EXAMPLE",
  "venue": "EXAMPLE",
  "source": "Dataset provider and revision",
  "rights": "Research permissions and license reference",
  "adjustmentPolicy": "How splits, dividends and delistings are handled",
  "frequency": "daily",
  "bars": [
    {"date":"2020-01-02","open":100,"high":102,"low":99,"close":101,"volume":1000}
  ]
}
```
The single bar is an example schema, not enough for evaluation. Supply at least roughly 600 valid daily observations for the default horizon and 20 purged observations per split; several years are preferable. Validate session completeness and point-in-time adjustment policy externally. Metadata is recorded, not proof of authorization. The CLI refuses to overwrite existing reports; record all runs and do not repeatedly select on a holdout.

## Design

One asset, long-or-cash, daily close information, next open entry, exit five trading observations later. Nonoverlapping positions, 60/20/20 chronological splits, label purging and five-bar embargo. Seven causal features: log returns over 1/5/20 bars, rolling volatility, relative volume, moving average distance, intraday range. Two numerical regressors implemented without dependencies: ridge and gradient-boosted regression stumps. These are not XGBoost. Six predeclared development arms include cash, periodic always-invested, momentum, reversal, ridge and boosted stumps. Both model arms require predicted return after costs above a fixed margin (not a confidence bound). Development qualification requires at least ten trades and lower nominal circular block-bootstrap bounds above zero for absolute and periodic benchmark-relative mean opportunity returns. Select only on development; otherwise cash. Freeze selection before final test; report a double-cost sensitivity. Transaction costs modeled at 10 bps per side, fixed; zero interest on cash. Reports include opportunity and trade expectancy, drawdown measured at period exits, coverage, and return. Periodic baseline pays costs each period, **not** continuous buy-and-hold. No leverage or exchange integration.

## Executed checks

See synthetic-results.json (generated by executing the same function definitions before committing). 11 assertions passed: purge/embargo, nonoverlap, next-open execution, feature future-invariance, cost direction, cash returns, cash trade count, duplicate date rejection, deterministic repeat, planted signal discovery and null-control abstention. Both datasets contain 1,800 generated bars; 211/70/70 train/dev/test events each. Positive fixture deliberately embeds strong forward predictability into volume; ridge selected, 34/70 holdout trades, +1.3722% average opportunity return, +2.8252% average trade return, +157.84% cumulative return; null fixture selected cash, zero trades. These figures are synthetic software checks, NOT real performance. Initial synthetic fixture failed because its planted information moved prices before entry; corrected fixture shifts planted drift into the tradable holding period. The CLI wrapper has been added but not executed in the local Node runtime. The source functions themselves were executed in JavaScript.

## Limitations / next release gate

1. Acquire authorized historical OHLCV and run upstream CPU benchmark and parity audits. The container cannot resolve GitHub/Hugging Face hosts; no market dataset has been acquired or replayed for this phase. The fork's saved benchmark results are not raw OHLCV. Original Aurora weights still unverified.
2. Independent numerical implementation and tests: continuous buy-and-hold, matched random entries, exposure/volatility controls, accurate daily mark-to-market and intraperiod drawdowns, turnover, spread/liquidity/gaps, missing sessions/corporate actions, multiple-testing correction and prospective holdout registry. Current nominal bootstrap intervals are exploratory, not a calibrated significance guarantee; six arms and any additional runs create multiplicity. No promotion from EXPLORATORY_PASS.
3. Add rolling walk-forward splits, multi-asset date-grouped evaluation, prediction calibration and uncertainty bounds; compare sklearn/XGBoost/LightGBM against simple baselines.
4. Implement separate intraday event detector with trade-level data for liquidity sweeps and volume profiles; daily bars do not support true volume-at-price.
5. Connect Aurora through a structured read-only research tool; benchmark incremental value versus numerical model alone. Only then consider SFT/GRPO, followed by frozen prospective paper evaluation.

No profitable real-market strategy has been demonstrated. No order execution module exists.
