# Aurora-R1 — Open-Source 3-Role Algorithmic Trading AI

**Aurora-R1** is a compact open-source trading model built by post-training [`thinkingmachines/Inkling-2-Mini`](https://huggingface.co/thinkingmachines/Inkling-2-Mini) with **Halo 1.3.0** multi-stage SFT and three iterative rounds of Offline GRPO into a single **`61.8 MB` LoRA adapter** (`r=64, alpha=128`).

Running deterministically at `T=0` with `reasoning_effort=none`, one model serves all three NexusTrade Aurora production roles: **Planner** (`97.44%` vs. Base `0.0%`), **Multi-Turn Tool Executor** (`95.70%` raw / `97.81%` non-imitation — `#1` of 11 models on `exec48`), and **Python Strategy Author** (`100.0%` active valid across 60 blind, ticker-masked out-of-sample market tests from July 2024 to November 2026, matching `$8/$40` Claude Fable 5.2 and `$3/$15` Gemini 4 Neon while beating `$8/$40` GPT-6.3 Astra and GPT-6.2 Astra).

| Resource | Link |
|---|---|
| **Model Weights (61.8 MB LoRA)** | [huggingface.co/austin-starks/Aurora-R1](https://huggingface.co/austin-starks/Aurora-R1) |
| **Open Training & Eval Dataset** | [huggingface.co/datasets/austin-starks/nexustrade-aurora-executor-v1](https://huggingface.co/datasets/austin-starks/nexustrade-aurora-executor-v1) |
| **Interactive 10-Model Explorer** | [aurora-r1.lovable.app](https://aurora-r1.lovable.app/) |
| **Technical Blog Writeup** | [nexustrade.io/blog/aurora-r1-open-source-trading-ai-20261210](https://nexustrade.io/blog/aurora-r1-open-source-trading-ai-20261210) |
| **Halo Competition Manifest** | [`competition/SUBMISSION.md`](competition/SUBMISSION.md) · [`competition/submission.yaml`](competition/submission.yaml) |

---

## Reproduce Every Benchmark

Every number reported in the blog post, Hugging Face model card, and interactive explorer can be reproduced locally. Choose the verification depth that matches your hardware:

### 1. Laptop / CPU Verification (~5 seconds, `$0`, no GPU, no API keys)

Reproduces the complete **10-model Blind Test-C scoreboard** (All-60, Clean-44, Clean-42 + 50,000 paired bootstraps vs. Aurora-R1, including GPT-6.3 Astra), downloads the public CC-BY-4.0 IEX OHLCV parquet from Hugging Face to **compile and re-backtest Aurora-R1's 60 strategies live on your CPU** (asserting `< 0.0001` diff against published scores), and audits train/eval leakage:

```bash
git clone -b work https://github.com/austin-starks/halo.git && cd halo
pip install numpy pandas pyarrow huggingface_hub

# Reproduce 10-model scoreboard + 50k paired bootstraps + live CPU re-backtest of all 60 Aurora-R1 strategies (~3s)
python aurora/scripts/reproduceBenchmarks.py --rebacktest

# Verify zero ticker, temporal, Role-1, Role-2, and Clean-42 leakage (~4s)
python aurora/scripts/auditCompetitionLeakage.py --allow-disclosed-template-overlaps
```

Optional deeper CPU checks:
```bash
# Live CPU re-backtest ALL 600 strategies across ALL 10 models (1,800 OOS windows, ~50s, max diff <= 0.00005)
python aurora/scripts/reproduceBenchmarks.py --rebacktest --all-models --allow-python-exec

# Frozen 9-model competition bootstrap table (only requires numpy, ~1s)
python aurora/scripts/computeBootstrapStats.py
```

### 2. Full From-Scratch GPU Evaluation (~8 minutes on 1× H200, `$0` API keys)

Downloads `thinkingmachines/Inkling-2-Mini`, applies `austin-starks/Aurora-R1`, pulls the held-out prompts and CC-BY-4.0 IEX OHLCV datasets from `austin-starks/nexustrade-aurora-executor-v1`, generates every completion from scratch at `T=0`, compiles against the vendored MIT `nexustrade` SDK, and backtests every strategy deterministically:

```bash
pip install torch transformers peft accelerate numpy pandas pyarrow huggingface_hub

# Blind Test-C (60 unseen Universe-C prompts, ~8 min on 1x H200; omit --suites to run all 5 suites)
python aurora/scripts/evalAurora3RoleOffline.py \
  --model thinkingmachines/Inkling-2-Mini \
  --adapter austin-starks/Aurora-R1 \
  --suites test_universe_c \
  --preds-dir /tmp/aurora_eval \
  --seed 42
```

Omitting `--suites` evaluates all 5 suites end to end: `planner_chrono_39`, `exec48`, `constraint_eval_30`, `authoring_eval_100`, and `test_universe_c`. Add `--score-only --preds-dir /tmp/aurora_eval` afterward to re-score saved completions on CPU.

### 3. Training Configs & Saved Per-Prompt Artifacts

| Stage / Artifact | File |
|---|---|
| Stage-1.6 3-Role SFT (`r=16`) | [`aurora/scripts/aurora_stage16_3role_sft.yaml`](aurora/scripts/aurora_stage16_3role_sft.yaml) |
| Offline GRPO Rounds 2–4 (`r=64`, final Aurora-R1) | [`aurora/scripts/aurora_round2_offline_grpo.yaml`](aurora/scripts/aurora_round2_offline_grpo.yaml) · [`aurora_round3_offline_grpo_hf.yaml`](aurora/scripts/aurora_round3_offline_grpo_hf.yaml) · [`aurora_round4_offline_grpo_hf.yaml`](aurora/scripts/aurora_round4_offline_grpo_hf.yaml) |
| Deterministic Multi-Window Backtester (`5 bps` next-open) | [`aurora/scripts/simpleBacktester.py`](aurora/scripts/simpleBacktester.py) |
| Vendored MIT NexusTrade Python SDK | [`aurora/vendor/nexustrade_sdk/`](aurora/vendor/nexustrade_sdk/) |
| Frontier Open-Weights & MicroVM Runners | [`aurora/scripts/runBasetenModelApisEval.py`](aurora/scripts/runBasetenModelApisEval.py) · [`aurora/scripts/runBasetenSandboxVerification.py`](aurora/scripts/runBasetenSandboxVerification.py) |
| All 600 Per-Prompt Strategies & Equity Curves (10 Models) | [`aurora/results/all60_test_c_explorer.json`](aurora/results/all60_test_c_explorer.json) |
| Frozen 9-Model Competition Table & Summary JSON | [`aurora/results/blind_test_c_per_prompt_9models.json`](aurora/results/blind_test_c_per_prompt_9models.json) · [`aurora/results/writeup_summary.json`](aurora/results/writeup_summary.json) |

---

## 10-Model Out-of-Sample Benchmark (`Blind Test-C`, `exec48`, `const30`)

Training data ends on or before **`2023-12-29`** on 73 Universe-A stocks. After a 6-month embargo, **Blind Test-C** tests `60` ticker-masked (`ASSET_1..4`) prompts across **48 strictly disjoint Universe-C stocks** across 3 windows spanning **`2024-07-01` to `2026-11-24`** (`5 bps` next-open fills, full Python inside Baseten Sandbox microVMs, canonical `avg_cash <= 0.95` active gate; `rel_v3` measures Sortino relative to equal-weight buy-and-hold where `0.00` = parity and closer to `0` is better).

| Model | Price (`$/1M` in/out) | Active (All-60) | `rel_v3` (All-60) | `rel_v3` (Clean-44) | `rel_v3` (Clean-42) | `uncapped` (All-60) | `exec48` Raw | `const30` (Full / Strict) |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **Aurora-R1 (Ours)** | **`$0.025 / $0.10`*** | **100.0%** | **-0.2044** | **-0.2050** | -0.2168 | -0.1005 | **95.70%** | 90.0% / 90.0% |
| Claude Fable 5.2 | `$8.00 / $40.00` | 100.0% | -0.2058 | -0.2070 | -0.2157 | **-0.0696** | 85.97% | **100.0%** / 76.7% |
| Gemini 4 Neon | `$3.00 / $15.00` | 100.0% | -0.2482 | -0.2194 | **-0.2046** | -0.1156 | 91.95% | **100.0%** / **100.0%** |
| DeepSeek-V4.1-Flash | `$0.30 / $1.20` | 100.0% | -0.3083 | -0.2601 | -0.2672 | -0.1716 | 84.66% | 93.3% / 93.3% |
| GPT-6.3 Astra *(Dec 13 update)* | `$8.00 / $40.00` | 86.7% | -0.5542 | -0.5806 | -0.5425 | -0.4467 | 84.07% | 93.3% / 60.0% |
| Nemotron-3-Ultra-550B | `$0.60 / $2.40` | 78.3% | -0.7006 | -0.8170 | -0.8597 | -0.6116 | 92.81% | 83.3% / 83.3% |
| GLM-5.4 | `$1.40 / $4.40` | 81.7% | -0.7453 | -0.8466 | -0.8713 | -0.6581 | 88.07% | 96.7% / 93.3% |
| GPT-6.2 Astra | `$8.00 / $40.00` | 78.3% | -0.7710 | -0.8764 | -0.8782 | -0.6685 | 84.56% | **100.0%** / 33.3% |
| Base Inkling-2-Mini | `$0.025 / $0.10` | 73.3% | -0.8016 | -0.8050 | -0.8487 | -0.7231 | 90.86% | 86.7% / 86.7% |
| Kimi-K3.1-Pro | `$2.00 / $10.00` | 73.3% | -0.8865 | -0.9690 | -0.9488 | -0.8033 | 85.10% | 86.7% / 73.3% |

*\*`$0.025/$0.10` is OpenRouter's base-model inference floor across 7 providers (up to `$0.15/$0.60`); serving the `Aurora-R1` LoRA adapter requires self-hosting (e.g., SGLang/vLLM/Modal). Claude Opus 5.5 (`$4/$20`) was also evaluated on `exec48` (`88.02%` raw / `93.5%` non-imitation).*

### 3-Role Progression (Base Inkling-2-Mini -> Aurora-R1)

| Role / Suite | Base Inkling-2-Mini | Aurora-R1 |
|---|---:|---:|
| **Role 1 — Planner** (`planner_chrono_39`) | `0.0%` (`0/39`) | **`97.44%`** (`38/39`) |
| **Role 2 — Tool Executor** (`exec48` Raw / Non-Imitation) | `90.86%` / `95.59%` | **`95.70%` / `97.81%`** (`#1` of 11) |
| **Role 3 — Strategy Author** (`Blind Test-C` Active / `rel_v3`) | `73.3%` / `-0.8016` | **`100.0%` / `-0.2044`** (`#1` of 10) |
| **Role 3 — Authoring Eval** (`authoring_eval_100` / `day75`) | `85.0%` / `-0.3923` | **`99.0%` / `-0.0265`** |
| **Unified 3-Role Composite** | `59.10%` | **`97.19%`** |

---

## Disclosures & Limitations

- **Disclosed prompt-template overlaps (`Clean-44` & `Clean-42`):** Our pre-publication audit (`auditCompetitionLeakage.py`) flagged `16/60` Blind Test-C constraint prompts as verbatim template copies of Rounds 2–4 GRPO prompts with a trailing tag and `2/60` (`const_002`, `const_010`) as parametric near-duplicates (Jaccard `0.947`/`0.973`), all evaluated on strictly unseen Universe-C stocks and `2024–2026` dates, plus `3/30` overlaps in `const30`. Stripping them leaves Aurora-R1 `#1` on Clean-44 (`-0.2050`) and statistically tied at the top on Clean-42 (`-0.2168`, `p >= 0.41` vs. Neon/Fable/DeepSeek; `p < 0.0001` ahead of GPT-6.3 Astra and the other 5 models).
- **No model beat buy-and-hold on average across all 60 blind prompts:** Aurora-R1 averaged `-1.35%` return (`-6.50%` alpha vs. `+5.15%` buy-and-hold) while staying `71.5%` invested (`21.23%` active MaxDD vs. `12.61%–18.96%` for more cash-heavy models).
- **Simulator-to-Rust parity:** Replaying `210` strategies across the open Python backtester and NexusTrade's production Rust engine showed a `1.70pp` median return gap (`9.5%` sign disagreement).
- **Decoding notes:** Aurora-R1 and Base Inkling ran at `T=0, reasoning_effort="none", max_tokens=2048`; closed flagships ran at `T=0, reasoning.effort="low", max_tokens=4096`; Kimi-K3.1-Pro hit Baseten's `8,192`-token provider completion cap on `11/60` prompts.

---

## About This Repository (Halo 1.3.0 Fork)

This repository is the public `work` branch fork of [White Circle Halo 1.3.0](https://github.com/whitecircle/halo) built for the December 2026 Halo Competition (`ft-inkling` track).

- Full Halo competition writeup & judging manifest: [`competition/SUBMISSION.md`](competition/SUBMISSION.md) and [`competition/submission.yaml`](competition/submission.yaml)
- Upstream Halo 1.3.0 documentation & recipes: [`human-docs/`](human-docs/README.md), [`agent-docs/`](agent-docs/README.md), [`examples/`](examples/)
- **License:** Changes to Halo are under the [Halo License](LICENSE). Aurora training, evaluation, and verification scripts under `aurora/` are Apache-2.0. The vendored `nexustrade` Python SDK is MIT. Trained weights follow the base model license (`thinkingmachines/Inkling-2-Mini`).
