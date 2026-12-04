"""Phase 3 bank-local predictive model training.

This service consumes the versioned Phase 2 artifacts. It does not refit the
preprocessor, resample validation/holdout, or implement privacy/aggregation.
"""

from __future__ import annotations

import hashlib
import json
import shutil
import time
import warnings
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Callable

import joblib
import numpy as np
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    balanced_accuracy_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)

from data_preparation.model_registry import ModelRegistryError, ModelSpec, resolve_model, validate_parameters


class TrainingError(ValueError):
    """Raised when a local training run cannot be safely completed."""


SUPPORTED_PREPROCESSING_VERSION = "phase2-on-demand-v1"
MODEL_VERSION = "phase3-local-tree-v1"


def _utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _read_json(path: Path) -> dict[str, Any]:
    if not path.exists():
        raise TrainingError(f"Required artifact is missing: {path.name}")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as error:
        raise TrainingError(f"Artifact is not valid JSON: {path.name}") from error


def _counts(values: np.ndarray) -> dict[str, int]:
    labels, counts = np.unique(values.astype(int), return_counts=True)
    return {str(int(label)): int(count) for label, count in zip(labels, counts)}


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def verify_persisted_training_result(
    root: str | Path,
    bank_id: str,
    expected_dataset_id: str,
    pointer: dict[str, Any],
) -> tuple[dict[str, Any] | None, dict[str, Any] | None, str | None]:
    """Verify that a latest-model pointer is backed by its own completed job.

    The UI must not infer successful training from Phase 2 readiness or from a
    report alone. This check binds the pointer, job, report, assigned dataset,
    estimator and artifact hash together before the API exposes completion.
    """
    if not isinstance(pointer, dict):
        return None, None, "The latest training pointer is not a JSON object."
    if pointer.get("bank_id") != bank_id:
        return None, None, "The latest training pointer belongs to a different bank."
    if pointer.get("dataset_id") != expected_dataset_id:
        return None, None, "The latest training pointer uses a dataset not assigned to this bank."

    job_id = pointer.get("job_id")
    if not isinstance(job_id, str) or not job_id or Path(job_id).name != job_id:
        return None, None, "The latest training pointer has no safe job identifier."
    job_path = Path(root) / "data_preparation" / "training_jobs" / f"{job_id}.json"
    if not job_path.exists():
        return None, None, "The latest training pointer has no persisted training job."
    try:
        job = json.loads(job_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None, None, "The persisted training job is unreadable."

    if (
        job.get("job_id") != job_id
        or job.get("bank_id") != bank_id
        or job.get("dataset_id") != expected_dataset_id
    ):
        return None, None, "The persisted training job does not match the selected bank and dataset."
    if job.get("status") != "completed" or job.get("stage") != "completed":
        return job, None, "The persisted training job is not completed."
    if job.get("report_available") is not True or job.get("artifact_verified") is not True:
        return job, None, "The persisted training job does not contain a verified report and artifact."

    report = pointer.get("report")
    job_report = job.get("report")
    if not isinstance(report, dict) or not isinstance(job_report, dict):
        return job, None, "The latest training report is missing."
    for item, expected in ((report, pointer), (job_report, pointer)):
        if (
            item.get("job_id") != job_id
            or item.get("bank_id") != bank_id
            or item.get("dataset_id") != expected_dataset_id
            or item.get("status") != "completed"
        ):
            return job, None, "The training report is not bound to the selected completed job."
    if job_report != report:
        return job, None, "The latest pointer report differs from the persisted job report."

    try:
        expected_model = resolve_model(expected_dataset_id)
    except ModelRegistryError as error:
        return job, None, str(error)
    if report.get("model", {}).get("implementation_class") != expected_model.implementation_class:
        return job, None, "The persisted report uses the wrong estimator for this dataset."

    artifact = report.get("artifact") or {}
    relative_path = artifact.get("path")
    if not isinstance(relative_path, str) or not relative_path:
        return job, None, "The training report has no model artifact path."
    root_path = Path(root).resolve()
    artifact_path = (root_path / Path(relative_path)).resolve()
    try:
        artifact_path.relative_to(root_path)
    except ValueError:
        return job, None, "The model artifact path escapes the project root."
    if not artifact_path.is_file():
        return job, None, "The verified model artifact is missing."
    if artifact.get("verified") is not True:
        return job, None, "The training report does not mark the model artifact verified."
    if artifact.get("size_bytes") != artifact_path.stat().st_size:
        return job, None, "The model artifact size does not match the training report."
    if artifact.get("sha256") != _sha256(artifact_path):
        return job, None, "The model artifact hash does not match the training report."
    return job, report, None


def dependency_status(dataset_id: str) -> dict[str, Any]:
    spec = resolve_model(dataset_id)
    return {"dataset_id": dataset_id, "model": spec.as_dict(), "ready": bool(spec.dependency()["available"])}


def _load_estimator(spec: ModelSpec, parameters: dict[str, Any]) -> Any:
    if not spec.dependency()["available"]:
        raise TrainingError(spec.dependency()["error"])
    try:
        if spec.model_key == "lightgbm":
            from lightgbm import LGBMClassifier

            return LGBMClassifier(**parameters)
        if spec.model_key == "xgboost":
            from xgboost import XGBClassifier

            return XGBClassifier(**parameters)
    except ImportError as error:
        raise TrainingError(f"Required package '{spec.package_name}' could not be imported: {error}") from error
    raise TrainingError(f"No estimator loader is implemented for '{spec.model_key}'.")


def _validate_phase2_artifacts(root: Path, bank_id: str, dataset_id: str, manifest: dict[str, Any]) -> tuple[Path, dict[str, Any], dict[str, Any]]:
    client = next((item for item in manifest.get("clients", []) if item.get("client_id") == bank_id), None)
    if client is None:
        raise TrainingError("Bank is not present in the trusted Phase 1 manifest.")
    if client.get("source_key") != dataset_id:
        raise TrainingError("Requested dataset is not assigned to this bank.")
    pointer_path = root / "data_preparation" / "preprocessed" / "latest" / f"{bank_id}.json"
    pointer = _read_json(pointer_path)
    run_id = pointer.get("run_id")
    report = pointer.get("report") or {}
    if report.get("status") != "completed" or report.get("phase3_ready") is not True:
        raise TrainingError("The latest Phase 2 run is not complete and Phase 3-ready.")
    if report.get("bank_id") != bank_id or report.get("dataset_id") != dataset_id or report.get("run_id") != run_id:
        raise TrainingError("The latest preprocessing pointer and report do not match the requested bank.")
    if report.get("preprocessing_version") != SUPPORTED_PREPROCESSING_VERSION:
        raise TrainingError(f"Unsupported preprocessing version: {report.get('preprocessing_version')}")
    run_dir = root / "data_preparation" / "preprocessed" / "runs" / str(run_id) / bank_id
    required = [run_dir / "train.npz", run_dir / "validation.npz", run_dir / "feature_schema.json", run_dir / "report.json"]
    if not all(path.exists() and path.stat().st_size > 0 for path in required):
        raise TrainingError("The latest Phase 2 run is missing required training artifacts.")
    schema = _read_json(run_dir / "feature_schema.json")
    expected_features = list(client.get("feature_columns") or [])
    if schema.get("bank_id") != bank_id or schema.get("dataset_id") != dataset_id:
        raise TrainingError("Phase 2 feature schema belongs to a different bank or dataset.")
    if schema.get("preprocessing_version") != SUPPORTED_PREPROCESSING_VERSION:
        raise TrainingError("Phase 2 feature schema uses an unsupported preprocessing version.")
    if expected_features and schema.get("feature_order") != expected_features:
        raise TrainingError("Phase 2 feature order does not match the trusted Phase 1 manifest.")
    return run_dir, report, client


def _load_arrays(run_dir: Path, schema: dict[str, Any]) -> tuple[np.ndarray, np.ndarray, np.ndarray, np.ndarray]:
    try:
        train = np.load(run_dir / "train.npz", allow_pickle=False)
        validation = np.load(run_dir / "validation.npz", allow_pickle=False)
        X_train, y_train = train["X"], train["y"]
        X_validation, y_validation = validation["X"], validation["y"]
    except (KeyError, OSError, ValueError) as error:
        raise TrainingError(f"Unable to load Phase 2 train/validation arrays: {error}") from error
    if X_train.ndim != 2 or X_validation.ndim != 2 or y_train.ndim != 1 or y_validation.ndim != 1:
        raise TrainingError("Phase 2 arrays have invalid dimensions.")
    if X_train.shape[0] != len(y_train) or X_validation.shape[0] != len(y_validation):
        raise TrainingError("Phase 2 arrays have inconsistent row counts.")
    transformed = schema.get("transformed_feature_order") or []
    if not transformed or X_train.shape[1] != len(transformed) or X_validation.shape[1] != len(transformed):
        raise TrainingError("Phase 2 array dimensions do not match the transformed feature schema.")
    if not np.issubdtype(X_train.dtype, np.floating) or not np.issubdtype(X_validation.dtype, np.floating):
        raise TrainingError("Phase 2 feature arrays must be floating-point data.")
    if not np.isfinite(X_train).all() or not np.isfinite(X_validation).all():
        raise TrainingError("Phase 2 feature arrays contain non-finite values.")
    if not set(np.unique(y_train).tolist()).issubset({0, 1}) or not set(np.unique(y_validation).tolist()).issubset({0, 1}):
        raise TrainingError("Phase 2 target arrays are not binary 0/1.")
    return X_train, y_train.astype(int), X_validation, y_validation.astype(int)


def _load_holdout_arrays(run_dir: Path, schema: dict[str, Any]) -> tuple[np.ndarray, np.ndarray]:
    try:
        holdout = np.load(run_dir / "holdout.npz", allow_pickle=False)
        X_holdout, y_holdout = holdout["X"], holdout["y"]
    except (KeyError, OSError, ValueError) as error:
        raise TrainingError(f"Unable to load Phase 2 holdout arrays: {error}") from error
    if X_holdout.ndim != 2 or y_holdout.ndim != 1 or X_holdout.shape[0] != len(y_holdout):
        raise TrainingError("Phase 2 holdout arrays have invalid dimensions.")
    transformed = schema.get("transformed_feature_order") or []
    if not transformed or X_holdout.shape[1] != len(transformed):
        raise TrainingError("Phase 2 holdout dimensions do not match the transformed feature schema.")
    if not np.issubdtype(X_holdout.dtype, np.floating) or not np.isfinite(X_holdout).all():
        raise TrainingError("Phase 2 holdout features must be finite floating-point data.")
    if not set(np.unique(y_holdout).tolist()).issubset({0, 1}):
        raise TrainingError("Phase 2 holdout targets are not binary 0/1.")
    return X_holdout, y_holdout.astype(int)


def _predict_probabilities(model: Any, X: np.ndarray) -> np.ndarray | None:
    if hasattr(model, "predict_proba"):
        return np.asarray(model.predict_proba(X))[:, 1]
    return None


def _select_threshold(y: np.ndarray, probabilities: np.ndarray) -> float:
    """Select a decision threshold using validation predictions only."""
    candidates = np.unique(np.concatenate((np.array([0.0, 0.5, 1.0]), probabilities)))
    best_threshold = 0.5
    best_key = (-1.0, -1.0, -1.0, float("-inf"))
    for threshold in candidates:
        predictions = (probabilities >= float(threshold)).astype(int)
        f1 = float(f1_score(y, predictions, labels=[0, 1], zero_division=0))
        recall = float(recall_score(y, predictions, labels=[0, 1], zero_division=0))
        precision = float(precision_score(y, predictions, labels=[0, 1], zero_division=0))
        key = (f1, recall, precision, -abs(float(threshold) - 0.5))
        if key > best_key:
            best_key = key
            best_threshold = float(threshold)
    return best_threshold


def _evaluate(model: Any, X: np.ndarray, y: np.ndarray, threshold: float = 0.5) -> dict[str, Any]:
    probabilities = _predict_probabilities(model, X)
    if probabilities is not None:
        predictions = (probabilities >= float(threshold)).astype(int)
    else:
        predictions = np.asarray(model.predict(X)).astype(int)
    metrics: dict[str, Any] = {
        "accuracy": float(accuracy_score(y, predictions)),
        "precision": float(precision_score(y, predictions, labels=[0, 1], zero_division=0)),
        "recall": float(recall_score(y, predictions, labels=[0, 1], zero_division=0)),
        "f1": float(f1_score(y, predictions, labels=[0, 1], zero_division=0)),
        "balanced_accuracy": float(balanced_accuracy_score(y, predictions)),
        "confusion_matrix": confusion_matrix(y, predictions, labels=[0, 1]).tolist(),
        "class_mapping": {"0": 0, "1": 1},
        "prediction_rows": int(len(predictions)),
        "decision_threshold": float(threshold),
    }
    if probabilities is not None and len(np.unique(y)) == 2:
        metrics["roc_auc"] = float(roc_auc_score(y, probabilities))
        metrics["pr_auc"] = float(average_precision_score(y, probabilities))
    else:
        metrics["roc_auc"] = None
        metrics["pr_auc"] = None
    return metrics


def _metrics_match(expected: dict[str, Any], actual: dict[str, Any]) -> bool:
    if expected.keys() != actual.keys():
        return False
    for key, expected_value in expected.items():
        actual_value = actual[key]
        if isinstance(expected_value, float) or isinstance(actual_value, float):
            if expected_value is None or actual_value is None:
                if expected_value != actual_value:
                    return False
            elif not np.isclose(float(expected_value), float(actual_value), rtol=1e-12, atol=1e-12):
                return False
        elif expected_value != actual_value:
            return False
    return True


def train_bank_model(
    root: str | Path,
    bank_id: str,
    dataset_id: str,
    run_id: str,
    requested_parameters: dict[str, Any] | None = None,
    update: Callable[[str], None] | None = None,
) -> dict[str, Any]:
    started = time.monotonic()
    root = Path(root)
    manifest = _read_json(root / "data_preparation" / "output" / "manifest.json")
    spec = resolve_model(dataset_id)
    parameters = validate_parameters(spec, requested_parameters)
    dependency = spec.dependency()
    if not dependency["available"]:
        raise TrainingError(dependency["error"])
    if update:
        update("validating_phase2_artifacts")
    phase2_dir, phase2_report, client = _validate_phase2_artifacts(root, bank_id, dataset_id, manifest)
    schema = _read_json(phase2_dir / "feature_schema.json")
    X_train, y_train, X_validation, y_validation = _load_arrays(phase2_dir, schema)
    if update:
        update("fitting_model")
    model = _load_estimator(spec, parameters)
    captured_warnings: list[str] = []
    with warnings.catch_warnings(record=True) as emitted:
        warnings.simplefilter("always")
        try:
            model.fit(X_train, y_train)
        except Exception as error:  # model libraries use several exception types
            raise TrainingError(f"{spec.implementation_class} training failed: {error}") from error
        captured_warnings = [str(item.message) for item in emitted]
    if update:
        update("evaluating_validation")
    decision_threshold = 0.5
    if dataset_id == "lending_club":
        validation_probabilities = _predict_probabilities(model, X_validation)
        if validation_probabilities is None:
            raise TrainingError("Lending Club XGBoost must expose validation probabilities for threshold tuning.")
        decision_threshold = _select_threshold(y_validation, validation_probabilities)
    metrics = _evaluate(model, X_validation, y_validation, decision_threshold)

    holdout_metrics = None
    model_comparison = None
    if dataset_id == "lending_club":
        X_holdout, y_holdout = _load_holdout_arrays(phase2_dir, schema)
        holdout_metrics = _evaluate(model, X_holdout, y_holdout, decision_threshold)
        provenance_path = phase2_dir / "train_provenance.npy"
        if not provenance_path.exists():
            raise TrainingError("Lending Club Phase 2 artifacts are missing train provenance for baseline comparison.")
        provenance = np.load(provenance_path, allow_pickle=False)
        if len(provenance) != len(y_train):
            raise TrainingError("Lending Club train provenance does not match the resampled training arrays.")
        original_mask = provenance == "original"
        if int(original_mask.sum()) == len(y_train) or int(original_mask.sum()) == 0:
            raise TrainingError("Lending Club train provenance does not identify a distinct SMOTE baseline.")
        baseline_model = _load_estimator(spec, parameters)
        baseline_model.fit(X_train[original_mask], y_train[original_mask])
        baseline_probabilities = _predict_probabilities(baseline_model, X_validation)
        if baseline_probabilities is None:
            raise TrainingError("Lending Club XGBoost baseline must expose validation probabilities.")
        baseline_threshold = _select_threshold(y_validation, baseline_probabilities)
        baseline_metrics = _evaluate(baseline_model, X_validation, y_validation, baseline_threshold)
        baseline_holdout_metrics = _evaluate(baseline_model, X_holdout, y_holdout, baseline_threshold)
        validation_preferred_model = (
            "smote"
            if metrics["pr_auc"] >= baseline_metrics["pr_auc"]
            else "baseline"
        )
        model_comparison = {
            "validation_dataset_shared": True,
            "selection_metric": "pr_auc",
            "smote": {"training_rows": int(len(y_train)), "synthetic_rows": int((~original_mask).sum()), "validation_metrics": metrics, "holdout_metrics": holdout_metrics},
            "baseline": {"training_rows": int(original_mask.sum()), "synthetic_rows": 0, "validation_metrics": baseline_metrics, "holdout_metrics": baseline_holdout_metrics},
            "validation_preferred_model": validation_preferred_model,
            "persisted_model": "smote",
            "selection_note": "The SMOTE-trained XGBoost model is persisted as the configured Bank 5 pipeline. The validation comparison is retained transparently; no SMOTE improvement is claimed when the baseline has the stronger PR-AUC.",
        }
    model_root = root / "data_preparation" / "models"
    runs_root = model_root / "runs" / run_id / bank_id
    staging = runs_root.parent / f".staging-{bank_id}"
    if staging.exists():
        shutil.rmtree(staging)
    staging.mkdir(parents=True, exist_ok=True)
    model_path = staging / "model.joblib"
    joblib.dump(model, model_path)
    try:
        restored = joblib.load(model_path)
        restored_metrics = _evaluate(restored, X_validation, y_validation, decision_threshold)
    except Exception as error:
        shutil.rmtree(staging, ignore_errors=True)
        raise TrainingError(f"Saved model artifact failed verification: {error}") from error
    if not _metrics_match(metrics, restored_metrics):
        shutil.rmtree(staging, ignore_errors=True)
        raise TrainingError("Saved model verification metrics do not match the in-memory model.")
    if update:
        update("verifying_artifact")
    artifact = {
        "path": str(Path("data_preparation") / "models" / "runs" / run_id / bank_id / "model.joblib"),
        "format": "joblib",
        "size_bytes": int(model_path.stat().st_size),
        "sha256": _sha256(model_path),
        "verified": True,
    }
    report = {
        "job_id": run_id,
        "model_version": MODEL_VERSION,
        "status": "completed",
        "bank_id": bank_id,
        "dataset_id": dataset_id,
        "profile": client.get("profile"),
        "model": {"key": spec.model_key, "implementation_class": spec.implementation_class, "package": spec.package_name, "library_version": dependency["version"], "parameters": parameters},
        "phase2_run_id": phase2_report["run_id"],
        "preprocessing_version": phase2_report["preprocessing_version"],
        "training": {"rows": int(len(y_train)), "class_counts": _counts(y_train), "feature_count": int(X_train.shape[1]), "resampling_repeated": False, "holdout_used": False, "holdout_evaluation_performed": holdout_metrics is not None},
        "validation": {"rows": int(len(y_validation)), "class_counts": _counts(y_validation), "resampled": False, "metrics": metrics, "decision_threshold": decision_threshold},
        "holdout": ({"rows": int(len(y_holdout)), "resampled": False, "metrics": holdout_metrics, "decision_threshold_reused_from_validation": decision_threshold} if holdout_metrics is not None else None),
        "model_comparison": model_comparison,
        "duration_seconds": round(time.monotonic() - started, 6),
        "warnings": captured_warnings,
        "artifact": artifact,
        "feature_schema": {"transformed_feature_count": len(schema["transformed_feature_order"]), "transformed_feature_order_sha256": hashlib.sha256(json.dumps(schema["transformed_feature_order"], separators=(",", ":")).encode()).hexdigest(), "target": client.get("target_column")},
        "federated_learning_compatibility": {"status": "not_ready", "reason": "Phase 3 persists a bank-local tree model only; privacy and cross-bank aggregation are not implemented."},
        "created_at": _utc_now(),
    }
    (staging / "report.json").write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    (staging / "metadata.json").write_text(json.dumps(report, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if runs_root.exists():
        shutil.rmtree(runs_root)
    shutil.move(str(staging), str(runs_root))
    latest_dir = model_root / "latest"
    latest_dir.mkdir(parents=True, exist_ok=True)
    latest_path = latest_dir / f"{bank_id}.json"
    latest_path.write_text(json.dumps({"job_id": run_id, "bank_id": bank_id, "dataset_id": dataset_id, "report": report}, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    if update:
        update("completed")
    return report
