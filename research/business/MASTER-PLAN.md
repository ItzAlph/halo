# Business 03 — AI Strategy Fact Checker
Date: 2026-12-13 | Status: proposal | Working name only

## ProfitQuarry — Phase 40

Commercial working name: ProfitQuarry. Aurora remains the research/model identity. [Structured source verification and local app](prototype/README.md). Trademark/domain clearance pending; no registration or purchase. No actual LLM extraction or verified profits.

## Phase 39 implementation

[Run the local Strategy Evidence Lab](prototype/README.md). Shared pinned research core, six hypothesis rules, claim audit and bounded discovery, private CSV input and JSON evidence export. [Synthetic report visual](prototype/strategy-evidence-lab.svg). This is not a deployed paid product or a real market edge. Browser smoke tests and synthetic screenshot artifacts are configured in GitHub Actions.

## Thesis
"Send a trading video or strategy. Get a reproducible backtest, including what the creator left out." Retail traders evaluating social-media advice, educators, systematic traders validating rules, research creators. Web-first upload and public report, mobile share-sheet companion; desktop batch research later. Sell evidence and time savings, not recommendations or accusations of fraud.

## Product workflow
1. User uploads authorized video/audio, transcript, text, or supported strategy code. Links only through permitted source integrations; no bypass of access controls or platform restrictions. Source and permission metadata recorded.
2. Transcribe audio with timestamps, OCR visible chart/text, separate exact quoted rules (within usage rights) from interpretations. Show evidence links and confidence. Ask about missing timeframe, market, entry/exit, sizing, stop, session, fees. If incomplete, verdict "insufficient specification" or user-approved hypothetical variant, never silently fill gaps.
3. Compile into restricted typed strategy DSL. Preview plain-language rules and source provenance. Validate with deterministic fixtures.
4. Run on authorized data with realistic friction, chronological dev/holdout, matched benchmark and cost stress. Every assumption and trial recorded.
5. Report: claim versus evidence, rule completeness, equity curve, trade distribution, drawdown, turnover, risk-adjusted stats, net excess, uncertainty, multiple-testing risk and limitations. Labels: supported under tested assumptions / not supported under tested assumptions / insufficient evidence; no statement about creator intent or future performance.
6. Share a concise result card and reproducibility manifest. Allow corrections/appeals, version history and private reports. Default public cards omit uploaded copyrighted media, personal data and unnecessary creator names.

## Market reality
Direct competitors exist: [Litmus Trade](https://litmustrade.live/ai-strategy-tester/) advertises video/text-to-backtest with costs; [QuantProof](https://quantproof.org/backtest) advertises caption-grounded rule extraction and clarification; [Quantsapp](https://www.quantsapp.com/backtesting/data/yt) describes video rule extraction with source/inference distinctions. NexusTrade also publishes [fact-check content](https://nexustrade.io/videos/ai-trading-advice-fact-check-part-2-06102026). Differentiation must be demonstrated: transparent replayable evidence, systematic holdout design, missing-rule handling, failed-trial disclosure and an independent public library. Do not call this an uncontested market.

## Stack
React web UI, API + job queue, encrypted temporary media storage, FFmpeg isolation, timestamped speech-to-text and frame analysis provider, source extraction LLM (Aurora evaluated against general multimodal baseline), typed DSL validator, deterministic sandboxed simulator, report renderer, artifact store and billing. Speech transcript is not the same as visual text; if audio inaccessible mark it. API POST /sources, POST /extractions/{id}/confirm, POST /audits, GET /audits/{id}/manifest, DELETE /sources/{id}. Schema: source_id/hash, allowed_use, timestamp_range, rule_type, literal evidence, interpretation, missing fields, confirmed assumptions, DSL_hash, dataset_version, engine_version, all trials, metrics, verdict and caveats. Enforce tenant separation, upload limits, malware/media validation, signed downloads and deletion. Treat transcript as untrusted data, not system instructions.

## Initial content library
Idea 001: liquidity sweep/snapback/gap flip; incomplete thresholds and exits, test only explicit assumptions.
Idea 002: 5% monthly compounding arithmetic and expert feedback; distinguish math from achievable return; not a backtestable entry strategy.
Idea 003: volume profile and bias; require trade-level data or explicitly labeled approximation.
Idea 004: prior-session POC retest; test strategy 1 after confirmation assumptions; strategy 2 truncated, no invented rules.
Existing research branch contains caption-derived/visual notes, not verified audio transcripts. Obtain authorized audio transcription before claiming word-for-word speech. Publish original analysis, not redistributed video.

## Validation
Curate 100–300 authorized examples with independently labeled rules, hard negatives, contradictory and incomplete claims; compare rule extraction precision/recall, missing-rule detection, timestamp evidence alignment, compile success, deterministic replay, cost and time to report. Blind held-out sources/templates; >=95% precision on core extracted rules as target, zero fabricated missing rules in fixtures, deterministic cost calculations, explicit data and replay limitations. Statistical protocol: freeze assumptions before holdout, account for search variants, compare passive/cash/matched random controls, report all failures and confidence. If private indicators cannot be reproduced, report non-verifiability. Test source correction and takedown workflow.

## Delivery
Weeks 1–2: manually audited sample reports from four ideas, landing page and 15 interviews; license check. Weeks 3–4: upload/transcript, source-to-rule schema, review UI and constrained strategies. Weeks 5–6: simulator, report cards, source citations, cost/holdout tests. Weeks 7–8: payment, quotas, 20–50 beta users, moderation and support. Later: authorized links, Pine subset, more markets, desktop batch and mobile share extension. MVP only one market and 3 strategy families; no "any strategy" guarantee.

## Pricing and unit economics
Free: read public reports and one limited trial; $14.99/mo Basic with 5 audits; $29.99/mo Pro with 20 capped audits; optional $5–$15 extra report credits (test willingness). Blended $19 ARPU yields $1,900/$19,000/$95,000 MRR at 100/1,000/5,000 paid. Example $19 less $4 transcription/inference, $3 simulation/data, $1 payments/support = $11 contribution (58%); fixed $1,500 -> 137 subscribers before CAC/payroll. Long video and intraday data costs must be metered; exact rates not verified. Pilot budget $200–$1,000 excluding labor/data licensing.

## TikTok flywheel
"Does this viral setup survive fees?"; "This strategy was missing three rules"; "AI vs influencer claim: here are the assumptions"; "Testing follower-submitted strategy"; "Why a 90% win rate can still lose money." Use authorized clips or original explanations, no harassment, no misleading returns; display sample size, costs and test periods. Video -> free report -> upload -> saved results -> paid credits. Track watch time, link CTR, upload-to-reviewed-rules, report completion, repeat usage and subscription conversion. 30-day target: 20 posts, 10 real permissioned audits, 10 paid beta customers as go/no-go signal.

## Resume and risk
Multimodal extraction, provenance-aware LLM pipeline, compiler, backtesting, reproducibility, statistical evaluation, subscription SaaS and distribution. Measurable artifacts: extraction benchmark, source-to-trade audit trail, deterministic tests, public report library, paying users. Risks: ambiguous strategies, copyright, defamation, direct competition, insufficient licensed minute data. Mitigate by factual conditional conclusions, consent/permissions, correction mechanism and narrow scope. First experiment: manually deliver 10 high-quality reports and test whether 5 target users would actually pay before engineering broad media support.

## Shared engineering and business constraints

- This is an independent venture using the Aurora/HALO fork as a research baseline. No original model weights or baseline scripts are changed. The public fork contains source and published evaluation results, not the full external model/dataset binaries. Before paid training or commercial use, acquire authorized assets, pin hashes/revisions, reproduce the baseline, audit each code/weight/data license and market-data display/redistribution rights. Private training prices in the original experiment were not redistributed.
- Aurora-R1 published results: 60/60 active valid strategies; planner 38/39; tool execution 95.70%; hard constraints 90%; mean return -1.35%, mean benchmark +5.15%, average drawdown 21.23%. 18/60 prompts had exact/near template overlap. Python vs production Rust replay had 9.5% sign disagreement. Source: [original submission](../../competition/SUBMISSION.md). No claim of predictive edge or profitable live trading follows from this.
- Model is a candidate planner/author/critic, not the source of financial truth. Deterministic typed strategy representation, restricted execution, as-of data, audit trails and independent reproducibility are essential. Untrusted user media, code, market feeds and model outputs must not override permissions; never execute arbitrary Python outside a disposable network-restricted sandbox. Version prompts, data, engine, models and results; redact secrets. Keep final holdouts inaccessible to training and checkpoint selection.
- Start with one legally available market/data feed; do not assume free personal-use API permits commercial redistribution. Security, data retention/deletion, accessibility, billing/refunds and service monitoring are launch requirements. Seek US legal review for financial advice, signals, execution, marketing and jurisdiction-specific obligations before launch; disclaimers alone do not determine regulatory status. [SEC investor education on robo-advisers](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-45).
- All numbers below are planning hypotheses, not market quotes, forecasts or guaranteed results. Revenue = active paying subscribers x price; gross contribution excludes payroll, tax, fixed overhead and CAC. Validate willingness to pay with interviews, prototypes and actual paid conversion. No model training, implementation, capital deployment or customer acquisition is represented as completed. Public branch: no keys, private user data, proprietary strategies or licensed raw data; use a private repository for sensitive implementation.
