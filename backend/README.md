# Phase 2 preprocessing and Phase 3 local-training API

From the `FL` directory, generate or refresh the Phase 1 manifest first if needed:

```powershell
python -m data_preparation.prepare
```

Then start the API:

```powershell
uvicorn backend.service:app --reload --port 8001
```

The service exposes Phase 1 metadata, the unresolved loan-profile compatibility matrix, the central imbalance-strategy registry, bank-local preprocessing jobs, and Phase 3 dataset-specific local-training jobs. Preprocessing is on-demand: a bank client starts a job with `POST /api/v1/preprocessing/jobs`, polls `GET /api/v1/preprocessing/jobs/{job_id}`, and reads its promoted result from `GET /api/v1/preprocessing/latest/{bank_id}`. Local training is started with `POST /api/v1/training/jobs`, polled with `GET /api/v1/training/jobs/{job_id}`, and reported through `GET /api/v1/training/reports/{job_id}`.

Phase 3 requires LightGBM for German, Taiwan, and Home Credit, and XGBoost for LendingClub. Bank 5 uses the active categorical-aware SMOTE strategy with `sampling_strategy="auto"`, applied only to its training partition. The backend records a same-validation-set baseline comparison and tunes the decision threshold from validation predictions only. The backend remains startable when these packages are absent, but training requests fail clearly and no estimator is substituted. Install the pinned ranges from `backend/requirements.txt` before running a genuine benchmark training job. Privacy, encryption, update submission, and aggregation are not implemented in this phase.

`X-Role: bank` with `X-Bank-Id: bank-N` limits bank responses to that bank. This header boundary is for the demo UI; production authentication and authorization are not part of Phase 2. The legacy `python -m data_preparation.preprocess` command is not used by the on-demand API and its old root artifacts are ignored as new runs.
