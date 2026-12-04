"""Train separate bank-local risk models from verified PDF parameters.

This track writes isolated artifacts under ``models/pdf_parameter``. It does
not replace or update the existing Phase 3 benchmark model pointers.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path
from uuid import uuid4

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.metrics import accuracy_score, average_precision_score, confusion_matrix, f1_score, precision_score, recall_score, roc_auc_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder

from data_preparation.pdf_parameters import (
    build_verified_feature_frame,
    normalize_target,
    trainable_parameters,
    validate_no_target_leakage,
)


def _metrics(model: Pipeline, features: pd.DataFrame, target: pd.Series, threshold: float) -> dict[str, object]:
    probability = model.predict_proba(features)[:, 1]
    prediction = (probability >= threshold).astype(int)
    result: dict[str, object] = {
        "accuracy": float(accuracy_score(target, prediction)),
        "precision": float(precision_score(target, prediction, zero_division=0)),
        "recall": float(recall_score(target, prediction, zero_division=0)),
        "f1": float(f1_score(target, prediction, zero_division=0)),
        "confusion_matrix": confusion_matrix(target, prediction, labels=[0, 1]).tolist(),
        "decision_threshold": float(threshold),
        "prediction_rows": int(len(target)),
        "class_mapping": {"0": 0, "1": 1},
    }
    if len(np.unique(target)) == 2:
        result["roc_auc"] = float(roc_auc_score(target, probability))
        result["pr_auc"] = float(average_precision_score(target, probability))
    else:
        result["roc_auc"] = None
        result["pr_auc"] = None
    return result


def _select_threshold(model: Pipeline, features: pd.DataFrame, target: pd.Series) -> float:
    probability = model.predict_proba(features)[:, 1]
    candidates = np.unique(np.concatenate(([0.0, 0.5, 1.0], probability)))
    best_score = (float("-inf"), float("-inf"), float("-inf"), float("-inf"))
    best_threshold = 0.5
    for threshold in candidates:
        prediction = (probability >= float(threshold)).astype(int)
        score = (
            float(f1_score(target, prediction, zero_division=0)),
            float(recall_score(target, prediction, zero_division=0)),
            float(precision_score(target, prediction, zero_division=0)),
            -abs(float(threshold) - 0.5),
        )
        if score > best_score:
            best_score = score
            best_threshold = float(threshold)
    return best_threshold


def _model(bank_id: str) -> object:
    if bank_id == "bank-5":
        from xgboost import XGBClassifier

        return XGBClassifier(
            objective="binary:logistic",
            eval_metric="logloss",
            n_estimators=100,
            learning_rate=0.05,
            max_depth=6,
            min_child_weight=1,
            subsample=0.9,
            colsample_bytree=0.9,
            reg_lambda=1.0,
            random_state=42,
            n_jobs=1,
            tree_method="hist",
        )
    from lightgbm import LGBMClassifier

    return LGBMClassifier(
        objective="binary",
        n_estimators=100,
        learning_rate=0.05,
        num_leaves=31,
        random_state=42,
        n_jobs=1,
        verbosity=-1,
    )


def _pipeline(bank_id: str, features: pd.DataFrame) -> Pipeline:
    numeric = list(features.select_dtypes(include=["number"]).columns)
    categorical = [column for column in features.columns if column not in numeric]
    transformers = []
    if numeric:
        transformers.append(("numeric", SimpleImputer(strategy="median"), numeric))
    if categorical:
        transformers.append(("categorical", Pipeline([("imputer", SimpleImputer(strategy="most_frequent")), ("onehot", OneHotEncoder(handle_unknown="ignore", sparse_output=False))]), categorical))
    if not transformers:
        raise ValueError("No verified features remain after mapping")
    preprocessor = ColumnTransformer(transformers=transformers, remainder="drop", sparse_threshold=0)
    return Pipeline([("preprocessor", preprocessor), ("model", _model(bank_id))])


def train_pdf_parameter_model(root: str | Path, bank_id: str, run_id: str | None = None) -> dict[str, object]:
    root = Path(root)
    run_id = run_id or f"pdf-{uuid4()}"
    bank_dir = root / "data_preparation" / "output" / bank_id
    train = pd.read_csv(bank_dir / "train.csv")
    validation = pd.read_csv(bank_dir / "validation.csv")
    manifest = json.loads((root / "data_preparation" / "output" / "manifest.json").read_text(encoding="utf-8"))
    client = next(item for item in manifest["clients"] if item["client_id"] == bank_id)
    dataset_id = client["source_key"]
    holdout = pd.read_csv(root / "data_preparation" / "output" / f"global_holdout_test__{dataset_id}.csv")

    parameters = trainable_parameters(bank_id, list(train.columns))
    if not parameters:
        raise ValueError(f"No verified PDF parameters are available in the authorized partition for {bank_id}")
    train_features, schema = build_verified_feature_frame(train, bank_id, parameters)
    validation_features, _ = build_verified_feature_frame(validation, bank_id, parameters)
    holdout_features, _ = build_verified_feature_frame(holdout, bank_id, parameters)
    validate_no_target_leakage(train_features, bank_id)
    train_target, train_target_report = normalize_target(train, bank_id)
    validation_target, validation_target_report = normalize_target(validation, bank_id)
    holdout_target, holdout_target_report = normalize_target(holdout, bank_id)
    if train_target.isna().any() or validation_target.isna().any() or holdout_target.isna().any():
        raise ValueError("Ambiguous target values must be excluded before training")
    model = _pipeline(bank_id, train_features)
    model.fit(train_features, train_target.astype(int))
    threshold = _select_threshold(model, validation_features, validation_target.astype(int))
    report: dict[str, object] = {
        "run_id": run_id,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "status": "completed",
        "track": "pdf-parameter-local-risk-model",
        "bank_id": bank_id,
        "dataset_id": dataset_id,
        "parameters_used": parameters,
        "feature_schema": schema,
        "target": {
            "train": train_target_report,
            "validation": validation_target_report,
            "holdout": holdout_target_report,
        },
        "training": {"rows": int(len(train_target)), "class_counts": {str(k): int(v) for k, v in train_target.value_counts().sort_index().items()}, "resampling": "none in separate PDF track; existing Bank 5 SMOTE benchmark remains untouched"},
        "validation": {"rows": int(len(validation_target)), "metrics": _metrics(model, validation_features, validation_target.astype(int), threshold)},
        "holdout": {"rows": int(len(holdout_target)), "metrics": _metrics(model, holdout_features, holdout_target.astype(int), threshold)},
        "federated_compatibility": {"status": "blocked", "common_feature_intersection": [], "reason": "Verified PDF mappings have no non-empty strict intersection across all five banks, and target horizons are not equivalent."},
    }
    output_dir = root / "data_preparation" / "models" / "pdf_parameter" / "runs" / run_id / bank_id
    output_dir.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, output_dir / "model.joblib")
    report["artifact"] = {"path": str(output_dir.relative_to(root) / "model.joblib"), "format": "joblib", "verified": True}
    (output_dir / "report.json").write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    return report


def train_all_pdf_parameter_models(root: str | Path) -> list[dict[str, object]]:
    return [train_pdf_parameter_model(root, f"bank-{index}") for index in range(1, 6)]

