"""Canonical dataset-to-model mapping for Phase 3 local training.

The registry is deliberately strict: a dataset has one required estimator and
missing estimator dependencies are surfaced to the caller instead of being
silently replaced by another algorithm.
"""

from __future__ import annotations

import importlib.util
from dataclasses import dataclass
from importlib.metadata import PackageNotFoundError, version
from typing import Any


@dataclass(frozen=True)
class ModelSpec:
    dataset_id: str
    display_name: str
    model_key: str
    implementation_class: str
    import_name: str
    package_name: str
    default_parameters: dict[str, Any]
    parameter_rules: dict[str, dict[str, Any]]

    def dependency(self) -> dict[str, Any]:
        available = importlib.util.find_spec(self.import_name) is not None
        installed_version = None
        if available:
            try:
                installed_version = version(self.package_name)
            except PackageNotFoundError:
                installed_version = "unknown"
        return {
            "package": self.package_name,
            "import_name": self.import_name,
            "available": available,
            "version": installed_version,
            "required": True,
            "error": None if available else f"Required package '{self.package_name}' is not installed; no model fallback is permitted.",
        }

    def as_dict(self) -> dict[str, Any]:
        dependency = self.dependency()
        return {
            "dataset_id": self.dataset_id,
            "display_name": self.display_name,
            "model_key": self.model_key,
            "implementation_class": self.implementation_class,
            "package": self.package_name,
            "dependency": dependency,
            "default_parameters": self.default_parameters,
        }


_COMMON_RULES = {
    "n_estimators": {"type": "int", "min": 1, "max": 2000},
    "learning_rate": {"type": "float", "min": 0.0001, "max": 1.0},
    "random_state": {"type": "int", "min": 0, "max": 2**31 - 1},
    "n_jobs": {"type": "int", "min": 1, "max": 64},
}


def _rules(**extra: dict[str, Any]) -> dict[str, dict[str, Any]]:
    result = dict(_COMMON_RULES)
    result.update(extra)
    return result


MODEL_REGISTRY: dict[str, ModelSpec] = {
    "german": ModelSpec(
        "german", "German Credit", "lightgbm", "lightgbm.LGBMClassifier", "lightgbm", "lightgbm",
        {"objective": "binary", "n_estimators": 100, "learning_rate": 0.05, "num_leaves": 31, "max_depth": -1, "min_child_samples": 20, "subsample": 1.0, "colsample_bytree": 1.0, "reg_alpha": 0.0, "reg_lambda": 0.0, "random_state": 42, "n_jobs": 1, "verbosity": -1},
        _rules(num_leaves={"type": "int", "min": 2, "max": 512}, max_depth={"type": "int", "min": -1, "max": 64}, min_child_samples={"type": "int", "min": 1, "max": 10000}, subsample={"type": "float", "min": 0.1, "max": 1.0}, colsample_bytree={"type": "float", "min": 0.1, "max": 1.0}, reg_alpha={"type": "float", "min": 0.0, "max": 1000.0}, reg_lambda={"type": "float", "min": 0.0, "max": 1000.0}, verbosity={"type": "int", "min": -1, "max": 10}),
    ),
    "taiwan": ModelSpec(
        "taiwan", "Taiwan Credit-Card Default", "lightgbm", "lightgbm.LGBMClassifier", "lightgbm", "lightgbm",
        {"objective": "binary", "n_estimators": 100, "learning_rate": 0.05, "num_leaves": 31, "max_depth": -1, "min_child_samples": 20, "subsample": 1.0, "colsample_bytree": 1.0, "reg_alpha": 0.0, "reg_lambda": 0.0, "random_state": 42, "n_jobs": 1, "verbosity": -1},
        _rules(num_leaves={"type": "int", "min": 2, "max": 512}, max_depth={"type": "int", "min": -1, "max": 64}, min_child_samples={"type": "int", "min": 1, "max": 10000}, subsample={"type": "float", "min": 0.1, "max": 1.0}, colsample_bytree={"type": "float", "min": 0.1, "max": 1.0}, reg_alpha={"type": "float", "min": 0.0, "max": 1000.0}, reg_lambda={"type": "float", "min": 0.0, "max": 1000.0}, verbosity={"type": "int", "min": -1, "max": 10}),
    ),
    "home_credit": ModelSpec(
        "home_credit", "Home Credit", "lightgbm", "lightgbm.LGBMClassifier", "lightgbm", "lightgbm",
        {"objective": "binary", "n_estimators": 100, "learning_rate": 0.05, "num_leaves": 31, "max_depth": -1, "min_child_samples": 20, "subsample": 1.0, "colsample_bytree": 1.0, "reg_alpha": 0.0, "reg_lambda": 0.0, "random_state": 42, "n_jobs": 1, "verbosity": -1},
        _rules(num_leaves={"type": "int", "min": 2, "max": 512}, max_depth={"type": "int", "min": -1, "max": 64}, min_child_samples={"type": "int", "min": 1, "max": 10000}, subsample={"type": "float", "min": 0.1, "max": 1.0}, colsample_bytree={"type": "float", "min": 0.1, "max": 1.0}, reg_alpha={"type": "float", "min": 0.0, "max": 1000.0}, reg_lambda={"type": "float", "min": 0.0, "max": 1000.0}, verbosity={"type": "int", "min": -1, "max": 10}),
    ),
    "lending_club": ModelSpec(
        "lending_club", "LendingClub", "xgboost", "xgboost.XGBClassifier", "xgboost", "xgboost",
        {"objective": "binary:logistic", "eval_metric": "logloss", "n_estimators": 100, "max_depth": 6, "learning_rate": 0.05, "subsample": 0.9, "colsample_bytree": 0.9, "min_child_weight": 1.0, "reg_alpha": 0.0, "reg_lambda": 1.0, "random_state": 42, "n_jobs": 1, "tree_method": "hist", "verbosity": 0},
        _rules(max_depth={"type": "int", "min": 1, "max": 32}, subsample={"type": "float", "min": 0.1, "max": 1.0}, colsample_bytree={"type": "float", "min": 0.1, "max": 1.0}, min_child_weight={"type": "float", "min": 0.0, "max": 10000.0}, reg_alpha={"type": "float", "min": 0.0, "max": 1000.0}, reg_lambda={"type": "float", "min": 0.0, "max": 1000.0}, verbosity={"type": "int", "min": 0, "max": 10}),
    ),
}


DATASET_ALIASES = {
    "german_credit": "german",
    "taiwan_credit": "taiwan",
    "taiwan_credit_card": "taiwan",
    "lendingclub": "lending_club",
}


class ModelRegistryError(ValueError):
    """Raised when a dataset/model request is not supported."""


def resolve_model(dataset_id: str) -> ModelSpec:
    key = DATASET_ALIASES.get(dataset_id, dataset_id)
    try:
        return MODEL_REGISTRY[key]
    except KeyError as error:
        raise ModelRegistryError(f"No Phase 3 model is registered for dataset '{dataset_id}'.") from error


def validate_parameters(spec: ModelSpec, requested: dict[str, Any] | None) -> dict[str, Any]:
    parameters = dict(spec.default_parameters)
    if requested is None:
        return parameters
    if not isinstance(requested, dict):
        raise ModelRegistryError("hyperparameters must be an object.")
    unsupported = sorted(set(requested) - set(spec.parameter_rules) - {"objective", "eval_metric", "tree_method"})
    if unsupported:
        raise ModelRegistryError(f"Unsupported hyperparameters for {spec.model_key}: {', '.join(unsupported)}")
    parameters.update(requested)
    for name, value in requested.items():
        if name in {"objective", "eval_metric", "tree_method"}:
            expected = spec.default_parameters.get(name)
            if value != expected:
                raise ModelRegistryError(f"Parameter '{name}' must remain '{expected}' for {spec.dataset_id}.")
            continue
        rule = spec.parameter_rules[name]
        if rule["type"] == "int" and (isinstance(value, bool) or not isinstance(value, int)):
            raise ModelRegistryError(f"Parameter '{name}' must be an integer.")
        if rule["type"] == "float" and (isinstance(value, bool) or not isinstance(value, (int, float))):
            raise ModelRegistryError(f"Parameter '{name}' must be numeric.")
        numeric = float(value)
        if numeric < rule["min"] or numeric > rule["max"]:
            raise ModelRegistryError(f"Parameter '{name}' must be between {rule['min']} and {rule['max']}.")
    return parameters


def registry_as_dict() -> list[dict[str, Any]]:
    return [MODEL_REGISTRY[key].as_dict() for key in ("german", "taiwan", "home_credit", "lending_club")]
