# Phase 23 — branch audit, external tools and prospective paper core
Date 2026-12-13. Reviewed all nine branch heads (pagination exhausted), work and aurora-research README excerpts, five business MASTER-PLAN excerpts and idea 004 research plan. Not an exhaustive file-by-file source audit.
| Branch | Head | Reuse |
|---|---|---|
| work | 9773f4a91f804a21eaf519a91a7ead64ab76fbbe | original planner, author and tool benchmark; primary rel_v3 -0.2044 as reported, not evidence of profitability |
| aurora-research | 21da8b68880dddc921f0a2e22b5e367cd93bcb71 | private snapshot mirror script; actual model not connected |
| business/01-ai-strategy-discovery | cfc57572f250725c96211d7aed65f35561e3a004 | hypothesis and rejected-trial registry |
| business/02-ai-chart-scanner | 4c42a6ee4129cf7a5aba721148a8996461646a81 | typed observation and abstention |
| business/03-ai-strategy-fact-checker | ad07a7f37200f62202ad64696d1620d852ee8ac2 | source vs inferred rule separation |
| business/04-ai-market-intelligence-scanner | 52a78df6b763a76562e1be68d489a3a04331e44d | causal market-event stream |
| business/05-autonomous-ai-prop-trading | 3f4ac49bb75822bdd529e159d4996df265a0629d | frozen paper candidates and independent risk controls |
| potential-ideas | 665626b1ec8d8280e5bd45d0b9e9a37449c36a82 | prior-session POC retest specification, not validated |
| research/alpha-discovery | 2787361cd52ec1c79721103314c08f0776ea6f2a | Phase 22 ensemble and regime diagnostics |
## External shortlist
- https://github.com/nautechsystems/nautilus_trader and https://nautilustrader.io/docs/latest/concepts/overview/ — external event-driven simulator/sandbox parity.
- https://github.com/freqtrade/freqtrade and https://www.freqtrade.io/en/latest/lookahead-analysis/ — separate leakage audits and dry run reference.
- https://github.com/bmoscon/cryptofeed — normalized market-event capture; restrict to public read-only feeds.
- https://github.com/StonkyLab/crypto-data-downloader — historical candles/funding candidate.
Review licenses, exact pinned revisions, exchange and data rights before importing; no dependency installed or code copied.
## Implementation
forward-paper.mjs exports init23, paper23, tests23. Frozen Phase 19 spot-only candidate rules (50 SMA and 14-day positive relative momentum), same-universe passive and cash, no model discretion. Separate simulated accounts, explicit bid/ask and fee, displayed top-of-book size requirement, self-financing target solve, exact UTC cadence, completed history, as-of timestamps, same source/venue, late/duplicate/gap rejection, final liquidation after 180 days. 19 assertions and 181 synthetic boundary events executed in JS; no actual prospective market events. Synthetic mode is separate; data labels/clock are caller attestations, not proof. The core is pure, no network, persistence, order APIs or credentials. No actual Aurora inference. Daily midpoint marks, zero cash yield, no observed fees or executable-latency measurement; fee choices 10/25bps are assumptions, no fills guaranteed. History must be available by boundary, including just-closed bar; real feed may fail this strict gate; do not relax or backfill as a prospective observation without protocol amendment. No market feed or rights clearance. A rejected event leaves previous state unchanged; production wrapper must persist invalid session status, enforce trusted capture clocks, source hashes, append-only ledger and checkpoint atomicity; no catch-up fabricated events. No proof of start, no live trading. Phase 19 start/end unchanged; operational requirements not fully met. Need separate actual cash-yield benchmark per frozen protocol before claiming qualification. Complete Node regression suite not run.
Run individual checks: node --input-type=module -e "import {tests23} from './forward-paper.mjs'; console.log(tests23())".
Next: local authorized collector, transactional persistence, external sandbox parity, fault injection and paper-readiness checklist. No more parameter sweeps on reused data as a substitute for independent evidence.
