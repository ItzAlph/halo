> **Independent Alpha Discovery research branch** — [Open our visual research dashboard](research/alpha-discovery/README.md) for strategy results, equity curves, stress tests, architecture, verified engineering checks and all 26 research phases. Research only; not verified profitable or connected to live trading. The original Aurora-R1 README below is retained unchanged for attribution and context.

<div align="center">

# Aurora-R1

**A compact open-source trading AI that matched Claude Fable 5.2 and beat GPT-6.3 Astra across 60 blind market tests — at 1/300th the base inference cost.**

<br />

[![Model weights](https://img.shields.io/badge/Model_weights-Hugging_Face-22c55e?style=for-the-badge)](https://huggingface.co/austin-starks/Aurora-R1)
[![Open dataset](https://img.shields.io/badge/Open_dataset-Hugging_Face-4bc0c0?style=for-the-badge)](https://huggingface.co/datasets/austin-starks/nexustrade-aurora-executor-v1)
[![Interactive explorer](https://img.shields.io/badge/Interactive-10--Model_Explorer-c9a84c?style=for-the-badge)](https://aurora-r1.lovable.app/)
[![Technical blog](https://img.shields.io/badge/Read-Technical_Writeup-64748b?style=for-the-badge)](https://nexustrade.io/blog/aurora-r1-open-source-trading-ai-20261210)

<br />

<img src="aurora/assets/benchmark_10models.png" alt="4-panel benchmark chart comparing Aurora-R1 against 9 closed and open-weights frontier models including Claude Fable 5.2, Gemini 4 Neon, DeepSeek-V4.1-Flash, and GPT-6.3 Astra across Blind Test-C validity, risk-adjusted Sortino, exec48 agent execution, and const30 constraints." width="100%" />

<br />

| Blind Test-C Active Valid | Blind Test-C `rel_v3` (All-60) | Clean-44 (`0` verbatim) | Agent Tool Calling (`exec48`) | Base Inference Floor |
| ---: | ---: | ---: | ---: | ---: |
| **100.0%** (`60/60`) | **-0.2044** (`#1` of 10) | **-0.2050** (`#1` of 10) | **95.70%** (`#1` of 11) | **`$0.025 / $0.10`**\* |

<sub>60 blind, ticker-masked out-of-sample tests across 48 unseen stocks (`2024-07-01` to `2026-11-24`, after a 6-month embargo past `<= 2023-12-29` training data, `5 bps` next-open fills). Updated Dec 13, 2026 with OpenAI's GPT-6.3 Astra. \*Base `Inkling-2-Mini` OpenRouter floor across 7 providers; Aurora-R1's `61.8 MB` LoRA adapter requires self-hosting.</sub>

<br />

**Verify every number on a laptop in ~5 seconds (`$0`, no GPU, no API keys):**
`git clone https://github.com/austin-starks/halo.git && cd halo && python3 -m venv .venv && source .venv/bin/activate && pip install numpy pandas pyarrow huggingface_hub && python aurora/scripts/reproduceBenchmarks.py --rebacktest`

</div>

---

## Contents

- [What is this?](#what-is-this)
- [How the benchmark works (plain English)](#how-the-benchmark-works-plain-english)
- [Results (10 models)](#results-10-models)
- [See one real blind strategy](#see-one-real-blind-strategy)
- [Reproduce it](#reproduce-it)
- [Use Aurora-R1 in Python](#use-aurora-r1-in-python)
- [What's inside](#whats-inside)
- [Cost](#cost)
- [Limitations & disclosures](#limitations--disclosures)
- [License & competition manifest](#license--competition-manifest)

---

## What is this?

Frontier language models like Claude Fable 5.2 and GPT-6.3 Astra cost **$8 per million input tokens and $40 per million output tokens**. When an autonomous trading agent plans a workflow, queries market data, writes strategy code, inspects backtest results, and revises its rules over many turns, those token costs add up fast.

**Aurora-R1** tests whether a tiny open-source base model ([`thinkingmachines/Inkling-2-Mini`](https://huggingface.co/thinkingmachines/Inkling-2-Mini)) post-trained on real algorithmic trading workflows can match frontier flagships at a tiny fraction of the inference cost. Using [White Circle Halo 1.3.0](https://github.com/whitecircle/halo), I trained one **`61.8 MB` LoRA adapter** (`r=64, alpha=128`) through multi-stage supervised fine-tuning (SFT) plus three iterative rounds of Offline GRPO reinforcement learning so a single fast, deterministic model (`T=0`, `reasoning_effort=none`) handles all three live NexusTrade trading roles:

| Role | What it does | Base Inkling-2-Mini | **Aurora-R1** |
| --- | --- | ---: | ---: |
| **1. Planner** | Turns a user's trading goal into a valid ordered workflow plan grounded in a 100-tool catalog (`planner_chrono_39`). | `0.0%` (`0/39`) | **`97.4%`** (`38/39`) |
| **2. Tool Executor** | Calls the right platform APIs with exact JSON arguments across multi-turn conversations (`exec48`). | `90.9%` | **`95.7%`** (`#1` of 11) |
| **3. Strategy Author** | Writes runnable Python strategies in the open-source MIT `nexustrade` SDK that obey risk limits and trade actively out of sample (`Blind Test-C`). | `73.3%` (`-0.8016`) | **`100.0%`** (`-0.2044`) |

<img src="aurora/assets/training_and_architecture.png" alt="Left: Base Inkling-2-Mini vs Aurora-R1 accuracy across Planner, Tool Executor, Strategy Author, and 3-Role Composite. Right: Held-out Universe-B validation climb from Stage-1.6 SFT (-0.3606) through GRPO Round 4 Aurora-R1 (-0.1436)." width="100%" />

---

## How the benchmark works (plain English)

If a trading model sees real ticker names like `NVDA` or `AAPL` from historical data, it can cheat by memorizing which stocks went up in pretraining. Every test here is designed to make memorization impossible:

- **Strict time & stock split:** All training data ends on or before **`2023-12-29`** across **73 Universe-A stocks**. After a **6-month embargo**, **Blind Test-C** tests **60 prompts** across **48 completely unseen Universe-C stocks** over 3 disjoint future windows from **`2024-07-01` to `2026-11-24`**. Every stock ticker is masked to `ASSET_1` through `ASSET_4`.
- **Matched execution:** All 600 generated Python strategies (10 models × 60 prompts) run inside isolated **Baseten Sandbox microVMs** with full Python freedom and realistic **`5 bps` slippage, next-open fills**, using openly redistributable **CC-BY-4.0 IEX** daily OHLCV prices.
- **Metric glossary:**
  - **Active Valid %:** Share of the 60 prompts where the model's code compiled, obeyed all prompt constraints, executed trades, and didn't sit almost entirely in cash (`avg_cash <= 0.95`).
  - **`rel_v3` (primary score):** Risk-adjusted Sortino score relative to equal-weight buy-and-hold across all 3 windows (`0.00` = buy-and-hold parity; **closer to `0.00` is better**; failed/idle strategies receive fixed penalties).
  - **`Clean-44` & `Clean-42`:** Stricter subsets created after our pre-publication leakage audit flagged `16/60` constraint prompts that reused GRPO training templates verbatim (on unseen stocks/dates) plus `2/60` near-duplicates. `Clean-44` strips all 16 verbatim templates; `Clean-42` strips all 18 (zero near-duplicates above Jaccard `0.70`).
  - **`exec48`:** Multi-turn autonomous agent JSON tool-calling accuracy across 48 held-out production turns (11 models tested, including Claude Opus 5.5).
  - **`const30`:** Hard structural constraint obedience (e.g., exact indicator windows, stop-loss thresholds, rebalancing caps) across 30 prompts.

---

## Results (10 models)

| Model | Price (`$/1M` in/out) | Active (All-60) | `rel_v3` (All-60) | `rel_v3` (Clean-44) | `rel_v3` (Clean-42) | `uncapped` (All-60) | `exec48` Raw | `const30` (Full / Strict) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| **Aurora-R1 (Ours)** | **`$0.025 / $0.10`*** | **100.0%** | **-0.2044** | **-0.2050** | -0.2168 | -0.1005 | **95.70%** | 90.0% / 90.0% |
| Claude Fable 5.2 | `$8.00 / $40.00` | 100.0% | -0.2058 | -0.2070 | -0.2157 | **-0.0696** | 85.97% | **100.0%** / 76.7% |
| Gemini 4 Neon | `$3.00 / $15.00` | 100.0% | -0.2482 | -0.2194 | **-0.2046** | -0.1156 | 91.95% | **100.0% / 100.0%** |
| DeepSeek-V4.1-Flash | `$0.30 / $1.20` | 100.0% | -0.3083 | -0.2601 | -0.2672 | -0.1716 | 84.66% | 93.3% / 93.3% |
| GPT-6.3 Astra *(Dec 13)* | `$8.00 / $40.00` | 86.7% | -0.5542 | -0.5806 | -0.5425 | -0.4467 | 84.07% | 93.3% / 60.0% |
| Nemotron-3-Ultra-550B | `$0.60 / $2.40` | 78.3% | -0.7006 | -0.8170 | -0.8597 | -0.6116 | 92.81% | 83.3% / 83.3% |
| GLM-5.4 | `$1.40 / $4.40` | 81.7% | -0.7453 | -0.8466 | -0.8713 | -0.6581 | 88.07% | 96.7% / 93.3% |
| GPT-6.2 Astra | `$8.00 / $40.00` | 78.3% | -0.7710 | -0.8764 | -0.8782 | -0.6685 | 84.56% | **100.0%** / 33.3% |
| Base Inkling-2-Mini *(No RL)* | `$0.025 / $0.10`* | 73.3% | -0.8016 | -0.8050 | -0.8487 | -0.7231 | 90.86% | 86.7% / 86.7% |
| Kimi-K3.1-Pro | `$2.00 / $10.00` | 73.3% | -0.8865 | -0.9690 | -0.9488 | -0.8033 | 85.10% | 86.7% / 73.3% |

- **Statistical tests (50,000 paired bootstraps, seed 42):** On **All-60**, Aurora-R1 statistically ties Claude Fable 5.2 (`+0.0014`, `p = 0.96`, `36W-24L`) and Gemini 4 Neon (`+0.0438`, `p = 0.28`, `32W-28L`), edges DeepSeek-V4.1-Flash (`+0.1039`, `41W-19L`, `p = 0.050`), and beats GPT-6.3 Astra (`+0.3498`, `43W-17L`, `p < 0.0001`; active-only `+0.1570` on `n = 52`, `p = 0.0001`) plus the other 5 models at `p < 0.0001`.
- **Holds on zero-overlap subsets:** Aurora-R1 ranks `#1` on **Clean-44** (`-0.2050`) and stays in a tight four-way tie at the top on **Clean-42** (`-0.2168`, `p >= 0.41` vs. Neon/Fable/DeepSeek; `p < 0.0001` ahead of GPT-6.3 Astra and the rest).
- **Agent tool calling (`exec48`):** `#1` of 11 models at **`95.70%` raw** (`97.81%` non-imitation), ahead of Nemotron-3-Ultra-550B (`92.81%`), Gemini 4 Neon (`91.95%`), Base Inkling (`90.86%`), Claude Opus 5.5 (`88.02%`, evaluated on `exec48` only), Claude Fable 5.2 (`85.97%`), GPT-6.2 Astra (`84.56%`), and GPT-6.3 Astra (`84.07%`).
- **3-role determinism:** Verified `100%` identical across 3 independent `T=0` H200 SGLang repeats (seeds `42`/`43`/`44`, `3.2–4.7 min` warm): **3-role composite `59.10%` → `97.19%`**.

---

## See one real blind strategy

Aggregate numbers hide what the model actually writes. Below is the verbatim 18-line Python strategy Aurora-R1 wrote for Clean-42 prompt `r2_testC_auth_033` (zero overlap with training). It never saw the real tickers (`BK`, `PEAK`, `ANSS`, `MMC`) — only `ASSET_1..4`:

```python
import nexustrade as nt

book = nt.portfolio(
    "Pullback Swing",
    [
        nt.strategy(
            "Buy Pullback",
            (nt.Price("ASSET_1") < nt.SMA("ASSET_1", 20))
            & (nt.Price("ASSET_1") > nt.SMA("ASSET_1", 50))
            & (nt.DaysSinceOrder("ASSET_1", "Buy") >= nt.Value(5)),
            nt.buy(nt.stock_asset("ASSET_1"), 100, allocation_type="percent of buying power"),
        ),
        nt.strategy(
            "Sell Stop Loss",
            (nt.PositionValue("ASSET_1") > nt.Value(0))
            & (nt.Price("ASSET_1") < nt.Multiply(nt.PositionEntryPrice("ASSET_1"), nt.Value(0.92))),
            nt.sell(nt.stock_asset("ASSET_1"), 100, allocation_type="percent of position"),
        ),
    ],
    initial_value=10000,
)
```

Across all 3 blind windows (`Jul 2024 – Nov 2026`), this strategy beat equal-weight buy-and-hold every time, averaging **`+24.80%`** return (`+15.38%` alpha, Sharpe `1.38`, Sortino `2.05`). You can inspect all 600 generated strategies side-by-side at **[aurora-r1.lovable.app](https://aurora-r1.lovable.app/)**.

<img src="aurora/assets/blind_showcase_r2_testC_auth_033.png" alt="Equity curves for Clean-42 prompt r2_testC_auth_033 (May 2025 to Feb 2026) showing Aurora-R1 at +34.76% vs +12.75% Equal-Weight Buy & Hold and -0.27% to +7.54% across all 9 comparison models." width="100%" />

---

## Reproduce it

Every number in this repo, the Hugging Face model card, the blog post, and the interactive explorer is reproducible locally. Pick the depth that matches your machine:

### Option 1 — Laptop / CPU verification (~5 seconds, `$0`, no GPU, no API keys)

Works on any macOS or Linux laptop with Python 3.10+. Using a virtual environment avoids macOS/Ubuntu PEP-668 `externally-managed-environment` errors:

```bash
git clone -b work https://github.com/austin-starks/halo.git
cd halo
python3 -m venv .venv && source .venv/bin/activate
pip install numpy pandas pyarrow huggingface_hub

# 1. Reproduce all 10-model scoreboards (All-60, Clean-44, Clean-42) + 50k bootstraps
#    AND compile + live-backtest all 60 Aurora-R1 strategies on public CC-BY-4.0 IEX data (~3s)
python aurora/scripts/reproduceBenchmarks.py --rebacktest

# 2. Verify zero ticker, temporal, Role-1, Role-2, and Clean-42 leakage (~4s)
python aurora/scripts/auditCompetitionLeakage.py --allow-disclosed-template-overlaps
```

**What a passing run looks like:**

```text
=== LIVE CPU RE-BACKTEST VERIFICATION (5 bps next-open, 3 OOS windows 2024-07..2026-11) ===
Model                     Checked   Active  Live rel_v3  Pub rel_v3   MaxDiff   Status
Aurora-R1 (Ours)            60/60    60/60      -0.2044     -0.2044  0.000048    PASS (2.7s)
```

### Option 2 — Live CPU re-backtest all 600 strategies across all 10 models (~50s, `$0`)

Re-compiles and re-backtests every single saved strategy across all 10 models (1,800 out-of-sample windows) locally on your CPU and asserts `MaxDiff <= 0.000050` for every model:

```bash
python aurora/scripts/reproduceBenchmarks.py --rebacktest --all-models --allow-python-exec
```

*(To verify the frozen 9-model Halo competition manifest table with only `numpy`, run `python aurora/scripts/computeBootstrapStats.py`.)*

### Option 3 — Full from-scratch GPU evaluation (~8 min on 1× H200, `$0` API keys)

Downloads `thinkingmachines/Inkling-2-Mini`, applies `austin-starks/Aurora-R1`, pulls the held-out prompts and CC-BY-4.0 IEX prices from `austin-starks/nexustrade-aurora-executor-v1`, generates completions from raw weights at `T=0`, compiles with the vendored MIT `nexustrade` SDK, and backtests everything end to end:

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

Omitting `--suites` evaluates all 5 suites (`planner_chrono_39`, `exec48`, `constraint_eval_30`, `authoring_eval_100`, `test_universe_c`). Pass `--score-only --preds-dir /tmp/aurora_eval` afterward to re-score saved completions on CPU.

---

## Use Aurora-R1 in Python

Load the `61.8 MB` LoRA adapter on top of `thinkingmachines/Inkling-2-Mini` with `transformers` + `peft`:

```python
import torch
from peft import PeftModel
from transformers import AutoModelForCausalLM, AutoTokenizer

base_id = "thinkingmachines/Inkling-2-Mini"
rev = "fcd43a4241eb71e9f56f5f4d4bb125438cc613d9"

tokenizer = AutoTokenizer.from_pretrained(base_id, revision=rev, trust_remote_code=True)
model = AutoModelForCausalLM.from_pretrained(
    base_id, revision=rev, dtype=torch.bfloat16, device_map="auto", trust_remote_code=True
)
model = PeftModel.from_pretrained(model, "austin-starks/Aurora-R1").merge_and_unload().eval()
```

---

## What's inside

Because this repository is a public fork of [White Circle Halo 1.3.0](https://github.com/whitecircle/halo) for the December 2026 Halo Competition, top-level folders like `halo/`, `examples/`, `docker/`, and `human-docs/` belong to upstream Halo. **Everything specific to Aurora-R1 lives inside `aurora/` and `competition/`:**

| Path | What it does |
| --- | --- |
| [`aurora/scripts/reproduceBenchmarks.py`](aurora/scripts/reproduceBenchmarks.py) | Standalone CPU verifier for all 10 models (All-60, Clean-44, Clean-42, 50k paired bootstraps, and `--rebacktest` live strategy execution). |
| [`aurora/scripts/auditCompetitionLeakage.py`](aurora/scripts/auditCompetitionLeakage.py) | Audits temporal, ticker, Role-1, Role-2, and near-duplicate prompt leakage against the public HF dataset. |
| [`aurora/scripts/evalAurora3RoleOffline.py`](aurora/scripts/evalAurora3RoleOffline.py) | Full zero-API-key GPU evaluation harness across all 5 suites (`planner_chrono_39`, `exec48`, `const30`, `authoring_eval_100`, `test_universe_c`). |
| [`aurora/scripts/simpleBacktester.py`](aurora/scripts/simpleBacktester.py) | Deterministic multi-window OHLCV backtester (`5 bps` slippage, next-open fills, Rust-parity audited). |
| [`aurora/vendor/nexustrade_sdk/`](aurora/vendor/nexustrade_sdk/) | Vendored MIT-licensed `nexustrade` Python SDK used to compile strategies. |
| [`aurora/scripts/aurora_stage16_3role_sft.yaml`](aurora/scripts/aurora_stage16_3role_sft.yaml) | Halo 1.3.0 Stage-1.6 3-role SFT config (`r=16`). |
| [`aurora/scripts/aurora_round4_offline_grpo_hf.yaml`](aurora/scripts/aurora_round4_offline_grpo_hf.yaml) | Final Round-4 Offline GRPO config (plus Rounds 2, 3, and 5 configs alongside it). |
| [`aurora/results/all60_test_c_explorer.json`](aurora/results/all60_test_c_explorer.json) | All 600 generated Python strategies, window returns, and equity curves across all 10 models. |
| [`aurora/results/blind_test_c_per_prompt_9models.json`](aurora/results/blind_test_c_per_prompt_9models.json) | Frozen 9-model competition per-prompt results (`computeBootstrapStats.py` input). |
| [`competition/SUBMISSION.md`](competition/SUBMISSION.md) · [`submission.yaml`](competition/submission.yaml) | Official White Circle Halo Competition submission writeup and judging manifest. |

---

## Cost

| Workload | Hardware / Provider | Cost |
| --- | --- | ---: |
| **Verify all 10 models + live CPU re-backtest** | Any laptop (`reproduceBenchmarks.py --rebacktest`) | **`$0.00`** |
| **Full from-scratch Blind Test-C GPU eval** | 1× H200 (~8 min, `evalAurora3RoleOffline.py`) | **~$0.50** |
| **Full end-to-end R&D + SFT + 4 GRPO rounds + 3 repeats** | Modal (`$458.68`), HF Jobs (`$154.58`), NVIDIA Brev (`$101.76`) | **`$715.02`** |
| **Frontier evals & calibrated LLM judging** | Baseten Model APIs (`$10.16`), Baseten microVMs (`$0.01`), Nebius (`~$20`), OpenAI Batch GPT-6.3 (`$2.52`), OpenRouter | **~$40** |

---

## Limitations & disclosures

- **Not financial advice & not profitable on average across all 60 prompts:** Averaged across all 60 blind tests, Aurora-R1 returned `-1.35%` (`-6.50%` alpha against `+5.15%` equal-weight buy-and-hold; `22/60` prompts finished positive, `9/60` beat buy-and-hold). Staying `71.5%` invested also produced a higher active max drawdown (`21.23%`) than cash-heavy models (`12.61%–18.96%`).
- **Disclosed prompt-template overlaps (`Clean-44` & `Clean-42`):** `16/60` Blind Test-C constraint prompts reused Rounds 2–4 GRPO templates verbatim on unseen stocks and dates, plus `2/60` near-duplicates (`const_002`, `const_010`) and `3/30` overlaps in `const30`. Both strict filtered cuts (`Clean-44` and `Clean-42`) are reported above and verified by `reproduceBenchmarks.py` and `auditCompetitionLeakage.py`.
- **Simulator-to-Rust parity gap:** Replaying `210` strategies across the open Python backtester and NexusTrade's production Rust engine showed a `1.70pp` median return gap (`9.5%` sign disagreement).
- **Hard constraints & decoding settings:** On full-Python `const30`, Aurora-R1 scored `90.0%`, trailing Fable, Neon, and GPT-6.2 Astra (`100.0%`), GLM-5.4 (`96.7%`), and GPT-6.3 Astra / DeepSeek (`93.3%`). Closed flagships ran at `reasoning.effort="low"`; Kimi-K3.1-Pro hit Baseten's `8,192`-token completion cap on `11/60` prompts.
- **Self-hosting required:** Base Inkling-2-Mini's `$0.025/$0.10` OpenRouter floor covers the unadapted weights; serving Aurora-R1's `61.8 MB` LoRA adapter in production requires self-hosting (e.g., SGLang, vLLM, or Modal).

---

## License & competition manifest

- **Aurora code & evals (`aurora/`):** Apache-2.0
- **Vendored `nexustrade` Python SDK:** MIT
- **Evaluation OHLCV data:** CC-BY-4.0 (DataLibrary IEX)
- **Changes to upstream Halo:** [Halo License](LICENSE) · Upstream Halo 1.3.0 docs live in [`human-docs/`](human-docs/README.md) and [`agent-docs/`](agent-docs/README.md).
- **Model weights:** Follow base model license (`thinkingmachines/Inkling-2-Mini`).
