# Idea 002 — Compounding, capital preservation and verified expert feedback

Status: **Unvalidated research proposal**. Source: [caption-derived transcript](transcript.md). Independent of any other project. No modification to Aurora-R1.

## Source-to-research translation

The video emphasizes long-term percentage growth, reinvesting, preserving capital rather than pursuing home runs, and getting feedback from experienced profitable traders. The following mechanisms are our proposed extensions, not rules stated by the speaker.

## 1. Optimize compounded net growth, not isolated trade wins

Track net equity E[t] after actual modeled costs. For a window with positive equity, use sum(log(E[t]/E[t-1])) = log(E[end]/E[start]); annualize only on a defined time base. Compare to matching cash/risk-free and buy-and-hold baselines. For nonpositive equity or bankruptcy use an explicit terminal failure rather than taking log of zero. Include drawdown, expected shortfall, exposure, leverage and turnover constraints. Do not optimize win rate alone: small frequent wins can conceal catastrophic tail risk.

The source illustration is 1000*(1.05)^240, approximately $121.7 million, equivalent to 79.6% effective annual growth, before fees/taxes, with no losses or withdrawals. This is a math example, NOT a target, forecast or evidence of an edge. Never reward hitting a fixed 5% monthly quota, since it can incentivize excess risk or overtrading. No target returns guaranteed.

## 2. Capital preservation and no-trade controls

Create a deterministic risk gate outside the LLM: predeclared maximum position risk, leverage/exposure, concentration, daily loss and portfolio drawdown limits. Use realistic adverse fills, gaps and liquidity; stops do not guarantee the intended exit price. Allow cash/abstention when evidence is weak on tasks where it is permitted, keeping active-strategy benchmark requirements distinct. Stress-test consecutive losses and regime shocks. Any numeric risk budgets are experiment parameters, not personalized investment recommendations.

## 3. Expert feedback and mistake memory

Treat the video’s mentorship analogy as a hypothesis about training quality. Collect only authorized, consented or appropriately licensed examples of trading decisions and expert critiques; anonymize sensitive data. Expert qualification must be based on auditable, risk-adjusted out-of-sample records, not social-media claims or a single winning trade. Use blinded, timestamp-correct critiques: explain the decision based only on information then available, separately annotate later outcomes.

Proposed event schema:
- scenario_id, timestamp, available_data, data_provenance, strategy_version
- proposed_action, rationale, confidence, risk_budget, actual_simulated_action
- outcome_net_of_cost, regime, violated_constraints
- critic_label, error_category, corrected_action, correction_evidence
- reviewer_provenance, disagreement, split_id

Error taxonomy: lookahead, overfitting, wrong sizing, invalid execution, unsupported assumption, incorrect tool call, missing data, excess leverage, repeated rule violation, outcome bias. Track recurring error counts and rates, not just anecdotes. Store failures as well as successes, and distinguish a good process with a bad random outcome from a bad process with a lucky win. Do not train on final evaluation trajectories.

## 4. Candidate learning loop

1. R1 proposes and explains strategies.
2. A deterministic validator and independent simulator evaluate them.
3. Expert or independently verified critic labels mistakes; an independent checker rejects unsupported corrections.
4. Store valid positive and negative examples in versioned training data.
5. Compare prompt-only feedback, retrieval of past mistakes, SFT on corrected examples, and paired-preference or GRPO updates.
6. Promote checkpoints only after blinded validation; keep R1 immutable.

## 5. Preregistered experiments

Ablation A: R1 reward vs net log growth vs net log growth + tail-risk/turnover terms + hard risk gates. Keep underlying tasks, model, candidate count and compute budget matched. Compare performance relative to identical cost-aware baselines, report uncertainty across seeds and regimes.

Ablation B: no critic vs same-model critic vs independent critic vs expert-verified corrections; evaluate both financial outcomes and repeated error rate on template-disjoint tasks. Match inference budget where possible, and report cost/time separately.

Metrics: geometric net growth, net excess return, max drawdown, expected shortfall, turnover, bankruptcy/risk violations, repeated-error rate, correction accuracy, tool accuracy, cost and latency. Use walk-forward, locked out-of-sample windows, unseen assets/templates, paired block-bootstrap intervals, multiple-testing correction and prospective paper evaluation. Keep failed trials and negative results. No live funds or automatic model promotion.

## Dependencies and status

Requires verified baseline, realistic execution simulation, authorized data and critique sources, and independent evaluation. No expert dataset, experiments, performance evidence, implementation or model training has yet been produced for this idea.
