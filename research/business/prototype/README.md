# ProfitQuarry — local MVP

![Approved ProfitQuarry logo — repository preview](profitquarry-logo-preview.jpg)

Brand master: approved 1536×1024 PNG, SHA-256 `f3d2cf404eac034d140033df0d890660d46c08213bf2088d81e1c7da835b39be`. Repository display copy: 192×128 JPEG, derived from the approved artwork without redesign; not the full-resolution master. Do not recolor or redraw the brand.
This is a functional browser prototype shared by the two business branches. Run from this directory:
```sh
python -m http.server 8765 --bind 127.0.0.1
```
Open http://127.0.0.1:8765 . No package install, backend, accounts, orders or model API. Serve on localhost (Web Crypto requires secure context). Synthetic demo is clearly labeled. For private daily CSV with reviewed evaluation permission, exact header date,open,high,low,close; UTC date YYYY-MM-DD, 300–2000 consecutive complete days, positive valid OHLC. Raw data stays in browser memory; output download is private and includes SHA256, claim/DSL, assumptions, selected strategy, metrics and test periods. No public sharing, no external requests; not a security audit or legal clearance. Do not use data where the provider restricts AI-related evaluation without consent.
Audit mode: manually select one of six supported rules, win rate or net return threshold, confirm assumptions. No arbitrary code, video ingestion, audio transcription, LLM extraction or claim about creator intent. Structured transcript mode now accepts exact supported rules with five required fields; user-supplied timestamps and line-level evidence, conflicts/missing/unsupported lines block execution. Load the synthetic example for the exact syntax. Review evidence and confirm selected dataset and assumptions before running. Private JSON export includes source hash and matched quotes; original claim context is not verified. Discovery mode: fixed candidate budget, all dev trials, stress screen and one later historical test. Repeated runs contaminate holdout; not independently verified profitability. No market data bundled. Core identical to research/alpha-discovery/autonomous-research.mjs at commit 76b786717372a95a19cd8f9c0a612d6c824c2eb7. Test with node test.mjs. Headless browser CI tests and screenshot artifacts configured. Check run status. No production deployment.

![ProfitQuarry source workflow](profitquarry-source-workflow.svg)

Working commercial name only; trademark/domain clearance pending. Aurora remains the upstream research identity. No guaranteed profit claims. See research/alpha-discovery PHASE-40.md.

## Verified browser demo
[Successful Phase 40 CI run](https://github.com/ItzAlph/halo/actions/runs/49193233408): 19 extractor checks, one integration assertion, 12 browser checks. Download the synthetic-product-screenshots artifact for the three actual prototype screenshots. No production deployment or real-market result.

## Phase 41 local model review
![Proposal review architecture](profitquarry-model-review.svg)
Choose Review local AI proposal. Load the clearly labeled mock example, or run the private local inference CLI in research/alpha-discovery (PHASE-41.md) and paste the exact original text and proposal JSON. Verify each source line and proposed meanings, then confirm test assumptions. No browser model requests; no automatic compilation; no actual inference verified. Exact spans do not establish semantic accuracy. Source hash mismatches block review. Keep all outputs private.

[Verified Phase 41 browser run](https://github.com/ItzAlph/halo/actions/runs/49194094287): 16 browser checks; download synthetic-product-screenshots for four real headless-browser captures. No actual inference or live-market results.

## Phase 44: authorized caption intake
Choose Structured transcript, import a private SRT or plain WebVTT file, confirm permission and review the normalized text. Millisecond cue times, original caption-byte SHA-256, normalized transcript hash and cue mapping are retained in private audit output. Edits clear the imported caption provenance and confirmation. No speech recognition, video upload, network access or verification of spoken words. Supports strict nonoverlapping plain cues, at most 15 minutes. See research Phase 44 for local audio preparation.
