# Phases 8–9 — additional markets and information, not additional curve fitting

2026-12-13. Both studies are diagnostic; no live trades or model updates. All prior negative results remain.

## Phase 8 — 12 ETF diversified allocations
Protocol: PHASE-8-PROTOCOL.md, commit fccae2ccf56f0f9873cbdc5cb111699d4ff704fc. Data availability erratum ac701b3ca18415bc4074130c5d5ebe892db91cb2 precedes return calculation. Source manisahni/marketdata daily_adjclose.csv blob 3e68b4ee92b6a7078e86fc63449bfb7dc23ad071; source states adjusted close from yfinance; rights and full vintage unverified. 4,937 observations across 12 ETFs, 2007-04-11 to 2026-11-20. 28 initial missing HYG rows omitted by shifting warmup anchor only; no interpolation. Fixed 2014–2019 development and 2020–2026 test. All candidate arms positive in development but underperform diversified equal weight: absolute +23.46%, relative and dual +27.51%, dual inverse-vol +24.57%, equal +41.96%, SPY +97.57%. Absolute max DD 6.29% vs equal 13.18%; risk reduction is not proof of alpha. No active qualified; cash fallback test 0%, equal +61.34%, SPY +133.06%, SHY +13.10%. No active holdout result calculated. SHY is an ETF total-return proxy, not risk-free cash. Adjusted-close execution is a model assumption; baseline buys at first slice close while periodic arms wait for fixed schedule. Matched comparison is meaningful only for candidate arms (SPY/SHY matched field is self). Bootstrap intervals nominal and limited by sample and retrospective universe. 10 checks executed, including exact no-op accounting added after missing-row attempt; no changes to selection threshold. See diversified-etf-v8.json.

## Phase 9 — settled funding as external feature for spot BTC
Protocol PHASE-9-PROTOCOL.md commit 7e77a39aa3d89e70284179dbca3542d7cf02fcaa. Funding source wrightpt/proxmox-k8s-public services/xmr-market-data/seed-data/binance_perp/BTCUSDT_funding.csv blob 0a863818fdcde9f0f76dac3f6f324a5d20592b4b, source states Binance Vision. Bitstamp BTC price blob 1c28188f8497cc6cbe1d455f42c69d496bc81ad5. 2,312 UTC days with three 8-hour settlements each; slot rounding within 60 seconds for timestamp jitter, complete days required. Lag one full day before signal. 212/144/95 events. Development 2023-01-10 through 2024-12-31: buy-hold +429.87%, price-only ridge +58.30%, funding ridge +57.65%, low funding +29.33%, high funding +21.26%, low funding + trend +14.98%. Funding ridge MSE .00362231 vs price-only .00354423, ~2.20% higher; not an improvement in this specified model/horizon. All candidate uncertainty intervals include zero; extreme arms have 3–6 entries, below threshold. None qualifies. Cash fallback 0% vs -18.32% passive over test; this does not demonstrate timing. No active holdout evaluated. Six checks executed. No derivatives exposure, funding payments or leverage. Cross-venue USDT/USD and snapshot-vintage risks remain.

## Reproduction
Node >=20 recommended (findLastIndex, ESM), authorized source files held outside public repo. Example local script:
```js
import * as base from './signal-engine.mjs';
import * as v2 from './signal-engine-v2.mjs';
import * as etf from './diversified-etf.mjs';
import * as funding from './funding-feature.mjs';
import {readFileSync} from 'node:fs';
// process.argv[2] = ETF CSV, [3] = BTC daily CSV, [4] = funding CSV
console.log(JSON.stringify(etf.study8(etf.parseETF(readFileSync(process.argv[2],'utf8'),etf.symbols),etf.symbols)));
const bars=v2.parseBTC(readFileSync(process.argv[3],'utf8')).filter(b=>b.date>='2020-01-01'&&b.date<='2026-04-30');
console.log(JSON.stringify(funding.study9(base,v2,bars,funding.parseFunding(readFileSync(process.argv[4],'utf8')))));
```
V2 interval helper export added without changing its implementation; evidence tools expanded to nine studies with 13 checks. 10+6+13 checks executed this turn, of which 11 tool checks repeat existing checks and 2 are new. Total suite expected 95 checks (77 prior + 18 new); full Node wrapper not run in this session. Raw data not committed. No commercial use rights asserted. Official exchange ZIP/checksum endpoints failed DNS in container, so real trade-profile validation still blocked. No profitable edge established. No repeated tuning on diagnostic periods; next investigate independent information and prospective evaluation.
