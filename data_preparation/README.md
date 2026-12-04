# Phase 1 and Phase 2 data preparation

This module creates five disjoint bank-client partitions across four observed
benchmarks: German Credit, Taiwan Credit, Home Credit, and Lending Club. Phase 2
then preprocesses each bank locally using that bank's training split only.
Phase 3 consumes those artifacts for dataset-specific local model training;
privacy, secure aggregation, encryption, and federated aggregation remain out
of scope.

Run from the `FL` directory:

```powershell
python -m data_preparation.prepare
python -m data_preparation.preprocess --force
```

The default configuration uses:

- Bank 1 from German Credit (`german/german.csv`), with German `kredit=0` mapped to default `1` and `kredit=1` mapped to non-default `0`;
- Banks 2 and 3 from Taiwan Credit (`taiwan/taiwan.csv`), using the original binary default target;
- Bank 4 from Home Credit (`application_train.csv`), using `TARGET`;
- Bank 5 from Lending Club, using only `Fully Paid` and `Charged Off` outcomes; unresolved statuses such as `Current` are excluded;
- the full accepted Lending Club file is scanned using a selected, maintainable feature subset;
- seed: `42`;
- 15% global holdout test split;
- 20% validation split inside each client partition;
- two Taiwan banks with different label and feature distributions.

Generated raw partitions, fitted transformers, and provenance assignments are
written to `data_preparation/output/`, `data_preparation/preprocessed/`, and
`data_preparation/models/` after Phase 3 training; these runtime artifacts are
ignored by version control. The React app reads metadata through
`backend/service.py`, with `public/data/partition_manifest.json` as a clearly
labelled fallback when the API is unavailable. No raw rows are sent to the
frontend.

Phase 2 uses training-only median/mode imputation, scaling, and one-hot
encoding. The active on-demand path applies each dataset's registered
training-only imbalance strategy; Bank 5 Lending Club uses categorical-aware
SMOTE with `sampling_strategy="auto"` and seed `42`. Validation and each
source-specific global holdout are transformed without refitting or resampling.
The legacy batch path retains its historical training sample-weight behavior
and is not the API path. Because the benchmarks have different columns, each
bank retains its own source schema.

The five loan categories are listed in `loan_profiles.json`. The referenced
`params.pdf` was not available during implementation, so all five compatibility
statuses intentionally remain `UNRESOLVED`; no loan-specific value or
derivation was invented.

The older files directly under `data_preparation/preprocessed/bank-*` are legacy
offline artifacts. The API does not treat them as a new run. New on-demand runs
are written under `preprocessed/runs/<run_id>/<bank_id>/` and are exposed only
after validation through `preprocessed/latest/<bank_id>.json`.

To use another observed source, update `config.json` or pass a path explicitly:

```powershell
python -m data_preparation.prepare --source "C:\path\to\observed.csv"
```

The replacement source must have a binary target, a common feature schema, and
enough minority-class rows to satisfy the configured profiles. Invalid or
insufficient configurations fail loudly rather than duplicating rows.
