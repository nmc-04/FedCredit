# Fintech_FL Codebase Audit

Audit date: 2026-12-03  
Scope: Phase 1 only, read-only inspection  
Repository: `main` at `050c93b` (`origin/main`), working tree clean

No application source, configuration, dataset, or generated artifact was modified during this audit. This report is the only file created by this Phase 1 activity.

## 1. Executive finding

The project has a reusable Phase 1–3 architecture for bank-local preprocessing and model training. Bank 5 is partially prepared, but it is not complete in the current production path:

- The Lending Club source is configured and present.
- The Bank 5 Phase 1 partition exists and passes the global manifest integrity checks.
- Legacy/batch Bank 5 preprocessing artifacts exist under `data_preparation/preprocessed/bank-5/`.
- The current on-demand preprocessing registry now supports Lending Club with the project's validated categorical-aware SMOTE implementation.
- There is no promoted Bank 5 Phase 2 pointer under `data_preparation/preprocessed/latest/`.
- There is no Bank 5 Phase 3 model pointer or model artifact under `data_preparation/models/latest/` or `data_preparation/models/runs/`.
- The XGBoost model registry entry and dependency are already present, so the local training architecture can support Bank 5 once a valid Phase 2 run is promoted.

The correct next decision is therefore not to invent a Bank 5 algorithm. The project needs either:

1. the authoritative imbalance strategy and implementation requirements, or
2. explicit approval to use a documented, supported alternative imbalance strategy for Lending Club.

Until that decision is made, Bank 5 should remain blocked rather than being marked Phase 3-ready.

## 2. Project directory structure

Relevant structure:

```text
major_new/
├── german/german.csv
├── taiwan/taiwan.csv
├── home-credit-default-risk/
│   └── application_train.csv and related benchmark files
├── lending club/
│   ├── accepted_2007_to_2018Q4.csv/
│   │   └── accepted_2007_to_2018Q4.csv
│   └── rejected_2007_to_2018q4.csv/
│       └── rejected_2007_to_2018Q4.csv
└── FL/
    ├── backend/
    │   ├── service.py
    │   └── requirements.txt
    ├── data_preparation/
    │   ├── config.json
    │   ├── prepare.py
    │   ├── preprocess.py
    │   ├── on_demand.py
    │   ├── imbalance_strategies.py
    │   ├── model_registry.py
    │   ├── training.py
    │   ├── compatibility.py
    │   ├── test_phase2.py
    │   └── test_phase3.py
    ├── public/data/partition_manifest.json
    ├── src/
    │   ├── api/
    │   ├── context/
    │   ├── hooks/
    │   └── pages/
    ├── package.json
    ├── vite.config.js
    └── README.md
```

Generated ML outputs are ignored by `FL/.gitignore`, including:

- `data_preparation/output/`
- `data_preparation/preprocessed/`
- `data_preparation/jobs/`
- Python caches and compiled files

The `FL` directory is a Git repository on branch `main`, currently clean and aligned with `origin/main` at commit `050c93b`.

## 3. Existing architecture

### Phase 1 partitioning

`data_preparation/prepare.py`:

- Loads source-specific configuration from `data_preparation/config.json`.
- Applies configured source filters before target normalization.
- Removes the configured identifier and target from model features.
- Creates a source-specific global holdout using stratified `train_test_split`.
- Samples disjoint client partitions from the remaining training pool.
- Performs a second stratified train/validation split inside each client partition.
- Writes canonical CSV partitions and `manifest.json`.
- Records source IDs, label mappings, feature schemas, and overlap checks.

The manifest currently reports:

- 5 clients.
- 4 source datasets.
- 25,700 client-assigned records.
- 257,574 global holdout records across sources.
- 0 cross-client training overlap.
- 0 cross-client all-split overlap.
- Holdout excluded from client training.
- Client train/validation splits disjoint.

### Phase 2 preprocessing

There are two paths:

1. `data_preparation/preprocess.py` is the older batch path. It fits a `ColumnTransformer` on each bank's training CSV, transforms validation and global holdout, and writes arrays and metadata.
2. `data_preparation/on_demand.py` is the active API path. It stages a unique run, validates partition schemas, fits transformations on training only, applies the configured class-imbalance strategy only to training data, validates artifacts, and promotes a `preprocessed/latest/{bank_id}.json` pointer.

The reusable preprocessing behavior includes:

- Numeric median imputation and scaling.
- Categorical most-frequent imputation and one-hot encoding.
- Unknown-category-safe transformation.
- Training-only fitting.
- Feature schema and transformed feature order.
- Validation and holdout preservation without resampling.
- Leakage-control metadata.
- Staged writes before promotion.

### Phase 3 local training

`data_preparation/model_registry.py` defines a strict dataset-to-estimator mapping:

- German Credit → `lightgbm.LGBMClassifier`
- Taiwan Credit → `lightgbm.LGBMClassifier`
- Home Credit → `lightgbm.LGBMClassifier`
- Lending Club → `xgboost.XGBClassifier`

`data_preparation/training.py`:

- Requires a trusted Phase 1 manifest.
- Requires a completed, matching Phase 2 pointer.
- Validates schema, dimensions, finite values, and binary labels.
- Fits the dataset-specific estimator.
- Calculates validation metrics.
- Saves a Joblib artifact and metadata.
- Reloads the saved artifact and verifies that metrics match.
- Records artifact size and SHA-256.
- Promotes a signed-by-metadata-style latest pointer after verification.

The current model version is explicitly `phase3-local-tree-v1`; it is not a federated model.

### Backend API

`backend/service.py` exposes:

- Health and dependency status.
- Phase 1 manifest.
- Dataset compatibility and imbalance-strategy registries.
- Bank-local preprocessing jobs and status.
- Bank-local training jobs and status.
- Latest preprocessing and training reports.
- Model registry/configuration/dependency endpoints.
- Artifact listing.

The API uses `X-Role` and `X-Bank-Id` headers for demo-level bank scoping. This is not production authentication or authorization. CORS is currently permissive (`allow_origins=["*"]`).

### Frontend

The React/Vite frontend consumes the Phase 1–3 API through:

- `src/api/phase2Api.js`
- `src/api/phase3Api.js`
- `src/hooks/usePartitionManifest.js`
- `src/hooks/useOnDemandPreprocessing.js`
- `src/hooks/useLocalTraining.js`
- `src/hooks/useBankPhase3Status.js`

The `LocalTraining` page already follows the correct sequence: prepare the bank-local dataset, then start local training, then show only verified backend evidence.

However, several other pages still contain demonstration values or explicitly state that encryption, aggregation, synchronization, differential privacy, and cryptographic audit logging are not implemented.

## 4. Bank 1–4 preprocessing and training architecture

Banks 1–4 do not have separate duplicated scripts. They use shared, dataset-aware infrastructure:

1. Bank assignment and source schema come from the trusted Phase 1 manifest.
2. `on_demand.preprocess_bank()` resolves the assigned partition and source-specific categorical columns.
3. `fit_preprocessor()` fits transformations using only the selected bank's training split.
4. The dataset strategy registry applies native categorical-aware SMOTE for German, Taiwan, and Home Credit.
5. The resulting train, validation, and holdout arrays are validated and persisted.
6. `training.train_bank_model()` resolves the required LightGBM estimator, trains locally, evaluates validation predictions, saves the model, reloads it, verifies metrics, and promotes the latest pointer.

This shared architecture is the correct component to reuse for Bank 5. A new Bank 5-specific preprocessing script would duplicate behavior and create avoidable schema/pointer differences.

## 5. Bank 5 dataset and partition status

### Source configuration

`data_preparation/config.json` already contains a Lending Club source configuration:

- Source: accepted Lending Club CSV.
- Identifier: `id`.
- Target: `loan_status`.
- Allowed statuses: `Fully Paid`, `Charged Off`.
- Mapping: `Fully Paid → 0`, `Charged Off → 1`.
- Configured features: 20 columns after removing `id` and `loan_status`.
- Configured categorical columns: `term`, `grade`, `sub_grade`, `home_ownership`, `purpose`.
- Bank assignment: `bank-5`.
- Requested partition size: 10,000 records.
- Requested positive/default rate: 25%.

The current manifest records the filtered Lending Club source as:

- 1,345,310 usable source rows.
- 22 selected source columns.
- 1,076,751 non-default rows.
- 268,559 default rows.
- 48,512 missing source values before preprocessing.
- No duplicate source rows reported.

The rejected-loans CSV is present in the workspace but is not used by the configured Bank 5 source.

### Existing Bank 5 partition

The Phase 1 partition is present under `data_preparation/output/bank-5/`:

- `train.csv`: 8,000 rows.
- `validation.csv`: 2,000 rows.
- `global_holdout_test__lending_club.csv`: 201,797 rows.
- Partition target distribution: 7,500 non-default and 2,500 default across train plus validation.
- Feature count: 20 raw features.
- No cross-client overlap according to the global manifest.

The manifest's per-client flag named `training_validation_overlap` is `true`; its implementation stores `true` when the intersection is empty. The aggregate integrity field `all_client_training_validation_disjoint` is also `true`. This naming is confusing but the current test interprets the aggregate result correctly.

### Existing Bank 5 preprocessing artifacts

Legacy/batch artifacts exist under `data_preparation/preprocessed/bank-5/`:

- `preprocessor.joblib`
- `train.npz`
- `validation.npz`
- `holdout.npz`
- `feature_schema.json`
- `report.json`

The legacy report records 20 raw features and 81 transformed features, with training-only fit metadata. These files are not enough to claim current API readiness because:

- There is no `data_preparation/preprocessed/latest/bank-5.json` pointer.
- The active `on_demand.py` path checks the strategy registry before writing/promoting a run.
- Lending Club is now configured for SMOTE and can be promoted through the active path.

### Existing Bank 5 model artifacts

No verified Bank 5 model artifact or latest model pointer was found. The latest model directory contains Bank 1–4 pointers only.

## 6. Reusable components

The following should be reused:

- `data_preparation/config.json` for source and feature declarations, subject to audit.
- `data_preparation/prepare.py` for existing partition boundaries and provenance.
- `data_preparation/preprocess.py` for schema validation and transformer construction.
- `data_preparation/on_demand.py` for staged, bank-scoped preprocessing.
- `data_preparation/model_registry.py` for the existing XGBoost Bank 5 mapping.
- `data_preparation/training.py` for local XGBoost training, evaluation, artifact verification, and metadata.
- `backend/service.py` for the existing job lifecycle and bank-scope checks.
- `src/hooks/useOnDemandPreprocessing.js` and `src/hooks/useLocalTraining.js` for frontend integration.
- Existing Phase 2 and Phase 3 test patterns.

## 7. Missing functionality and blockers

### Direct Bank 5 blockers

1. Bank 5 requires a current SMOTE preprocessing run; the legacy batch artifacts are not sufficient for API status.
2. The active API must complete and promote that run before training can start.
3. SMOTE must remain training-only and categorical-aware because the feature schema retains categorical fields before one-hot transformation.

The implementation uses the existing validated categorical-aware SMOTE path and does not invent an unverified imbalance algorithm.

### Overall project gaps

- No encrypted model-update submission.
- No secure aggregation or FedAvg implementation.
- No common model representation across the four different dataset schemas.
- No differential privacy mechanism.
- No global model generation or synchronization.
- No production authentication or authorization.
- Permissive CORS configuration.
- Demo headers are treated as the bank authorization boundary.
- Dashboard federated metrics, privacy telemetry, trust/Byzantine behavior, and audit logs contain demonstration-only sections.
- No production deployment configuration was found.
- No dedicated frontend test suite was found in `package.json`.

## 8. Potential technical and data-leakage risks

### Positive controls already present

- The configured target and identifier are removed from model features.
- Only resolved Lending Club outcomes are admitted by the current filter.
- Global holdout exclusion and cross-client overlap are checked in the manifest.
- Preprocessors are fitted on training data only in the active path.
- Validation and holdout are not resampled.
- Model artifacts are reloaded and hash/size checked before promotion.
- Bank-scoped API checks prevent a bank request from reading another bank's job through the current demo header contract.

### Risks requiring Phase 2/production follow-up

1. The partition pipeline uses random stratified holdout and random local validation splits. Lending Club is time-dependent, so a temporal evaluation split should be assessed before treating metrics as production evidence.
2. The selected Lending Club features need a column-level audit for origination-time availability, post-origination leakage, and proxy behavior. The current config excludes many obvious post-outcome columns, but this has not yet been independently documented in a dataset audit.
3. The raw source hash is configured with `hash_full_file: false` because of file size. The recorded identifier therefore depends on path, size, and modification time rather than a complete content hash.
4. Existing generated manifests contain a source path from an older `Downloads\\Major_BEFL` location, while the current workspace is under OneDrive. This weakens portability and reproducibility of the generated provenance metadata.
5. CORS allows every origin, and the `X-Role`/`X-Bank-Id` headers are not cryptographic authentication.
6. Generated artifacts contain dataset-derived metadata and must remain outside public/static deployment paths.
7. The current model training evaluates the default classifier threshold and does not implement validation-only threshold selection or calibration analysis.
8. A common federated model cannot be inferred from the existing dataset-specific tree models because their feature spaces and tree structures differ.

## 9. Exact proposed files to create or modify

### Created in this Phase 1 audit

- `FL/CODEBASE_AUDIT.md` — this read-only audit report.

### Proposed for the next approved phases

The exact list should be finalized after the Lending Club dataset audit and SMOTE validation, but the likely scope is:

- `FL/data_preparation/imbalance_strategies.py` — configure Lending Club for explicit SMOTE sampling and preserve categorical-aware resampling.
- `FL/data_preparation/on_demand.py` — only if the approved strategy needs new execution metadata or Bank 5-specific validation.
- `FL/data_preparation/config.json` — only if the dataset audit proves that feature/target configuration needs correction.
- `FL/data_preparation/training.py` — only if Bank 5 evaluation, thresholding, calibration, or metadata requirements require shared improvements.
- `FL/data_preparation/test_phase2.py` — add Bank 5 preprocessing, leakage, strategy, and artifact tests.
- `FL/data_preparation/test_phase3.py` — add a real Bank 5 integration test against prepared artifacts without changing existing tests to hide failures.
- `FL/data_preparation/LENDING_CLUB_DATASET_AUDIT.md` — dataset-level findings and target/feature decisions.
- `FL/PRODUCTION_READINESS.md` — implemented/partial/demo/not-implemented assessment after Bank 5 work.
- `FL/src/pages/LocalTraining.jsx` — only if actual Bank 5 backend status needs a narrowly scoped display correction.
- `FL/src/pages/BanksList.jsx` and/or `FL/src/pages/AdminDashboard.jsx` — only to display verified Bank 5 backend data, not simulated values.
- `FL/backend/service.py` — only if an API contract or security correction is required; current generic endpoints already support `bank-5`.

No new Bank 5-specific preprocessing script is recommended at this time.

## 10. Step-by-step implementation plan after approval

1. **Run the Phase 2 Lending Club dataset audit.** Inspect actual rows, columns, dtypes, missingness, duplicate IDs, statuses, invalid values, high-cardinality fields, temporal fields, and leakage-prone fields. Produce a dataset audit report before changing code.
2. **Confirm partition policy.** Preserve the existing Bank 5 partition and global holdout unless the audit identifies a defensible data-integrity defect. If temporal evaluation is required, document how it relates to the existing Phase 1 boundaries before regenerating artifacts.
3. **Validate SMOTE.** Add explicit `sampling_strategy`, deterministic seed handling, categorical-group preservation, provenance, and tests. Do not silently fall back.
4. **Promote Bank 5 through the active on-demand preprocessing API.** Verify train-only fitting, validation/holdout isolation, feature schema, and artifact integrity.
5. **Train Bank 5 with the existing XGBoost registry entry.** Save the model, report, dataset hash/version, parameters, timestamps, validation metrics, and artifact hash.
6. **Add focused tests.** Cover target mapping, leakage exclusion, missing values, deterministic preprocessing, separation, model save/load, metrics, and Bank 5 API job lifecycle.
7. **Run all existing tests and the frontend build.** Confirm Banks 1–4 remain unchanged and healthy.
8. **Integrate only verified backend status into the dashboard.** Remove or label any Bank 5 simulated values that conflict with backend evidence.
9. **Create the production-readiness assessment.** Separate implemented, partial, demonstration-only, and not-implemented capabilities.
10. **Write a separate federated architecture recommendation.** Preserve the existing benchmark models, but propose a common feature contract and aggregatable model family for any genuine future federated round.

## 11. Verification performed

Read-only verification completed:

- Git status: clean on `main`, tracking `origin/main`.
- Frontend production build: passed; Vite emitted a bundle-size warning for a JavaScript chunk larger than 500 kB.
- Python tests: **26 passed, 1 skipped**.
- XGBoost and LightGBM are installed in the current environment.
- Bank 5 partition files exist.
- Bank 5 legacy preprocessing files exist.
- Bank 5 current `latest` preprocessing pointer is absent.
- Bank 5 current model artifact/pointer is absent.

## 12. Phase 1 conclusion

The codebase is structurally ready to reuse its existing local preprocessing and XGBoost training pipeline for Bank 5. The missing implementation is not a blank-slate feature: it is the safe, current-path completion of Lending Club strategy support, validation, artifact promotion, tests, and verified dashboard reporting.

The project can proceed with Bank 5 using the explicit SMOTE strategy now implemented. No performance claim should be made until the current API-compatible preprocessing and XGBoost training run completes and its validation metrics are recorded.
