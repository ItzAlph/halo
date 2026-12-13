# Aurora-R1 research archive

This branch preserves the upstream Aurora/HALO source and adds an independent local download helper. It does not modify the original training or evaluation code.

## Official sources

- [Aurora adapter](https://huggingface.co/austin-starks/Aurora-R1)
- [Training/evaluation dataset](https://huggingface.co/datasets/austin-starks/nexustrade-aurora-executor-v1)
- [Inkling-2-Mini](https://huggingface.co/thinkingmachines/Inkling-2-Mini), pinned to the revision in the upstream README
- [Upstream code](https://github.com/austin-starks/halo/tree/work)

## Download

From the root of this branch, using Python 3.10+:

```sh
python -m pip install huggingface_hub
python research/download_aurora_assets.py --include-dataset --include-base
```

Downloads all files in the selected published snapshots into ~/aurora-r1-assets, outside this public repository. Each source revision and path is recorded in manifest.json. Keep the original license and attribution files. Review each upstream license, dataset-specific terms, and model acceptable-use policy before redistribution or commercial training. The public dataset is not necessarily the complete original private training corpus.

No model binaries are committed to this public fork. The base checkpoint alone is approximately 20 GB; ensure adequate disk space. For archival redistribution, use a separate private repository or artifact storage with appropriate access and capacity only after checking permissions and terms.

## Reproduction

See the upstream README for exact benchmark commands. The CPU reproduction does not require the foundation weights; generating new completions does. Run upstream code and generated strategies only in a disposable, isolated environment with no exchange credentials or other secrets. Do not enable arbitrary generated Python execution outside a suitable sandbox. Published results have not yet been independently reproduced on this fork.

## Research goal

Preserve the original baseline; evaluate planner, tool executor and strategy author separately before exploring a crypto-native Unruled equivalent. Keep code, training and held-out evaluation datasets separate. Record provenance, time splits, execution assumptions and leakage audits. Do not infer profitable live performance from strategy validity.
