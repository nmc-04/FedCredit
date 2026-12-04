# Bank 5 Lending Club Model Evaluation

Date: 2026-12-03  
Model: XGBoost 2.1.4  
Validation threshold selection: validation set only  
Holdout threshold: reused from validation; no holdout tuning

## Comparison protocol

Two XGBoost models used the same preprocessing and the same original validation and holdout datasets:

1. Baseline: trained on the original 8,000 Bank 5 training rows.
2. SMOTE: trained on the 8,000 original rows plus 4,000 categorical-aware synthetic minority rows.

The validation threshold was selected per model by validation F1, with recall and precision used as deterministic tie-breakers. The selected threshold was then reused unchanged for the global holdout.

The persisted backend artifact is the SMOTE-trained model, as required by the Bank 5 pipeline. The validation comparison is retained so the project does not claim that SMOTE improves every metric.

## Validation results

| Metric | Baseline | SMOTE |
|---|---:|---:|
| ROC-AUC | 0.684700 | 0.686591 |
| PR-AUC | 0.434068 | 0.428692 |
| Accuracy | 0.577000 | 0.565500 |
| Precision | 0.343863 | 0.339146 |
| Recall | 0.762000 | 0.778000 |
| F1 | 0.473881 | 0.472374 |
| Balanced accuracy | 0.638667 | 0.636333 |
| Decision threshold | 0.197259 | 0.196242 |

Validation confusion matrices, in `[ [TN, FP], [FN, TP] ]` order:

- Baseline: `[[773, 727], [119, 381]]`.
- SMOTE: `[[742, 758], [111, 389]]`.

## Holdout results

The global holdout was not used for fitting, SMOTE generation, model selection, or threshold tuning.

| Metric | Baseline | SMOTE |
|---|---:|---:|
| ROC-AUC | 0.696452 | 0.699780 |
| PR-AUC | 0.350598 | 0.352211 |
| Accuracy | 0.561951 | 0.549235 |
| Precision | 0.280576 | 0.277484 |
| Recall | 0.763603 | 0.784406 |
| F1 | 0.410368 | 0.409948 |
| Balanced accuracy | 0.637629 | 0.637493 |
| Decision threshold | 0.197259 | 0.196242 |

Holdout confusion matrices, in `[ [TN, FP], [FN, TP] ]` order:

- Baseline: `[[82639, 78874], [9523, 30761]]`.
- SMOTE: `[[79235, 82278], [8685, 31599]]`.

## Interpretation

SMOTE increased minority-class recall:

- Validation: `+0.0160`.
- Holdout: `+0.0208`.

SMOTE also produced slightly more false positives, reducing precision and accuracy. On validation, the baseline had the stronger PR-AUC and slightly stronger F1, so the baseline is the validation-preferred model under the PR-AUC comparison rule. On the holdout, SMOTE had slightly higher ROC-AUC and PR-AUC, but slightly lower F1.

The correct conclusion is that SMOTE improves recall for this run but does not dominate the baseline across all metrics. These are benchmark results for the current partition and configuration, not production performance guarantees.

## Artifact

- Backend job: `a6f5082d-f5ea-471c-8e0c-514e3beb8eb3`.
- Phase 2 run: `278bd31b-7f27-467a-b6da-fc761eaf9ab2`.
- Artifact verified: `true`.
- SHA-256: `c19043b7855427b1557b9d96e4ee4da3d140d68cf7b02e0edf75d6343fd77957`.
