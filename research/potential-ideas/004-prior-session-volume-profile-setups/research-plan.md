# Idea 004 — Prior-session volume profile and confirmed POC retests

Status: unvalidated. Source: [visual transcript](transcript.md). Shares feature engine with Idea 003. No changes to original Aurora weights.

## Source-derived setup
Freeze previous day's volume profile, extend POC/VAH/VAL into current session. Strategy #1: previous session ends outside its value area, wait for current price to approach POC, then confirmation. Bearish confirmation when approaching from below; bullish engulfing illustrated when approaching from above. Video begins Strategy #2 for previous session ending inside VA but cuts off before the full rules.

## Proposed formalization (not source claims)
Use session-defined closing price and frozen profile, all available after close. Classify close < VAL (short candidate) or close > VAH (long candidate), with tick tolerance preregistered. During next session, record approach from correct side and touch within predefined tick/volatility buffer. Require confirmed rejection using completed bars (e.g. mirrored engulfing definition, or separate close-back-away rule). Entry at next executable quote/open, not confirmation candle hindsight. No confirmation = NO_TRADE. Define stop, target, time exit, position size, invalidation and maximum attempts ex ante. Example stop beyond rejection extreme and fixed R/time exits are research choices, not video instructions. Model bid/ask, fees, adverse gap fills and liquidity; no precise fill assumptions from OHLC alone.

Strategy #2: archive only known first step. Any inside-value edge-fading or breakout experiment is our own hypothesis (related to Idea 003), not an attributed reconstruction.

## Experiments
Test incremental value of outside-close filter and confirmation: unconditional POC touch, outside-close + touch, outside-close + engulfing, matched random levels, VA boundary retests, simple price-only reversal. Compare frozen profiles with causal developing profiles; never compare to hindsight-completed current profiles. Match holding periods, opportunity counts, costs, risk and exit rules; include no-trade cases and log all attempts. Measure net expectancy, exposure, tail losses, max DD, turnover, probability of rejection vs continuation, sample size, uncertainty. Stratify by asset, time, volatility, profile shape, prior trend and distance to POC. Lock test sets by chronology, assets and template; correct for multiple testing and validate prospectively in paper simulation.

## Aurora integration
Tool returns timestamped previous profile and event state (OUTSIDE_CLOSE, APPROACH, TOUCH, CONFIRMED, INVALIDATED or NO_TRADE). Train on causal positive and hard-negative event sequences only after validating detector. Model must cite data and abstain if missing. Use deterministic validator to prevent orders without confirmed rules. Compare R1, R1 plus structured tools, then fine-tuned variant, equal inference and evaluation budgets. Keep outcomes separate from features and final holdouts locked. No implementation, training or backtesting performed yet.
