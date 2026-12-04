"""Central dataset-specific class-imbalance strategy registry.

The registry is the only place where a dataset is mapped to an imbalance
strategy. All configured strategies are explicit, deterministic, and applied
to training data only by the on-demand preprocessing pipeline.
"""

from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any

import numpy as np


class StrategyError(ValueError):
    pass


@dataclass(frozen=True)
class StrategySpec:
    dataset_id: str
    strategy_name: str
    implementation: str
    implementation_version: str
    available: bool
    validated: bool
    supported_feature_types: tuple[str, ...]
    random_seed: int
    sampling_strategy: str | float
    configuration: dict[str, Any]
    limitation: str | None = None

    def as_dict(self) -> dict[str, Any]:
        result = asdict(self)
        result["supported_feature_types"] = list(self.supported_feature_types)
        return result


STRATEGY_REGISTRY: dict[str, StrategySpec] = {
    "german": StrategySpec(
        "german", "SMOTE", "native_smote", "smote-native-v1", True, True,
        ("numeric", "categorical"), 42, "auto", {"k_neighbors": 5, "balanced_tolerance": 0.10},
    ),
    "taiwan": StrategySpec(
        "taiwan", "SMOTE", "native_smote", "smote-native-v1", True, True,
        ("numeric", "categorical"), 42, "auto", {"k_neighbors": 5, "balanced_tolerance": 0.10},
    ),
    "home_credit": StrategySpec(
        "home_credit", "SMOTE", "native_smote", "smote-native-v1", True, True,
        ("numeric", "categorical"), 42, "auto", {"k_neighbors": 5, "balanced_tolerance": 0.10},
    ),
    "lending_club": StrategySpec(
        "lending_club", "SMOTE", "native_smote", "smote-native-v1", True, True,
        ("numeric", "categorical"), 42, "auto", {"k_neighbors": 5, "balanced_tolerance": 0.10},
    ),
}


def get_strategy(dataset_id: str) -> StrategySpec:
    try:
        return STRATEGY_REGISTRY[dataset_id]
    except KeyError as exc:
        raise StrategyError(f"Unsupported dataset identifier: {dataset_id}") from exc


def strategy_registry() -> dict[str, dict[str, Any]]:
    return {key: value.as_dict() for key, value in STRATEGY_REGISTRY.items()}


def _class_counts(y: np.ndarray) -> dict[str, int]:
    values, counts = np.unique(y.astype(int), return_counts=True)
    return {str(int(label)): int(count) for label, count in zip(values, counts)}


def _sampling_strategy_ratio(sampling_strategy: str | float) -> float:
    if sampling_strategy == "auto":
        return 1.0
    if isinstance(sampling_strategy, bool) or not isinstance(sampling_strategy, (int, float)):
        raise StrategyError("sampling_strategy must be 'auto' or a numeric minority/majority ratio.")
    ratio = float(sampling_strategy)
    if not 0 < ratio <= 1:
        raise StrategyError("Numeric sampling_strategy must be greater than 0 and at most 1.")
    return ratio


def _normalise_categorical_groups(X: np.ndarray, groups: list[list[int]]) -> np.ndarray:
    result = np.asarray(X, dtype=np.float32).copy()
    for group in groups:
        if not group:
            continue
        winners = np.argmax(result[:, group], axis=1)
        result[:, group] = 0.0
        result[np.arange(len(result)), np.asarray(group)[winners]] = 1.0
    return result


def smote_resample(
    X: np.ndarray,
    y: np.ndarray,
    categorical_groups: list[list[int]] | None,
    seed: int,
    k_neighbors: int = 5,
    sampling_strategy: str | float = "auto",
    balanced_tolerance: float = 0.10,
) -> tuple[np.ndarray, np.ndarray, np.ndarray, dict[str, Any]]:
    """A deterministic, categorical-aware SMOTE implementation.

    Numeric columns are interpolated between minority neighbours. One-hot
    categorical groups are selected from one of the two parent records and
    normalised to a valid one-hot vector. Validation and holdout are never
    passed to this function.
    """
    X = np.asarray(X, dtype=np.float32)
    y = np.asarray(y, dtype=np.int64)
    if X.ndim != 2 or len(X) != len(y):
        raise StrategyError("SMOTE requires a two-dimensional feature matrix and matching labels.")
    target_ratio = _sampling_strategy_ratio(sampling_strategy)
    counts = _class_counts(y)
    if set(counts) != {"0", "1"}:
        raise StrategyError(f"SMOTE requires both binary classes; observed {counts}.")
    majority_label = max(counts, key=lambda key: counts[key])
    minority_label = min(counts, key=lambda key: counts[key])
    majority_count = counts[majority_label]
    minority_count = counts[minority_label]
    ratio = minority_count / majority_count if majority_count else 1.0
    if ratio >= 1.0 - balanced_tolerance:
        return X.copy(), y.copy(), np.zeros(len(y), dtype=bool), {
            "status": "skipped_balanced",
            "reason": "Training data is balanced within the configured tolerance.",
            "sampling_strategy": sampling_strategy,
            "original_counts": counts,
            "result_counts": counts,
            "synthetic_samples": 0,
            "effective_k_neighbors": 0,
        }
    if minority_count < 2:
        raise StrategyError(f"SMOTE requires at least two minority samples; found {minority_count}.")
    effective_k = min(int(k_neighbors), minority_count - 1)
    if effective_k < 1:
        raise StrategyError("SMOTE could not select a valid minority-neighbour count.")
    desired_minority = int(np.ceil(majority_count * target_ratio))
    synthetic_count = max(0, desired_minority - minority_count)
    if synthetic_count == 0:
        return X.copy(), y.copy(), np.zeros(len(y), dtype=bool), {
            "status": "skipped_no_additional_samples",
            "reason": "Configured target distribution requires no additional samples.",
            "sampling_strategy": sampling_strategy,
            "original_counts": counts,
            "result_counts": counts,
            "synthetic_samples": 0,
            "effective_k_neighbors": effective_k,
        }

    rng = np.random.default_rng(seed)
    minority_indices = np.flatnonzero(y == int(minority_label))
    minority_matrix = X[minority_indices]
    distances = np.linalg.norm(minority_matrix[:, None, :] - minority_matrix[None, :, :], axis=2)
    np.fill_diagonal(distances, np.inf)
    neighbour_indices = np.argsort(distances, axis=1)[:, :effective_k]
    categorical_groups = categorical_groups or []
    categorical_indices = {index for group in categorical_groups for index in group}
    numeric_indices = [index for index in range(X.shape[1]) if index not in categorical_indices]
    synthetic = np.empty((synthetic_count, X.shape[1]), dtype=np.float32)
    for row_index in range(synthetic_count):
        parent_position = int(rng.integers(0, len(minority_indices)))
        neighbour_position = int(rng.choice(neighbour_indices[parent_position]))
        parent = X[minority_indices[parent_position]]
        neighbour = X[minority_indices[neighbour_position]]
        generated = parent.copy()
        gap = float(rng.random())
        if numeric_indices:
            generated[numeric_indices] = parent[numeric_indices] + gap * (neighbour[numeric_indices] - parent[numeric_indices])
        for group in categorical_groups:
            chosen = parent if rng.random() < 0.5 else neighbour
            winner = group[int(np.argmax(chosen[group]))]
            generated[group] = 0.0
            generated[winner] = 1.0
        synthetic[row_index] = generated
    synthetic = _normalise_categorical_groups(synthetic, categorical_groups)
    output_X = np.vstack([X, synthetic])
    output_y = np.concatenate([y, np.full(synthetic_count, int(minority_label), dtype=np.int64)])
    provenance = np.concatenate([np.zeros(len(y), dtype=bool), np.ones(synthetic_count, dtype=bool)])
    result_counts = _class_counts(output_y)
    return output_X, output_y, provenance, {
        "status": "resampled",
        "reason": "Native categorical-aware SMOTE balanced the local training target.",
        "sampling_strategy": sampling_strategy,
        "original_counts": counts,
        "result_counts": result_counts,
        "synthetic_samples": synthetic_count,
        "effective_k_neighbors": effective_k,
        "categorical_groups": len(categorical_groups),
    }


def apply_strategy(dataset_id: str, X: np.ndarray, y: np.ndarray, categorical_groups: list[list[int]] | None, seed: int) -> tuple[np.ndarray, np.ndarray, np.ndarray, dict[str, Any]]:
    spec = get_strategy(dataset_id)
    if not spec.available or not spec.validated:
        raise StrategyError(spec.limitation or f"Strategy {spec.strategy_name} is unavailable for {dataset_id}.")
    return smote_resample(
        X, y, categorical_groups, seed,
        k_neighbors=int(spec.configuration["k_neighbors"]),
        sampling_strategy=spec.sampling_strategy,
        balanced_tolerance=float(spec.configuration["balanced_tolerance"]),
    )
