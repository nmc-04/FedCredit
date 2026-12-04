# Bank 5 Lending Club Implementation Report

Date: 2026-12-03  
Status: Completed for the current local-training scope

## Summary

Bank 5 now uses the active Phase 2 on-demand preprocessing path and the existing Phase 3 XGBoost training architecture.

- Lending Club imbalance handling is explicit categorical-aware SMOTE.
- `sampling_strategy` is explicitly configured as `"auto"`.
- SMOTE is applied only to the Bank 5 training partition.
- Validation and global holdout data remain unresampled.
- Preprocessing transformations are fitted on Bank 5 training data only.
- Bank 5 local training uses `xgboost.XGBClassifier`.
- Validation thresholds are selected from validation predictions only.
- The selected threshold is reused unchanged for holdout evaluation.
- Baseline-vs-SMOTE comparison is saved in the training report.
- The trained SMOTE model is saved, reloaded, hash-verified, and exposed through the backend.

## Dataset and partition

The existing Phase 1 boundaries were preserved:

- Training partition: 8,000 rows.
- Validation partition: 2,000 rows.
- Global Lending Club holdout: 201,797 rows.
- Training labels before SMOTE: 6,000 non-default / 2,000 default.
- Validation labels: 1,500 non-default / 500 default.
- Holdout labels: 161,513 non-default / 40,284 default.

The configured target mapping is:

- `Fully Paid` → `0` (non-default).
- `Charged Off` → `1` (default).

Other Lending Club statuses, including `Current`, late statuses, unresolved labels, and missing statuses, are excluded by the existing Phase 1 source filter. The identifier column `id` is removed from model features.

The selected Bank 5 schema contains 20 raw features:

- 15 numeric features.
- 5 categorical features: `term`, `grade`, `sub_grade`, `home_ownership`, and `purpose`.
- 81 transformed features after imputation, scaling, missing indicators, and one-hot encoding.

## SMOTE implementation

The existing native SMOTE implementation was reused and extended rather than replaced with an unrelated sampler.

- `sampling_strategy="auto"` balances the minority class to the majority class.
- Random seed: `42`.
- Effective `k_neighbors`: `5`.
- One-hot categorical groups are sampled from a parent record rather than interpolated.
- Missing-indicator fields are treated as discrete singleton groups.
- Numeric features are interpolated between minority neighbors.
- Synthetic provenance is persisted.

Observed training distributions:

| Stage | Non-default | Default | Rows |
|---|---:|---:|---:|
| Before SMOTE | 6,000 | 2,000 | 8,000 |
| After SMOTE | 6,000 | 6,000 | 12,000 |
| Validation | 1,500 | 500 | 2,000 |
| Holdout | 161,513 | 40,284 | 201,797 |

## Preprocessing run

- Phase 2 run ID: `278bd31b-7f27-467a-b6da-fc761eaf9ab2`.
- Status: `completed`.
- Phase 3 ready: `true`.
- Training synthetic rows: `4,000`.
- Validation resampled: `false`.
- Holdout resampled: `false`.
- Holdout used for fitting: `false`.

## Training run

- Backend job ID: `a6f5082d-f5ea-471c-8e0c-514e3beb8eb3`.
- Model: `xgboost.XGBClassifier`.
- XGBoost version: `2.1.4`.
- Model artifact: `data_preparation/models/runs/a6f5082d-f5ea-471c-8e0c-514e3beb8eb3/bank-5/model.joblib`.
- Artifact verified: `true`.
- Artifact SHA-256: `c19043b7855427b1557b9d96e4ee4da3d140d68cf7b02e0edf75d6343fd77957`.
- Transformed feature schema count: `81`.
- Validation-selected SMOTE threshold: `0.1962415724992752`.

The backend latest-training endpoint now returns Bank 5 as `completed` with `report_available=true` and `artifact_verified=true`.

## Files changed

- `data_preparation/imbalance_strategies.py`
  - Configured Lending Club for validated categorical-aware SMOTE.
  - Added explicit `sampling_strategy` metadata.
- `data_preparation/on_demand.py`
  - Preserved one-hot categorical groups and missing indicators during synthetic generation.
- `data_preparation/training.py`
  - Added validation-only threshold tuning.
  - Added baseline-vs-SMOTE comparison.
  - Added holdout evaluation using thresholds selected on validation only.
  - Made reload verification tolerant to harmless floating-point differences while retaining structural checks.
- `data_preparation/test_phase2.py`
  - Added SMOTE availability, configuration, and categorical-preservation coverage.
- `src/pages/LocalTraining.jsx`
  - Removed the unavailable-strategy label and shows SMOTE for Bank 5.
- `data_preparation/README.md` and `backend/README.md`
  - Documented active SMOTE behavior and the distinction from the legacy batch path.
- `BANK5_MODEL_EVALUATION.md`
- `PRODUCTION_READINESS.md`

No dataset partition was regenerated, and no Bank 1–4 model artifact was replaced.

## Verification

- Python tests: `27 passed, 1 skipped`.
- Frontend production build: passed.
- Bank 5 preprocessing: completed and promoted.
- Bank 5 backend training job: completed.
- Bank 5 model artifact reload and hash verification: passed.
- Backend latest-training status: completed and verified.

## Remaining limitations

This completes Bank 5 local preprocessing and local model training only. It does not implement encrypted updates, differential privacy, secure aggregation, a global model, model synchronization, production authentication, or production deployment hardening.
