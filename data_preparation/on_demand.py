"""One-bank, on-demand Phase 2 preprocessing execution.

This module stages a complete run under a unique run id and promotes it only
after all arrays, schemas, and metadata pass validation. It intentionally does
not train a predictive model.
"""

from __future__ import annotations

import json
import os
import shutil
import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

import joblib
import numpy as np
import pandas as pd

from data_preparation.imbalance_strategies import StrategyError, apply_strategy, get_strategy
from data_preparation.preprocess import (
    PreparationError,
    _json_dump,
    _missing_summary,
    _transform,
    fit_preprocessor,
    validate_partition_schema,
)


PREPROCESSING_VERSION = "phase2-on-demand-v1"


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _safe_source_config(root: Path) -> dict[str, dict[str, Any]]:
    config = json.loads((root / "data_preparation" / "config.json").read_text(encoding="utf-8"))
    return config.get("sources", {})


def _feature_groups(preprocessor: Any, transformed_names: list[str], categorical: list[str]) -> list[list[int]]:
    if not categorical or "categorical" not in preprocessor.named_transformers_:
        return []
    encoder = preprocessor.named_transformers_["categorical"].named_steps["encoder"]
    groups = []
    position = {name: index for index, name in enumerate(transformed_names)}
    for column, categories in zip(categorical, encoder.categories_):
        names = [f"{column}_{category}" for category in categories]
        indices = [position[name] for name in names if name in position]
        if indices:
            groups.append(indices)
    for name, index in position.items():
        if name.startswith("missingindicator_"):
            groups.append([index])
    return groups


def _counts(y: np.ndarray) -> dict[str, int]:
    values, counts = np.unique(y.astype(int), return_counts=True)
    return {str(int(value)): int(count) for value, count in zip(values, counts)}


def _validate_output(X: np.ndarray, y: np.ndarray, feature_names: list[str], expected_rows: int | None = None) -> None:
    if X.ndim != 2 or y.ndim != 1 or X.shape[0] != len(y) or X.shape[1] != len(feature_names):
        raise PreparationError("Output artifact dimensions do not match the recorded feature schema.")
    if expected_rows is not None and len(y) != expected_rows:
        raise PreparationError("Validation or holdout row count changed unexpectedly.")
    if not np.issubdtype(X.dtype, np.floating) or not np.isfinite(X).all():
        raise PreparationError("Output feature matrix is not finite floating-point data.")
    if not set(np.unique(y).tolist()).issubset({0, 1}):
        raise PreparationError("Output labels are not binary 0/1.")


def preprocess_bank(
    root: str | Path,
    bank_id: str,
    dataset_id: str,
    requested_profile: str | None,
    run_id: str,
    update: Callable[[str, str | None], None] | None = None,
) -> dict[str, Any]:
    root = Path(root)
    manifest_path = root / "data_preparation" / "output" / "manifest.json"
    if not manifest_path.exists():
        raise PreparationError("Phase 1 manifest is missing. Run Phase 1 before requesting preprocessing.")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    client = next((item for item in manifest.get("clients", []) if item.get("client_id") == bank_id), None)
    if client is None:
        raise PreparationError("Bank is not present in the trusted Phase 1 manifest.")
    if client.get("source_key") != dataset_id:
        raise PreparationError("Requested dataset is not assigned to this bank.")
    if requested_profile and requested_profile != client.get("profile"):
        raise PreparationError("Requested profile is not assigned to this bank.")
    strategy = get_strategy(dataset_id)
    if not strategy.available or not strategy.validated:
        raise StrategyError(strategy.limitation or f"Strategy {strategy.strategy_name} is unavailable.")

    source_config = _safe_source_config(root).get(dataset_id, {})
    feature_columns = list(client.get("feature_columns") or manifest["feature_schema"]["per_source"][dataset_id]["feature_columns"])
    target_column = str(client.get("target_column", "target"))
    input_dir = root / "data_preparation" / "output" / bank_id
    holdout_path = root / "data_preparation" / "output" / client["global_holdout_file"]
    train = pd.read_csv(input_dir / "train.csv")
    validation = pd.read_csv(input_dir / "validation.csv")
    holdout = pd.read_csv(holdout_path)
    if update:
        update("validating_partitions", None)
    validate_partition_schema(train, feature_columns, target_column, f"{bank_id}/train")
    validate_partition_schema(validation, feature_columns, target_column, f"{bank_id}/validation")
    validate_partition_schema(holdout, feature_columns, target_column, f"{bank_id}/holdout")
    categorical_config = source_config.get("categorical_columns")
    if update:
        update("fitting_training_preprocessor", None)
    preprocessor, transformed_names, numeric, categorical = fit_preprocessor(train, feature_columns, categorical_config)
    train_matrix, train_target = _transform(preprocessor, train, feature_columns, target_column)
    validation_matrix, validation_target = _transform(preprocessor, validation, feature_columns, target_column)
    holdout_matrix, holdout_target = _transform(preprocessor, holdout, feature_columns, target_column)
    groups = _feature_groups(preprocessor, transformed_names, categorical)
    if update:
        update("resampling_training_only", None)
    resampled_X, resampled_y, synthetic, strategy_result = apply_strategy(dataset_id, train_matrix, train_target, groups, strategy.random_seed)
    _validate_output(resampled_X, resampled_y, transformed_names)
    _validate_output(validation_matrix, validation_target, transformed_names, len(validation))
    _validate_output(holdout_matrix, holdout_target, transformed_names, len(holdout))

    run_dir = root / "data_preparation" / "preprocessed" / "runs" / run_id / bank_id
    run_dir.parent.mkdir(parents=True, exist_ok=True)
    staging_dir = run_dir.parent / f".staging-{bank_id}"
    if staging_dir.exists():
        shutil.rmtree(staging_dir)
    staging_dir.mkdir(parents=True, exist_ok=True)
    if update:
        update("writing_validated_artifacts", None)
    joblib.dump(preprocessor, staging_dir / "preprocessor.joblib")
    np.savez_compressed(staging_dir / "train.npz", X=resampled_X, y=resampled_y, is_synthetic=synthetic)
    np.savez_compressed(staging_dir / "validation.npz", X=validation_matrix, y=validation_target, is_synthetic=np.zeros(len(validation), dtype=bool))
    np.savez_compressed(staging_dir / "holdout.npz", X=holdout_matrix, y=holdout_target, is_synthetic=np.zeros(len(holdout), dtype=bool))
    np.save(staging_dir / "train_provenance.npy", np.where(synthetic, "synthetic", "original"))
    _json_dump(staging_dir / "feature_schema.json", {
        "preprocessing_version": PREPROCESSING_VERSION,
        "dataset_id": dataset_id,
        "bank_id": bank_id,
        "feature_order": feature_columns,
        "transformed_feature_order": transformed_names,
        "numeric_features": numeric,
        "categorical_features": categorical,
        "target": target_column,
    })
    report = {
        "run_id": run_id,
        "preprocessing_version": PREPROCESSING_VERSION,
        "bank_id": bank_id,
        "dataset_id": dataset_id,
        "profile": client.get("profile"),
        "status": "completed",
        "phase3_ready": True,
        "model_training_performed": False,
        "feature_counts": {"raw": len(feature_columns), "transformed": len(transformed_names)},
        "missing_values_before_imputation": {"train": _missing_summary(train, feature_columns), "validation": _missing_summary(validation, feature_columns), "holdout": _missing_summary(holdout, feature_columns)},
        "class_distributions": {
            "training_before": _counts(train_target),
            "training_after": _counts(resampled_y),
            "validation_before": _counts(validation_target),
            "validation_after": _counts(validation_target),
            "holdout_before": _counts(holdout_target),
            "holdout_after": _counts(holdout_target),
        },
        "imbalance_strategy": {"configured": strategy.as_dict(), "execution": strategy_result, "synthetic_samples": int(synthetic.sum()), "validation_resampled": False, "holdout_resampled": False},
        "provenance": {"training_original_samples": int((~synthetic).sum()), "training_synthetic_samples": int(synthetic.sum()), "synthetic_not_applicant_records": True},
        "leakage_controls": {"fit_on": "authorized_bank_training_only", "validation_refit": False, "holdout_used_for_fit": False, "cross_bank_fit": False, "resampling_applied_to": "training_only"},
        "warnings": ["Phase 3 model training has not been performed."] + ([strategy.limitation] if strategy.limitation else []),
        "created_at": utc_now(),
    }
    _json_dump(staging_dir / "report.json", report)
    expected = [staging_dir / name for name in ("preprocessor.joblib", "train.npz", "validation.npz", "holdout.npz", "feature_schema.json", "report.json")]
    if not all(path.exists() and path.stat().st_size > 0 for path in expected):
        raise PreparationError("Validated preprocessing artifacts were not written completely.")
    if run_dir.exists():
        shutil.rmtree(run_dir)
    # Windows cannot atomically replace a directory. The staging directory is
    # moved only after all files pass validation; the latest pointer is written
    # afterward, so an interrupted move is never advertised as completed.
    shutil.move(str(staging_dir), str(run_dir))
    latest_dir = root / "data_preparation" / "preprocessed" / "latest"
    latest_dir.mkdir(parents=True, exist_ok=True)
    _json_dump(latest_dir / f"{bank_id}.json", {"run_id": run_id, "bank_id": bank_id, "dataset_id": dataset_id, "report": report})
    if update:
        update("completed", None)
    return report
