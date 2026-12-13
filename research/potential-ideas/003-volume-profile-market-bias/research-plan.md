# Idea 003 — Volume profile and session-relative market bias

Status: unvalidated hypothesis. Source: [visual transcript](transcript.md). Preserve R1 unchanged.

## Proposed capability
Compute volume-at-price from authorized time-stamped trade prints (price, executed size, venue); if only OHLCV is available, use an explicitly labeled approximation and test its error against trade-level data. Do not infer traded price distribution or aggressor side from bar volume alone. Use deterministic tick-aligned bins, tie breaks, POC=max volume, contiguous value area around POC with predefined expansion to >=70%, HVN/LVN defined by local extrema with predeclared smoothing. Document alternative conventions and sensitivity.

Store as-of timestamp, session calendar/zone, venue, data quality, bin width, volume type, POC/VAH/VAL, nodes, prior session identifiers, overlap ratio, relative POC change, and first-touch status. Distinguish completed previous sessions from developing current-session profiles; never use today's final distribution intraday. Handle holidays, DST, futures rolls and 24h markets explicitly.

## Hypotheses
- Higher nonoverlapping value favors pullback longs; lower favors rallies/shorts. Overlap higher is a weaker bias; inside value is a balance candidate. Treat as hypotheses; define mirrored overlap and ambiguous cases separately.
- POC migration relative to prior VAH/VAL and higher-timeframe trend may add information beyond price momentum.
- Unrevisited prior POC first touch may cause a different response than subsequent revisits.
- HVN may be associated with dwell/consolidation; LVN with faster traversal. No causal claim about institutional orders without direct evidence.
- If authorized aggressor-labelled data exists, separately test order-flow imbalance/reversal near POC. Volume profile alone does not identify hidden stops, trapped traders or aggressor identity.

## Test design
Frozen prior-session profile vs developing as-of profile vs price-only controls; compare trend, mean-reversion and abstention strategies with matched costs, risk and timing. Define categories before analysis (e.g. today's VAL > prior VAH for higher; containment for inside; explicit overlap rules), test bin widths and session definitions. Match first-touch controls by volatility, time, level distance and trend. Evaluate dwell time and traversal normalized by band width. Use out-of-sample walk-forward, unseen assets, realistic spread/fees/slippage, block bootstrap, multiplicity correction and prospective paper evaluation.

Train Aurora only on verified features and labels; include contradictory examples, missing-data abstentions, and no-trade cases. Compare profile-informed strategy generation to R1 with identical task/inference budgets. No model training or validation performed. Coordinate with Idea 004, which uses the same profile engine.
