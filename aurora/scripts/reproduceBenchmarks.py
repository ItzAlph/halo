#!/usr/bin/env python3
"""
Aurora-R1 Standalone CPU Benchmark Verifier (All 10 Models, $0 GPU, $0 API Keys).

Default mode (~1s, requires only `numpy`):
  Reads `aurora/results/all60_test_c_explorer.json` (all 10 models x 60 Blind Test-C prompts,
  including GPT-6.3 Astra) and deterministically reproduces:
    - All-60, Clean-44 (0 verbatim template overlap), and Clean-42 (0 near-duplicate Jaccard>=0.70)
      scoreboards
    - 50,000-resample paired bootstrap tests (seed=42) vs. Aurora-R1

Live CPU re-backtest mode (`--rebacktest`, requires `numpy pandas pyarrow huggingface_hub`):
  Downloads the redistributable CC-BY-4.0 IEX OHLCV parquet and Blind Test-C prompts from
  `austin-starks/nexustrade-aurora-executor-v1`, compiles the saved Python strategy code
  using the vendored MIT `nexustrade` SDK, runs all 3 out-of-sample backtest windows
  (`2024-07-01..2026-11-24`, next-open fills, 5 bps slippage) locally on CPU, and asserts
  numerical parity against the published scores.
    - By default `--rebacktest` verifies `aurora_r1` (60 strategies, 180 windows, ~3s) using
      the strict AST sandbox compiler (`compile_nt_sdk_isolated`, zero `exec()`).
    - Pass `--all-models --allow-python-exec` to re-backtest all 600 strategies across all
      10 models (including the 4 frontier models that use helper functions/loops) in isolated
      restricted-builtin child processes (~25s).
"""
from __future__ import annotations

import argparse
import json
import multiprocessing as mp
import sys
import time
from pathlib import Path
from typing import Any, Dict, List, Optional, Set, Tuple

import numpy as np

SCRIPTS_DIR = Path(__file__).resolve().parent
AURORA_DIR = SCRIPTS_DIR.parent
DEFAULT_EXPLORER = AURORA_DIR / "results" / "all60_test_c_explorer.json"
DEFAULT_HF_DATASET = "austin-starks/nexustrade-aurora-executor-v1"

DISCLOSED_VERBATIM_16: Set[str] = {
    "r2_testC_const_000", "r2_testC_const_001", "r2_testC_const_003", "r2_testC_const_004",
    "r2_testC_const_005", "r2_testC_const_006", "r2_testC_const_007", "r2_testC_const_008",
    "r2_testC_const_009", "r2_testC_const_011", "r2_testC_const_012", "r2_testC_const_013",
    "r2_testC_const_014", "r2_testC_const_015", "r2_testC_const_016", "r2_testC_const_017",
}
DISCLOSED_NEARDUP_18: Set[str] = DISCLOSED_VERBATIM_16 | {
    "r2_testC_const_002", "r2_testC_const_010",
}

MODEL_NAMES: Dict[str, str] = {
    "aurora_r1": "Aurora-R1 (Ours)",
    "fable_52": "Claude Fable 5.2",
    "gemini_neon": "Gemini 4 Neon",
    "deepseek_v41": "DeepSeek-V4.1-Flash",
    "gpt63_astra": "GPT-6.3 Astra",
    "nemotron_550b": "Nemotron-3-Ultra-550B",
    "glm_54": "GLM-5.4",
    "gpt62_astra": "GPT-6.2 Astra",
    "base_inkling": "Base Inkling-2-Mini",
    "kimi_k31": "Kimi-K3.1-Pro",
}


def _paired_bootstrap(a: np.ndarray, b: np.ndarray, n_boot: int = 50_000, seed: int = 42) -> Dict[str, Any]:
    diff = a - b
    n = len(diff)
    obs = float(np.mean(diff))
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, n, size=(n_boot, n))
    means = diff[idx].mean(axis=1)
    lo, hi = np.percentile(means, [2.5, 97.5])
    p = float(2.0 * min(np.mean(means <= 0.0), np.mean(means >= 0.0)))
    wins = int(np.sum(diff > 1e-12))
    losses = int(np.sum(diff < -1e-12))
    ties = int(n - wins - losses)
    return {
        "n": n,
        "diff": obs,
        "ci_lo": float(lo),
        "ci_hi": float(hi),
        "p": min(1.0, p),
        "wins": wins,
        "losses": losses,
        "ties": ties,
    }


def _print_subset_table(
    label: str,
    rows: List[Dict[str, Any]],
    model_ids: List[str],
    n_boot: int,
    seed: int,
) -> None:
    n = len(rows)
    stats = []
    for mid in model_ids:
        entries = [r["models"][mid] for r in rows]
        rels = np.array([float(e["rel_v3"]) for e in entries], dtype=float)
        act = [e for e in entries if e.get("active")]
        act_pct = 100.0 * len(act) / max(1, n)
        ret = float(np.mean([float(e["ret"]) for e in act])) if act else float("nan")
        alpha = float(np.mean([float(e["alpha"]) for e in act])) if act else float("nan")
        dd = float(np.mean([float(e["dd"]) for e in act])) if act else float("nan")
        stats.append((mid, act_pct, float(np.mean(rels)), ret, alpha, dd, rels))
    stats.sort(key=lambda x: x[2], reverse=True)

    print(f"\n=== {label} (n={n}) ===")
    print(f"{'Model':<24} {'Active%':>7} {'rel_v3':>8} {'ActRet%':>8} {'Alpha%':>8} {'MaxDD%':>7}")
    for mid, act_pct, rel_mean, ret, alpha, dd, _ in stats:
        print(
            f"{MODEL_NAMES.get(mid, mid):<24} {act_pct:7.1f} {rel_mean:8.4f} "
            f"{ret:8.2f} {alpha:8.2f} {dd:7.2f}"
        )

    ar = next(s[6] for s in stats if s[0] == "aurora_r1")
    print(f"\nPaired Bootstrap vs Aurora-R1 (rel_v3, n={n}, {n_boot:,} resamples, seed={seed}):")
    for mid, _, _, _, _, _, arr in stats:
        if mid == "aurora_r1":
            continue
        b = _paired_bootstrap(ar, arr, n_boot=n_boot, seed=seed)
        act_mask = np.array(
            [bool(r["models"]["aurora_r1"].get("active") and r["models"][mid].get("active")) for r in rows],
            dtype=bool,
        )
        n_both = int(np.sum(act_mask))
        ba = _paired_bootstrap(ar[act_mask], arr[act_mask], n_boot=n_boot, seed=seed) if n_both > 0 else None
        act_str = f" | active-only (n={n_both}): diff={ba['diff']:+.4f} p={ba['p']:.4f}" if ba else ""
        print(
            f"  vs {MODEL_NAMES.get(mid, mid):<22}: diff={b['diff']:+.4f} "
            f"CI95=[{b['ci_lo']:+.4f}, {b['ci_hi']:+.4f}] "
            f"W-L-T={b['wins']}-{b['losses']}-{b['ties']} p={b['p']:.4f}{act_str}"
        )


def _exec_permissive_child(code: str, q: mp.Queue) -> None:
    try:
        sys.path.insert(0, str(AURORA_DIR / "vendor" / "nexustrade_sdk"))
        import nexustrade as nt

        safe_builtins = {
            "range": range, "len": len, "min": min, "max": max, "abs": abs, "sum": sum,
            "float": float, "int": int, "str": str, "bool": bool, "list": list, "dict": dict,
            "tuple": tuple, "set": set, "enumerate": enumerate, "zip": zip, "round": round,
            "sorted": sorted, "all": all, "any": any, "isinstance": isinstance, "pow": pow,
            "True": True, "False": False, "None": None,
            "__import__": lambda name, *a, **k: nt if name == "nexustrade" else (_ for _ in ()).throw(
                ImportError(f"blocked import: {name}")
            ),
        }
        ns: Dict[str, Any] = {"__builtins__": safe_builtins, "nt": nt, "nexustrade": nt}
        exec(compile(code, "<strategy>", "exec"), ns, ns)
        book = ns.get("book")
        if book is None:
            for cand in ("portfolio", "p", "port", "my_portfolio", "result"):
                if cand in ns and hasattr(ns[cand], "to_dict"):
                    book = ns[cand]
                    break
        if book is None:
            for v in ns.values():
                if hasattr(v, "to_dict") and hasattr(v, "strategies"):
                    book = v
                    break
        if book is None:
            q.put((None, "missing_book_object"))
            return
        spec = book.to_dict() if hasattr(book, "to_dict") else (book if isinstance(book, dict) else None)
        q.put((spec, None))
    except Exception as exc:
        q.put((None, f"{type(exc).__name__}: {exc}"))


def _compile_full_python_isolated(code: str, timeout_s: float = 8.0) -> Tuple[Optional[Dict[str, Any]], Optional[str]]:
    ctx = mp.get_context("spawn")
    q: mp.Queue = ctx.Queue()
    proc = ctx.Process(target=_exec_permissive_child, args=(code, q))
    proc.start()
    proc.join(timeout=timeout_s)
    if proc.is_alive():
        proc.terminate()
        proc.join(timeout=2.0)
        return None, "timeout"
    if not q.empty():
        return q.get()
    return None, "empty_child_result"


def _run_rebacktest(
    rows: List[Dict[str, Any]],
    models_to_check: List[str],
    hf_dataset: str,
    allow_python_exec: bool,
) -> int:
    sys.path.insert(0, str(SCRIPTS_DIR))
    sys.path.insert(0, str(AURORA_DIR / "vendor" / "nexustrade_sdk"))
    from huggingface_hub import hf_hub_download
    from constraintVerifier import verify_prompt_constraints
    from ntSdkAdapter import compile_nt_sdk_isolated
    from simpleBacktester import PriceStore, run_multi_window_backtest

    t0 = time.time()
    print(f"\nDownloading CC-BY-4.0 IEX OHLCV & Blind Test-C prompts from {hf_dataset} ...")
    pq_path = hf_hub_download(hf_dataset, "round2_v2/data/iex_eval_daily_ohlcv_r2.parquet", repo_type="dataset")
    prompts_path = hf_hub_download(
        hf_dataset,
        "round2_v2/prompts/round2_eval_test_universe_c_pit2024_v2.jsonl",
        repo_type="dataset",
    )
    store = PriceStore.from_parquet(pq_path, interval="Day")
    prompts = {
        json.loads(line)["prompt_id"]: json.loads(line)
        for line in Path(prompts_path).read_text(encoding="utf-8").splitlines()
        if line.strip()
    }

    any_fail = 0
    print("\n=== LIVE CPU RE-BACKTEST VERIFICATION (5 bps next-open, 3 OOS windows 2024-07..2026-11) ===")
    print(f"{'Model':<24} {'Checked':>8} {'Active':>8} {'Live rel_v3':>12} {'Pub rel_v3':>11} {'MaxDiff':>9} {'Status':>8}")
    for mid in models_to_check:
        mt0 = time.time()
        live_rels: List[float] = []
        pub_rels: List[float] = []
        diffs: List[float] = []
        live_active = 0
        for row in rows:
            pid = row["pid"]
            p = prompts[pid]
            pub_entry = row["models"][mid]
            pub_rel = float(pub_entry["rel_v3"])
            pub_rels.append(pub_rel)
            code = pub_entry.get("code") or ""

            spec, err = compile_nt_sdk_isolated(code, max_ast_nodes=4000, max_statements=250, disallow_sidecars=True)
            if (err or spec is None) and allow_python_exec and code.strip():
                spec, err = _compile_full_python_isolated(code)

            if err or spec is None:
                live_rel = -2.75
            else:
                cok = True
                if p.get("task_type") == "constraint":
                    cok, _ = verify_prompt_constraints(spec, p.get("constraints") or {})
                if not cok:
                    live_rel = -2.25
                else:
                    tmap = p["ticker_map"]
                    bticks = list(tmap.values())
                    res_r = run_multi_window_backtest(
                        spec,
                        store,
                        p["windows"],
                        benchmark_tickers=bticks,
                        allowed_tickers=bticks,
                        ticker_map=tmap,
                        slippage_bps=5.0,
                        score_mode="relative_sortino_v3",
                    )
                    wins = res_r.get("windows") or []
                    tot_tr = sum(int(w.get("num_trades", 0)) for w in wins)
                    avg_c = float(np.mean([float(w.get("avg_cash_fraction", 1.0)) for w in wins])) if wins else 1.0
                    active = bool(res_r.get("valid")) and tot_tr > 0 and avg_c <= 0.95
                    if active:
                        live_active += 1
                    live_rel = float(res_r["aggregate_score"]) if active else (-2.00 if res_r.get("valid") else -2.50)

            live_rels.append(live_rel)
            diffs.append(abs(live_rel - pub_rel))

        max_diff = max(diffs) if diffs else 0.0
        mean_live = float(np.mean(live_rels))
        mean_pub = float(np.mean(pub_rels))
        ok = max_diff < 1e-3
        if not ok:
            any_fail = 1
        status = f"PASS ({time.time()-mt0:.1f}s)" if ok else "MISMATCH"
        print(
            f"{MODEL_NAMES.get(mid, mid):<24} {len(rows):>5}/60 {live_active:>5}/60 "
            f"{mean_live:12.4f} {mean_pub:11.4f} {max_diff:9.6f} {status:>14}"
        )

    print(f"\nTotal live CPU re-backtest time: {time.time() - t0:.2f}s")
    return any_fail


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Reproduce all 10-model Aurora-R1 Blind Test-C scores and optionally re-backtest raw code on CPU."
    )
    parser.add_argument("--explorer-json", type=Path, default=DEFAULT_EXPLORER)
    parser.add_argument("--hf-dataset", default=DEFAULT_HF_DATASET)
    parser.add_argument("--n-boot", type=int, default=50_000)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument(
        "--rebacktest",
        action="store_true",
        help="Download public CC-BY-4.0 IEX OHLCV parquet and re-compile/re-backtest saved Python strategies live on CPU.",
    )
    parser.add_argument(
        "--model",
        default="aurora_r1",
        help="Model ID to re-backtest when --rebacktest is set (default: aurora_r1).",
    )
    parser.add_argument(
        "--all-models",
        action="store_true",
        help="Re-backtest all 10 models (600 strategies). Requires --allow-python-exec for models that use helper functions/loops.",
    )
    parser.add_argument(
        "--allow-python-exec",
        action="store_true",
        help="Allow restricted-builtin subprocess exec() fallback for frontier models that emit helper functions/loops outside strict AST.",
    )
    args = parser.parse_args()

    rows = json.loads(args.explorer_json.read_text(encoding="utf-8"))
    model_ids = list(rows[0]["models"].keys())

    _print_subset_table("BLIND TEST-C ALL-60 (10 MODELS)", rows, model_ids, args.n_boot, args.seed)
    c44 = [r for r in rows if r["pid"] not in DISCLOSED_VERBATIM_16]
    _print_subset_table("BLIND TEST-C CLEAN-44 (0 VERBATIM OVERLAP)", c44, model_ids, args.n_boot, args.seed)
    c42 = [r for r in rows if r["pid"] not in DISCLOSED_NEARDUP_18]
    _print_subset_table("BLIND TEST-C CLEAN-42 (0 NEAR-DUPLICATE JACCARD>=0.70)", c42, model_ids, args.n_boot, args.seed)

    if args.rebacktest:
        if args.all_models:
            if not args.allow_python_exec:
                print(
                    "\nNote: Passing --all-models without --allow-python-exec evaluates all 10 models under strict AST only "
                    "(Fable/GPT-6.2/GPT-6.3/Kimi require --allow-python-exec to match full-Python microVM scores)."
                )
            targets = model_ids
        else:
            if args.model not in model_ids:
                raise SystemExit(f"Unknown --model {args.model!r}; choices: {', '.join(model_ids)}")
            targets = [args.model]
        return _run_rebacktest(rows, targets, args.hf_dataset, allow_python_exec=args.allow_python_exec)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
