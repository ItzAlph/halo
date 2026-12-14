# Business 01 — AI Strategy Discovery Engine
Date: 2026-12-13 | Status: business and technical proposal | Working name only

## ProfitQuarry — Phase 40

Commercial working name: ProfitQuarry. Aurora remains the research/model identity. [Structured source verification and local app](prototype/README.md). Trademark/domain clearance pending; no registration or purchase. No actual LLM extraction or verified profits.

## Phase 39 implementation

[Run the local Strategy Evidence Lab](prototype/README.md). Shared pinned research core, six hypothesis rules, claim audit and bounded discovery, private CSV input and JSON evidence export. [Synthetic report visual](prototype/strategy-evidence-lab.svg). This is not a deployed paid product or a real market edge. Browser smoke tests and synthetic screenshot artifacts are configured in GitHub Actions.

## Thesis and customer
"Give the AI a hypothesis. Watch it test, reject and refine strategies — with receipts." Active systematic retail traders, quant learners, Pine/Python developers, small research teams. Their problem is time spent manually coding, backtesting and sorting false positives. Sell research productivity, not guaranteed alpha. Desktop/web professional product; mobile companion for read-only run monitoring, shared reports and notifications.

## Product experience
1. Research brief: market, data span, objective, allowed features, risk limits, compute ceiling. User approves assumptions and locked evaluation policy.
2. Hypothesis graph: model proposes distinct economically motivated strategies, not thousands of trivial parameter variations; group into families and deduplicate.
3. Research console: see candidate states queued/compiled/rejected/backtested/stress-tested; show why each failed, total attempted trials and compute used.
4. Candidate evidence page: strategy rules, code export, trades, costs, net equity, benchmark, walk-forward splits, stability and uncertainty. Display rejected candidates too.
5. Paper forward-test: freeze candidate version, start prospective simulation, compare realized fills and performance with preregistered expectations. No live orders in MVP.
6. Workspace: saved projects, reproducible run bundles, shareable redacted result cards, compare strategies and models.

## Competitive check
[TrendSpider strategy development](https://trendspider.com/product/strategy-development-and-backtesting-tools/) already advertises AI candidate generation, ranking and no-code backtests; [ML Quant Lab](https://trendspider.com/product/machine-learning-quant-trading-strategy-lab) provides custom ML models and forward tests. Do not market autonomous generation itself as unique. Wedge: transparent failed-trial ledger, locked tests, reproducible independent strategy audits and a specialized model whose improvements are documented; verify that buyers value these over existing charting ecosystems.

## Architecture
Desktop Tauri/Rust shell or web-first React/TypeScript; Python isolated worker for model inference/research, SQLite local or Postgres hosted metadata, Parquet feature cache, queue with quotas/cancellation, encrypted object storage, typed JSON strategy DSL, deterministic simulator and independent parity harness. API endpoints: POST /research-runs, GET /runs/{id}, GET /candidates/{id}/evidence, POST /paper-sessions. Candidate record includes hypothesis_family, prompt/model/seed, DSL hash, train/dev/test policy, data hash, cost assumptions, every trial, metric CIs and rejection reasons. Per-tenant auth and worker isolation; no exchange keys required.

Aurora: reuse planner, author, tool-call schema, SDK/compiler and R1 benchmark as controls. Add tools for liquidity sweep and gap flip (Idea 001), capital preservation/critic (002), volume-at-price and POC retests (003/004). R1 produces hypotheses and code; deterministic tools produce metrics. Critic labels mistakes, risk engine can veto. Begin prompt-only; compare same-budget baseline, tool-augmented R1, then SFT/GRPO only if data quality and evidence justify cost.

## Research protocol
Fix chronological train/dev splits, embargo where needed, unseen assets/templates, realistic fees/spread/slippage, point-in-time universe, delistings and corporate actions; compare against cash, passive and simple matched strategies. Avoid using final test to tune. Include ablations, multiple-testing adjustment, deflated Sharpe where appropriate, block bootstrap and parameter perturbation; prospective paper before any performance claims. Stop searching when budget expires; record all trials. Never force a trade. Candidate promotion is not a live-trading recommendation.

## MVP and delivery
Weeks 1–2: baseline CPU replay, license/data audit, benchmark DSL fixtures, user interviews and landing page. Weeks 3–4: one daily-bar market, 3 supported strategy families, 10–30 candidates/run, sandbox, job queue. Weeks 5–6: reproducible evidence cards, rejection taxonomy, out-of-sample and cost stress. Weeks 7–8: 20–50 design partners, paid beta, quotas, support and instrumentation. Later: intraday trade-level features, advanced portfolio optimizer, local desktop, prospective paper and model post-training. Timeline assumes one focused builder with existing upstream code; GPU and data access can delay.
Acceptance: same frozen run produces same metrics within stated tolerance; no lookahead or invalid fills in synthetic fixtures; all trials logged; cancellation and spending caps tested; blind comparison against R1 and simple baselines. Target beta: >=10 paid users of 50 invited, repeat weekly use >=30% and evidence that users save research time. These are decision thresholds, not promises.

## Pricing and economics
Free: 1 small demo run; Starter $29/mo (limited credits); Pro $59/mo; Team $149/mo (later). Blended illustrative ARPU $39. 100/1,000/5,000 paid = $3,900/$39,000/$195,000 MRR. At $39, example variable costs $8 compute + $3 data/storage + $2 payments/support reserve = $26 contribution (67%); fixed $2,000/mo implies ~77 subscribers before CAC/payroll. Cap runs, offer metered credits, avoid unlimited GPU. Measure actual GPU seconds and cost/run before pricing. Initial exploratory cash budget $300–$1,500 excluding labor and licensed feeds.

## TikTok distribution and funnel
Series: "AI tested 100 variations — 98 failed"; "Why this winning backtest failed the unseen test"; "AI vs a simple moving average"; "Testing your comments"; "Day N of prospective paper." Show actual run ledger and time splits, not cherry-picked curves. Screen recording -> public reproducible result -> free run -> email onboarding -> paid credit pack/subscription. 30-day test: 20 short videos, 3 hooks, 2 landing variants; track view-to-site, signup, first completed run, paid conversion and retention, not views alone. Use original or authorized media.

## Resume value and defensibility
Document deterministic simulation tests, constrained program generation, distributed jobs, reward engineering, experiment tracking, inference cost and verified reductions in error rates. Publish code/technical writeup that is safe to share, anonymized metrics and a recorded demo. Future resume bullet only after implementation: built an autonomous quantitative research engine evaluating N candidate strategies with reproducible out-of-sample validation. Defensibility is verified dataset, simulator, evidence and user workflow — not the upstream adapter alone.

## Main risks / decision
High compute, weak repeat usage, seductive false discoveries, incumbent competition. Kill or narrow if users do not return after first run, validation is unreliable, or costs exceed contribution. First experiment: run a constrained candidate-search prototype on public authorized benchmark data and show complete trial ledger; ask 15 systematic traders to compare it against current workflow. No need for a profitable model to sell useful research software.

## Shared engineering and business constraints

- This is an independent venture using the Aurora/HALO fork as a research baseline. No original model weights or baseline scripts are changed. The public fork contains source and published evaluation results, not the full external model/dataset binaries. Before paid training or commercial use, acquire authorized assets, pin hashes/revisions, reproduce the baseline, audit each code/weight/data license and market-data display/redistribution rights. Private training prices in the original experiment were not redistributed.
- Aurora-R1 published results: 60/60 active valid strategies; planner 38/39; tool execution 95.70%; hard constraints 90%; mean return -1.35%, mean benchmark +5.15%, average drawdown 21.23%. 18/60 prompts had exact/near template overlap. Python vs production Rust replay had 9.5% sign disagreement. Source: [original submission](../../competition/SUBMISSION.md). No claim of predictive edge or profitable live trading follows from this.
- Model is a candidate planner/author/critic, not the source of financial truth. Deterministic typed strategy representation, restricted execution, as-of data, audit trails and independent reproducibility are essential. Untrusted user media, code, market feeds and model outputs must not override permissions; never execute arbitrary Python outside a disposable network-restricted sandbox. Version prompts, data, engine, models and results; redact secrets. Keep final holdouts inaccessible to training and checkpoint selection.
- Start with one legally available market/data feed; do not assume free personal-use API permits commercial redistribution. Security, data retention/deletion, accessibility, billing/refunds and service monitoring are launch requirements. Seek US legal review for financial advice, signals, execution, marketing and jurisdiction-specific obligations before launch; disclaimers alone do not determine regulatory status. [SEC investor education on robo-advisers](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-45).
- All numbers below are planning hypotheses, not market quotes, forecasts or guaranteed results. Revenue = active paying subscribers x price; gross contribution excludes payroll, tax, fixed overhead and CAC. Validate willingness to pay with interviews, prototypes and actual paid conversion. No model training, implementation, capital deployment or customer acquisition is represented as completed. Public branch: no keys, private user data, proprietary strategies or licensed raw data; use a private repository for sensitive implementation.
