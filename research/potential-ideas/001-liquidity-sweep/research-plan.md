# Idea 001 — Liquidity sweep, snapback and gap flip

Status: **Unvalidated research hypothesis**, not a profitable strategy or a training label.
Source: [caption-derived transcript](transcript.md). No change to Aurora-R1 or training weights.

## Source-derived concept

The video advocates waiting for a visible low to be breached, a rapid reclaim, and a reversal through a gap left on the decline. Its explanation is that stops below obvious lows may supply sell-side flow. It says to place the stop below the sweep wick, not move it, trade only between 8:30 and 11:00, and abstain if conditions are absent. It does not demonstrate performance or specify enough parameters to reproduce a trade exactly.

## Proposed formalization (our research, not claims from the video)

1. Define a reference low using only completed prior bars: previous session low, rolling low, or a swing low confirmed before the decision. Test alternatives separately.
2. Detect a sweep: price trades below the reference low by a predeclared threshold (ticks or prior ATR fraction).
3. Detect a snapback: a completed bar closes above the reference low within N bars; measure reclaim speed and displacement. No future candles.
4. Operationalize the ambiguous gap: test a three-candle bearish fair-value gap as one interpretation, and a simpler reclaim-only control. If using the three-candle definition, after candle t closes, high[t] < low[t-2] defines a bearish gap; a later completed close above its upper boundary qualifies as a bullish flip. Require the gap to form during the decline and define expiry in advance.
5. Enter no earlier than the next executable bar/quote after the confirmation. Stop below the observed sweep wick plus a predefined buffer. Size using a fixed risk budget; do not move the stop farther away. Specify exits separately (fixed R multiple, opposing reference high, time stop); none are supplied by the video.
6. Session gate: test 08:30–11:00 only after defining timezone, instrument, venue, DST and calendar. America/New_York is a candidate assumption, not a source fact.
7. If no valid setup occurs, return NO_TRADE. Test long side first; mirror for short-side sweeps as a separate extension, not part of the source claim.

## Why this could advance Aurora

- Train the model to express hypotheses as causal, timestamped event rules instead of predicting direction without evidence.
- Add an explicit abstention action. R1's active strategy benchmark penalizes nearly all-cash strategies, so distinguish research tasks requiring active trading from conditional opportunity-selection tasks.
- Build a critic that identifies false breakouts, delayed reclaims, trend continuation, missing gap confirmation, hindsight-defined levels, stop/target same-bar ambiguity, and unsupported claims about hidden orders.
- Teach the model to ask for data when unavailable. OHLCV wicks cannot reveal actual stop locations, trapped traders, or institutional intent. Treat these as proxies; if legally sourced, separately evaluate trades/quotes/order book and liquidation data for corroboration.
- Generate supervised examples from verified state transitions and hard negatives, including no-trade outcomes. Use only training data to generate or score candidates; keep final evaluation data locked.

## Experiment design

Compare matched baselines: passive benchmark, cash, session-matched random entries, simple breakout, simple sweep/reclaim, sweep+snapback, sweep+snapback+gap flip. Keep risk sizing, costs and exits comparable. Use minute data or finer where required, not daily bars for intraday rules. Report all variants and trials, not just the winner.

Use chronological walk-forward development, asset/time/template-disjoint holdouts, realistic spread/fees/slippage, conservative same-bar handling, volatility and liquidity regimes, and paired block-bootstrap uncertainty. Report net expectancy per trade, number of trades, exposure, turnover, drawdown, tail losses, risk-adjusted performance and excess return. Include cost stress, parameter stability, randomized controls and multiple-testing adjustment. Run a prospective paper evaluation before making performance claims.

Proposed evaluation gates (subject to preregistration): no lookahead; deterministic event replay; zero invalid trades or hard risk violations; enough independent observations for uncertainty estimates; positive net expectancy with credible uncertainty and incremental benefit over simpler matched baselines on unseen data. Negative results remain in the archive. No live funds or model promotion based solely on this idea.

## Next work

- Confirm exact source wording and ambiguous instrument/timezone if audio becomes available.
- Implement event detector and synthetic unit-test fixtures; verify gap and stop semantics.
- Benchmark the ablations in an isolated simulator, then decide whether to add examples to a future Aurora training run.

No tests, code implementation, data acquisition, or training have been performed for this hypothesis yet.
