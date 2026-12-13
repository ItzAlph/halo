# Phase 2 — first real-market exploratory study
Date: 2026-12-13. Research only. No live capital, Aurora inference, or model fine-tuning.
## Reproduction
Node 18+, from this directory:
```js
import * as base from './signal-engine.mjs';
import {parseBTC,studyV2,testV2} from './signal-engine-v2.mjs';
import {readFileSync} from 'node:fs';
console.log(testV2(base));
console.log(JSON.stringify(studyV2(base,parseBTC(readFileSync(process.argv[2],'utf8'))),null,2));
```
Save as a local .mjs file and run with an authorized copy of daniegitx1/btc-price-history data/btc_usd_daily.csv, Git blob 1c28188f8497cc6cbe1d455f42c69d496bc81ad5. Source describes Bitstamp candles and cross-checks; exchange-level provenance and commercial licensing remain unverified. No raw prices committed. Chosen research window 2016-01-01 through 2026-12-12 avoids source-reported zero-volume early days and incomplete current day. 3999 contiguous UTC bars validated. The date range, market and model choices are exploratory, not preregistered externally.
## Improvements
Continuous long/cash holdings; trade only when state changes, liquidate at end. Continuous buy-and-hold pays entry/exit cost once. Open/close mark-to-market drawdown (not intraday extrema); turnover and cost tracking; 128 exposure-count-matched shuffled controls (not regime or turnover matched). Fixed 10 bps each side, stress 20 bps; no actual spread, latency, funding, taxes, or liquidity calibration. Chronological split, purge and embargo. Four candidate arms, two required endpoints: nominal Bonferroni-adjusted circular block-bootstrap development intervals (tail .003125, 6000 draws, block 5). Approximate, not exact significance; no adjustment across future runs or dataset choices. Fixed model prediction margin .001, not a predictive confidence bound. Minimum ten entries. Selection requires positive lower bounds on mean opportunity return and mean paired arithmetic excess versus continuous holding. Cash is fallback, not a discovered profitable strategy.
## Executed results
Previous 11 checks re-executed successfully; 8 additional checks passed, including continuous hold cost/accounting, cash, cost stress, period compounding, planted signal, null and chronology. Tests executed using same JS functions in tool runtime, not Node command-line wrapper.
Train/dev/test 475/158/158 events. Dev returns: continuous hold +174.84%, momentum +7.16%, reversal +96.81%, ridge +69.94%, boosted stumps +39.89%, cash 0%. No active candidate qualified. Frozen cash fallback holdout 0%, continuous hold -16.51%, 65.51% open/close-mark drawdown; arithmetic mean excess per period for cash negative despite higher compounded total, reflecting volatility drag. This is not evidence of market timing. No active holdout models evaluated. Holdout is now inspected and not an untouched future validation set. See btc-exploratory-v2.json for exact values and intervals.
## Next experiments
Fresh historical markets and future data with preregistered selection; independent reproduction, true data rights, rolling development folds, date-grouped multiasset evaluation, regime/turnover matched controls, larger null Monte Carlo, calibrated forecast distributions and portfolio risk. Investigate conditional sweep/reclaim with minute bars; true volume profile requires trades at price, not daily OHLCV. Add predictive targets and ablations before spending on LLM training. No profitability claims or live execution.
