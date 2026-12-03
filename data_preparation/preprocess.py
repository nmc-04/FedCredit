"""Bank-local preprocessing for the Phase 1 partitions.

Every bank gets an independent sklearn transformer fit only on its own
training split. Validation and the untouched global holdout are transformed
with that fitted transformer and never used for fitting or imputation stats.
This module does not train a model or perform federated aggregation.
"""

from __future__ import annotations

import json
import shutil
from pathlib import Path
from typing import Any

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.utils.class_weight import compute_class_weight


class PreparationError(ValueError):
    pass


def _json_dump(path: Path, payload: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, sort_keys=True, default=str) + "\n", encoding="utf-8")


def _feature_columns(manifest: dict[str, Any]) -> tuple[list[str], str]:
    schema = manifest.get("feature_schema", {})
    features = list(schema.get("feature_columns") or schema.get("features") or [])
    target = schema.get("normalized_target_column") or "target"
    if not features or not target:
        raise PreparationError("Phase 1 manifest does not contain a canonical feature and target schema.")
    return features, target


def validate_partition_schema(frame: pd.DataFrame, feature_columns: list[str], target_column: str, split_name: str) -> None:
    expected = feature_columns + [target_column]
    missing = [column for column in expected if column not in frame.columns]
    unexpected = [column for column in frame.columns if column not in expected]
    if missing or unexpected or list(frame.columns) != expected:
        raise PreparationError(f"{split_name} schema is incompatible; expected exact canonical order. Missing={missing}, unexpected={unexpected}.")
    if frame.empty:
        raise PreparationError(f"{split_name} is empty.")
    if frame[target_column].isna().any():
        raise PreparationError(f"{split_name} target contains missing values.")
    observed = set(frame[target_column].unique().tolist())
    if not observed.issubset({0, 1, 0.0, 1.0}):
        raise PreparationError(f"{split_name} target must be binary 0/1; observed {sorted(observed)}.")


def _make_one_hot_encoder() -> OneHotEncoder:
    try:
        return OneHotEncoder(handle_unknown="ignore", sparse_output=False)
    except TypeError:  # scikit-learn < 1.2
        return OneHotEncoder(handle_unknown="ignore", sparse=False)


def fit_preprocessor(train_frame: pd.DataFrame, feature_columns: list[str], categorical_columns: list[str] | None = None) -> tuple[ColumnTransformer, list[str], list[str], list[str]]:
    numeric = [column for column in feature_columns if pd.api.types.is_numeric_dtype(train_frame[column])]
    categorical = [column for column in feature_columns if column not in numeric]
    if categorical_columns is not None:
        requested = set(categorical_columns)
        unknown = requested - set(feature_columns)
        if unknown:
            raise PreparationError(f"Configured categorical columns are not in the feature schema: {sorted(unknown)}")
        categorical = [column for column in feature_columns if column in requested]
        numeric = [column for column in feature_columns if column not in requested]
    numeric_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="median", add_indicator=True)),
        ("scaler", StandardScaler()),
    ])
    categorical_pipeline = Pipeline([
        ("imputer", SimpleImputer(strategy="most_frequent")),
        ("encoder", _make_one_hot_encoder()),
    ])
    transformers = []
    if numeric:
        transformers.append(("numeric", numeric_pipeline, numeric))
    if categorical:
        transformers.append(("categorical", categorical_pipeline, categorical))
    if not transformers:
        raise PreparationError("No usable feature columns were found.")
    preprocessor = ColumnTransformer(transformers=transformers, remainder="drop", verbose_feature_names_out=False)
    preprocessor.fit(train_frame[feature_columns])
    feature_names = [str(value) for value in preprocessor.get_feature_names_out()]
    return preprocessor, feature_names, numeric, categorical


def _transform(preprocessor: ColumnTransformer, frame: pd.DataFrame, feature_columns: list[str], target_column: str) -> tuple[np.ndarray, np.ndarray]:
    matrix = np.asarray(preprocessor.transform(frame[feature_columns]), dtype=np.float32)
    target = frame[target_column].astype(np.int64).to_numpy()
    if not np.isfinite(matrix).all():
        raise PreparationError("Preprocessing produced non-finite values.")
    return matrix, target


def _missing_summary(frame: pd.DataFrame, columns: list[str]) -> dict[str, Any]:
    counts = frame[columns].isna().sum()
    return {column: {"count": int(counts[column]), "rate": float(counts[column] / len(frame))} for column in columns if counts[column]}


def _class_weights(target: np.ndarray) -> dict[str, float]:
    classes = np.array([0, 1], dtype=np.int64)
    observed = set(target.tolist())
    if not set(classes).issubset(observed):
        raise PreparationError(f"Training split must contain both target classes; observed {sorted(observed)}.")
    weights = compute_class_weight(class_weight="balanced", classes=classes, y=target)
    return {str(int(label)): float(weight) for label, weight in zip(classes, weights)}


def preprocess_all(project_root: str | Path, force: bool = False) -> dict[str, Any]:
    root = Path(project_root)
    phase1_manifest_path = root / "data_preparation" / "output" / "manifest.json"
    output_root = root / "data_preparation" / "preprocessed"
    if not phase1_manifest_path.exists():
        raise PreparationError("Phase 1 output/manifest.json is missing. Run python -m data_preparation.prepare first.")
    if output_root.exists() and force:
        shutil.rmtree(output_root)
    output_root.mkdir(parents=True, exist_ok=True)

    manifest = json.loads(phase1_manifest_path.read_text(encoding="utf-8"))
    bank_summaries = []
    for client in sorted(manifest["clients"], key=lambda item: item["client_id"]):
        bank_id = client["client_id"]
        feature_columns = list(client.get("feature_columns") or manifest["feature_schema"]["per_source"][client["source_key"]]["feature_columns"])
        target_column = str(client.get("target_column", "target"))
        bank_input = root / "data_preparation" / "output" / bank_id
        holdout_path = root / "data_preparation" / "output" / client["global_holdout_file"]
        train = pd.read_csv(bank_input / "train.csv")
        validation = pd.read_csv(bank_input / "validation.csv")
        holdout = pd.read_csv(holdout_path)
        validate_partition_schema(train, feature_columns, target_column, f"{bank_id}/train")
        validate_partition_schema(validation, feature_columns, target_column, f"{bank_id}/validation")
        validate_partition_schema(holdout, feature_columns, target_column, f"{bank_id}/global_holdout")
        preprocessor, transformed_features, numeric, categorical = fit_preprocessor(train, feature_columns)
        train_matrix, train_target = _transform(preprocessor, train, feature_columns, target_column)
        validation_matrix, validation_target = _transform(preprocessor, validation, feature_columns, target_column)
        holdout_matrix, holdout_target = _transform(preprocessor, holdout, feature_columns, target_column)
        class_weights = _class_weights(train_target)
        sample_weights = np.asarray([class_weights[str(int(value))] for value in train_target], dtype=np.float32)

        bank_output = output_root / bank_id
        bank_output.mkdir(parents=True, exist_ok=True)
        joblib.dump(preprocessor, bank_output / "preprocessor.joblib")
        np.savez_compressed(bank_output / "train.npz", X=train_matrix, y=train_target, sample_weight=sample_weights)
        np.savez_compressed(bank_output / "validation.npz", X=validation_matrix, y=validation_target)
        np.savez_compressed(bank_output / "holdout.npz", X=holdout_matrix, y=holdout_target)
        _json_dump(bank_output / "feature_schema.json", {
            "source_key": client["source_key"],
            "feature_order": feature_columns,
            "transformed_feature_order": transformed_features,
            "numeric_features": numeric,
            "categorical_features": categorical,
            "target": target_column,
        })
        report = {
            "bank_id": bank_id,
            "source_key": client["source_key"],
            "status": "preprocessed",
            "profile": client.get("profile"),
            "fit_scope": "client_training_only",
            "raw_input": {"train": str(bank_input / "train.csv"), "validation": str(bank_input / "validation.csv"), "global_holdout": str(holdout_path)},
            "row_counts": {"train": len(train), "validation": len(validation), "global_holdout": len(holdout)},
            "feature_counts": {"raw": len(feature_columns), "transformed": len(transformed_features)},
            "missing_values_before_imputation": {"train": _missing_summary(train, feature_columns), "validation": _missing_summary(validation, feature_columns), "global_holdout": _missing_summary(holdout, feature_columns)},
            "missing_values_after_imputation": {"train": 0, "validation": 0, "global_holdout": 0},
            "target_distributions": {"train": train[target_column].value_counts().sort_index().astype(int).to_dict(), "validation": validation[target_column].value_counts().sort_index().astype(int).to_dict(), "global_holdout": holdout[target_column].value_counts().sort_index().astype(int).to_dict()},
            "class_imbalance": {"method": "training_sample_weights", "class_weights": class_weights, "validation_resampled": False, "global_holdout_resampled": False},
            "leakage_controls": {"fit_on": "train.csv only", "validation_refit": False, "global_holdout_used_for_fit": False, "cross_bank_fit": False},
            "model_training_performed": False,
        }
        _json_dump(bank_output / "report.json", report)
        bank_summaries.append(report)

    result = {
        "status": "ready",
        "phase": "Phase 2 bank-specific preprocessing",
        "model_training_performed": False,
        "fit_scope": "each_bank_training_split_only",
        "canonical_schema": {"per_bank": True, "schemas_are_source_specific": True},
        "banks": bank_summaries,
    }
    _json_dump(output_root / "preprocessing_manifest.json", result)
    return result


def load_preprocessing_manifest(project_root: str | Path) -> dict[str, Any] | None:
    path = Path(project_root) / "data_preparation" / "preprocessed" / "preprocessing_manifest.json"
    if not path.exists():
        return None
    return json.loads(path.read_text(encoding="utf-8"))


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser(description="Run bank-specific Phase 2 preprocessing")
    parser.add_argument("--project-root", default=Path(__file__).resolve().parents[1])
    parser.add_argument("--force", action="store_true")
    args = parser.parse_args()
    result = preprocess_all(args.project_root, force=args.force)
    print(json.dumps({"status": result["status"], "banks": [item["bank_id"] for item in result["banks"]], "model_training_performed": False}, indent=2))
