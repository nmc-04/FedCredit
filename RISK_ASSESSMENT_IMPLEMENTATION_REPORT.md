# Risk Assessment Implementation Report

## Implementation

Implemented a separate PDF-parameter local risk track:

- `data_preparation/pdf_parameters.py` contains the authoritative mappings, target rules, transformations, stable ordering, leakage checks, and strict common-intersection calculation.
- `data_preparation/pdf_parameter_training.py` trains isolated bank-local models from verified fields only.
- Artifacts are written under `data_preparation/models/pdf_parameter/runs/` and do not replace existing benchmark pointers.
- Thresholds are selected from validation predictions only and reused for holdout evaluation.
- Existing Bank 5 SMOTE artifacts and pipeline remain unchanged; the separate PDF track uses its original prepared training partition without resampling.

## Validation results

| Bank | ROC-AUC | PR-AUC | Precision | Recall | F1 | Accuracy | Threshold | Confusion matrix |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| Bank 1 | 0.6164 | 0.3821 | 0.4154 | 0.6429 | 0.5047 | 0.6214 | 0.3234 | `[[60, 38], [15, 27]]` |
| Bank 2 | 0.7328 | 0.3442 | 0.5645 | 0.3500 | 0.4321 | 0.9080 | 0.3467 | `[[873, 27], [65, 35]]` |
| Bank 3 | 0.6858 | 0.4981 | 0.5222 | 0.4631 | 0.4909 | 0.8050 | 0.2843 | `[[711, 86], [109, 94]]` |
| Bank 4 | 0.6921 | 0.1866 | 0.2604 | 0.3086 | 0.2825 | 0.8730 | 0.1634 | `[[848, 71], [56, 25]]` |
| Bank 5 | 0.6670 | 0.4084 | 0.3157 | 0.8140 | 0.4550 | 0.5125 | 0.1794 | `[[618, 882], [93, 407]]` |

The table reports validation results. Holdout results are persisted in each run's `report.json`; the global holdout was not used for feature fitting or threshold tuning.

## Model compatibility

| Bank | Local PDF-track model | Federated compatibility |
|---|---|---|
| Bank 1 | LightGBM classifier | Blocked: local schema and target semantics |
| Bank 2 | LightGBM classifier | Blocked: local schema and target semantics |
| Bank 3 | LightGBM classifier | Blocked: local schema and target semantics |
| Bank 4 | LightGBM classifier | Blocked: local schema and target semantics |
| Bank 5 | XGBoost classifier | Blocked: local schema, estimator family, and target semantics |

## Limitations

These models assess borrower credit-risk signals available in each dataset. They do not claim collateral valuation risk for gold or vehicle loans because those categories and collateral fields are not verified in the supplied data.

No FedAvg, encryption, differential privacy, secure aggregation, production deployment, or frontend contract was implemented in this task.
