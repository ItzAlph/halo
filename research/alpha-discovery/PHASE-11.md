# Phase 11 — signed-volume result
Protocol commit 0a3a35360f638b9ab051c7e1dd20abcd2af2013f. Implemented signed-volume.mjs and signed-volume-v11.json. Phase 10 failed strict audit remains unchanged. Quarantined 25 UTC dates (24 missing hours on separate dates plus one invalid OHLCV hour). No imputation. Require all previous 35 UTC days for features; retain every scheduled investment period and abstain when features missing. Train/dev/test scheduled events 210/144/95, eligible 70/137/95. Thus training coverage is just 33.3%; missingness is concentrated historically and creates selection/regime bias. Daily signed-volume is a ratio of reported taker-buy volume to executed volume, not an order book or hidden stop data. Source blobs are recorded in JSON; market-data rights and completeness remain unresolved.
Development returns net of modeled 10 bps per side: passive +429.87%, masked momentum +100.81%, masked price ridge +33.02%, low imbalance +91.48%, high imbalance and high imbalance plus trend both +13.88%, augmented ridge +65.35%. All candidate lower absolute and excess bounds <=0; none qualifies. Paired forecast MSE on 137 eligible development observations: .00434335 price, .00517186 augmented, 19.08% deterioration despite larger simulated portfolio return. No active holdout evaluated. Cash fallback 0%, passive -18.32%; not evidence of timing. No actual model inference, training or live trades. Seven software checks executed in JS tool runtime; Node wrapper not executed. The study uses already-inspected BTC periods and approximate within-cycle correction, not independent confirmation. This is a negative diagnostic, not proof that all order flow is useless.
Reproduce with Node >=20 and authorized exact source CSVs:
```js
import * as base from './signal-engine.mjs';
import * as v2 from './signal-engine-v2.mjs';
import * as audit from './hourly-data-audit.mjs';
import {daily11,study11,tests11} from './signed-volume.mjs';
import {readFileSync} from 'node:fs';
const bars=v2.parseBTC(readFileSync(process.argv[2],'utf8')).filter(b=>b.date>='2020-01-01'&&b.date<='2026-04-30');
const data=daily11(readFileSync(process.argv[3],'utf8'),audit);
console.log(tests11(base,audit),JSON.stringify(study11(base,v2,bars,data.daily)));
```
Next: measure false-positive risk with explicit null environments; test economically motivated new information on fresh data rather than optimize already inspected historical outcomes.
