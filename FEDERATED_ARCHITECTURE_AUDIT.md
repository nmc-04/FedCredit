# Federated Architecture and Model Compatibility Audit

Audit date: 2026-12-03  
Scope: Phase 4 read-only audit  
Implementation status: no source, artifact, dataset, API, or frontend changes were made in this phase

## Executive conclusion

The current five local models are not compatible with FedAvg or another direct parameter-averaging algorithm.

The verified local implementation uses:

- Four source-specific transformed feature schemas.
- Two estimator families: LightGBM and XGBoost.
- Different tree structures and parameter tensors.
- Different target definitions and observation horizons.
- Dataset-specific preprocessing and class-imbalance handling.

Therefore, the existing Bank 1–5 models must remain local benchmark models. A genuine federated round requires a new common feature contract, a new common model family, a common target definition, and new versioned round/update protocols.

## Verified current bank matrix

| Bank | Dataset | Raw features | Transformed features | Target source | Normalized mapping | Local model | Local data split |
|---|---|---:|---:|---|---|---|---|
| Bank 1 | German Credit | 20 | 68 | `kredit` | `0 → default`, `1 → non-default` | LightGBM | 560 train / 140 validation |
| Bank 2 | Taiwan Credit | 23 | 81 | `default payment next month` | `0 → non-default`, `1 → default` | LightGBM | 4,000 / 1,000 |
| Bank 3 | Taiwan Credit | 23 | 80 | `default payment next month` | `0 → non-default`, `1 → default` | LightGBM | 4,000 / 1,000 |
| Bank 4 | Home Credit | 17 | 38 | `TARGET` | `0 → non-default`, `1 → default` | LightGBM | 4,000 / 1,000 |
| Bank 5 | Lending Club | 20 | 81 | `loan_status` | `Fully Paid → 0`, `Charged Off → 1` | XGBoost | 8,000 / 2,000 |

The Taiwan banks share a source dataset but intentionally have different client partitions and produce different transformed feature counts. The other banks use different source schemas.

## Feature representation findings

The active Phase 2 pipeline fits a bank-local `ColumnTransformer` on each bank's training data. Numeric columns are imputed/scaled, categorical columns are imputed/one-hot encoded, and the resulting transformed matrices are persisted as `.npz` arrays. The transformed column order is recorded per bank, not globally.

The current transformed dimensions are therefore not a shared input contract:

- Bank 1: 68 columns.
- Bank 2: 81 columns.
- Bank 3: 80 columns.
- Bank 4: 38 columns.
- Bank 5: 81 columns.

The existing models use the transformed matrices exactly as produced by their local preprocessing runs. There is no common schema digest across banks.

## Target semantic findings

The binary output shape is similar, but the target semantics are not equivalent:

- German Credit maps a historical German benchmark creditworthiness code into a default/non-default convention.
- Taiwan Credit predicts the next-month default-payment target.
- Home Credit predicts the benchmark `TARGET` event for the application record.
- Lending Club predicts resolved loan outcome labels, using fully paid versus charged off loans and excluding unresolved statuses.

These targets differ in population, product, observation window, data collection process, censoring, and label construction. A common output dimension of one does not establish that one global probability has a common business meaning.

## Model and serialization findings

Banks 1–4 use `lightgbm.LGBMClassifier` with the same current parameter family. Bank 5 uses `xgboost.XGBClassifier` with a different parameter structure. All current local artifacts are Joblib model files with JSON reports, feature-schema hashes, artifact sizes, and SHA-256 verification.

Joblib serialization is suitable for local benchmark artifacts, but it does not create a common tensor state that a server can average. Tree counts, split structures, leaf values, feature indices, and model-specific metadata are not interchangeable between LightGBM and XGBoost, and feature indices refer to different local schemas.

## Partition and isolation findings

The Phase 1 manifest records five client partitions, source-specific holdouts, zero cross-client training overlap, zero cross-client all-split overlap, and train/validation disjointness. The active preprocessing path records training-only fitting, no cross-bank fit, no holdout fit, and training-only resampling.

These controls protect the current local benchmark workflow. They do not by themselves provide secure federated update exchange or prevent a malicious client from submitting arbitrary model parameters.

## Backend access findings

The current FastAPI service exposes preprocessing and training jobs, latest reports, model registries, and artifact status. Bank scope is enforced through `X-Role` and `X-Bank-Id` headers and the server checks that a requested bank matches the supplied scope.

This is demo-level isolation, not production authentication. CORS is currently permissive, and the headers are client-supplied rather than backed by mTLS, signed tokens, or an identity provider.

## Compatibility decision

| Compatibility question | Verified answer |
|---|---|
| Can current LightGBM and XGBoost models be directly FedAvg-averaged? | No. |
| Can current transformed arrays be concatenated into one common input? | No. Their columns and semantics differ. |
| Are all binary labels scientifically equivalent? | No. The label shape is compatible; the label meaning is not yet common. |
| Can current Joblib artifacts be exchanged as a common global model? | No. They are estimator-specific local artifacts. |
| Can the existing local pipelines remain intact? | Yes. They should remain benchmark/reference pipelines. |
| Is genuine FedAvg implemented today? | No. |

## Recommended direction

Create a new federated subsystem around a prospective common underwriting data contract and a fixed neural-network parameterization. Keep the current local LightGBM/XGBoost pipelines and artifacts unchanged. Do not retrofit the existing tree models into fake updates.

The common contract and model design are described in the companion reports:

- `COMMON_FEATURE_SCHEMA.md`
- `FEDERATED_MODEL_DESIGN.md`
- `FEDERATED_SECURITY_PLAN.md`
- `FEDERATED_TEST_PLAN.md`

## Exact files proposed for a later implementation phase

No files were changed for this proposal. A later approved implementation would likely add:

- `federated/contract.py` — canonical feature contract and schema digest.
- `federated/model.py` — common model definition and architecture fingerprint.
- `federated/serialization.py` — versioned tensor/state serialization.
- `federated/rounds.py` — round state machine.
- `federated/aggregation.py` — validated FedAvg or a chosen robust aggregator.
- `federated/security.py` — authentication, signatures, replay checks, and update validation.
- `backend/service.py` — new coordinator/client endpoints, after API review.
- `src/api/federatedApi.js` and new frontend hooks/pages — only for verified round state.
- New federated tests under `tests/federated/`.

Existing `data_preparation/`, local model artifacts, local APIs, and benchmark pages should remain unchanged unless a later approved design requires a narrowly scoped adapter.

## Phase 4 conclusion

The current project is not FedAvg-compatible, and this is a real architectural limitation rather than a missing aggregation function. A common representation and target contract must be defined and validated before any model-update exchange or aggregation code is written.
