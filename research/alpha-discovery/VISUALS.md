# Visual documentation and provenance
Updated 2026-12-13. This is a documentation update, not a new market study. All seven SVG files are generated from the committed reports or explicitly labeled architecture / CI facts. No raw vendor data or model outputs republished.
| Visual | Evidence source |
|---|---|
| [Spot equity](assets/spot-equity-2026.svg) | spot-replay-2026-v18.json, blob 8d52cd994494d909375fd333e6c59ab057d35787; 12 saved monthly/boundary marks; joined points, not daily equity |
| [Annual spot](assets/annual-spot.svg) | annual-robustness-v19.json, blob 4972ccd67005758c2c131f23969fd268e9849279; base rows |
| [Proxy stress](assets/proxy-stress-2026.svg) | exposure-regime-v22.json, blob 1aeb6de38dc26d7477100fab1fa198ffc840a2f8; Jan1–Nov1 2026 base and stress |
| [Annual proxy](assets/proxy-annual.svg) | same Phase 22 report; six annual resets |
| [Funding economics](assets/funding-economics.svg) | funding-frontier-v16.json, blob 0a7423dde76c501a5112860d2482d5881a936014; continuous, .5 collateral, 10bps fees, 2bps spreads, .03 annual hurdle |
| [Architecture](assets/architecture.svg) | Phase 23–26 implementation notes; conceptual flow, not actual connected model or feed |
| [Verification](assets/verification.svg) | [GitHub Actions run 49176750397](https://github.com/ItzAlph/halo/actions/runs/49176750397), commit 8c65a7a4ce73e8a45f7723316c3356bcb4f4030d; job 151279917720, 223 regression assertions and five distinct disk checks; fixture journal checks repeated in disk script not double-counted |
## Rebuild
From this directory, run `node generate-visuals.mjs` with Node 22. No npm packages or network needed. SVGs created from exact generator function executed against the pinned JSON inputs in JavaScript; source generator committed. Node reproduction and rendered appearance not independently verified during this update. The SVGs have fixed dark backgrounds and text labels; tables in README provide accessible text equivalents. No actual new strategy test or paper session. No future profitability claim.
## Status and scope
Original root README retained with a branch-specific link, Phase 1 text archived verbatim, earlier reports and code preserved. Phase 8 and 9 indexed by verified report JSON rather than unverified markdown filenames. All phase links in the dashboard refer to existing files. Updated branch only; original work and business branches not rewritten. No restricted datasets or credentials added.
