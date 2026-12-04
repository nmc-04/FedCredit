# Common Model Training Report

## Training status

**No common federated model was trained.**

Training was intentionally stopped after the audit failed. No FedAvg, model-update exchange, global model generation, or common neural-network change was performed.

## Existing local training evidence

The current project contains completed local benchmark artifacts:

| Bank | Model | Transformed feature count | Artifact status |
|---|---|---:|---|
| Bank 1 | `lightgbm.LGBMClassifier` | 68 | Verified local Joblib artifact |
| Bank 2 | `lightgbm.LGBMClassifier` | 81 | Verified local Joblib artifact |
| Bank 3 | `lightgbm.LGBMClassifier` | 80 | Verified local Joblib artifact |
| Bank 4 | `lightgbm.LGBMClassifier` | 38 | Verified local Joblib artifact |
| Bank 5 | `xgboost.XGBClassifier` with categorical-aware SMOTE pipeline | 81 | Verified local Joblib artifact |

These artifacts use bank-specific preprocessing and model structures. They are benchmark outputs only and are not federated model updates.

## Training gates not passed

- A non-empty common feature schema was not established.
- A common feature order and input dimension could not be defined.
- Target outcome semantics and prediction horizons were not shown to be comparable.
- A common tensor model architecture has not been connected to local data adapters.
- No compatible update serialization or aggregation protocol exists.

## What remains unchanged

- Original datasets.
- Existing Bank 1-4 LightGBM pipelines.
- Existing Bank 5 XGBoost and SMOTE pipeline.
- Existing preprocessing and model artifacts.
- Existing validation and holdout separation.
- Existing bank-scoped access controls and API contracts.

## Conditions for a future training attempt

Training may be reconsidered only after a reviewed common contract provides:

1. at least one genuinely observed, semantically equivalent feature in every bank;
2. a shared target event and prediction horizon;
3. a fixed model input order and dimension;
4. training-only local preprocessing artifacts;
5. architecture and serialization compatibility tests; and
6. explicit approval to implement the separate federated pipeline.

Until then, the correct project status is **audit complete, common model not trained, implementation blocked pending data-contract clarification and approval**.
