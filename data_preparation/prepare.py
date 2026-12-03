"""Build reproducible, disjoint five-client partitions for FinCredit.

This module deliberately stops at dataset preparation. It does not train a model,
apply privacy mechanisms, encrypt updates, or implement federated aggregation.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split


PIPELINE_VERSION = "phase1-partitioning-v1"
TARGET_COLUMN = "target"
SOURCE_ID_COLUMN = "__source_record_id"
NORMALIZED_TARGET_COLUMN = "__target"


class PreparationError(ValueError):
    """Raised when a source dataset or partition configuration is invalid."""


def _id_set(frame: pd.DataFrame) -> set[str]:
    return set(frame[SOURCE_ID_COLUMN].astype(str).tolist())


def _json_safe(value: Any) -> Any:
    if isinstance(value, (np.integer,)):
        return int(value)
    if isinstance(value, (np.floating,)):
        return float(value)
    if isinstance(value, (np.bool_,)):
        return bool(value)
    if isinstance(value, (pd.Timestamp,)):
        return value.isoformat()
    if pd.isna(value):
        return None
    return value


def _write_json(path: Path, payload: dict[str, Any]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(payload, indent=2, sort_keys=True, default=_json_safe) + "\n", encoding="utf-8")


def _resolve_path(raw_path: str, base_dir: Path) -> Path:
    path = Path(raw_path).expanduser()
    return path if path.is_absolute() else (base_dir / path).resolve()


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def _source_identifier(path: Path, source_config: dict[str, Any]) -> str:
    if source_config.get("hash_full_file", True) or path.stat().st_size <= 100 * 1024 * 1024:
        return _sha256(path)
    digest = hashlib.sha256()
    stat = path.stat()
    digest.update(f"{path.resolve()}|{stat.st_size}|{stat.st_mtime_ns}".encode("utf-8"))
    return digest.hexdigest()


def _load_config(config_path: Path) -> dict[str, Any]:
    try:
        return json.loads(config_path.read_text(encoding="utf-8"))
    except FileNotFoundError as exc:
        raise PreparationError(f"Configuration file not found: {config_path}") from exc
    except json.JSONDecodeError as exc:
        raise PreparationError(f"Invalid JSON configuration: {config_path}: {exc}") from exc


def _load_source(source_path: Path, source_config: dict[str, Any]) -> pd.DataFrame:
    if not source_path.exists():
        raise PreparationError(
            f"Source dataset not found: {source_path}. "
            "Provide a real CSV, Parquet, or Excel source with --config or --source."
        )

    file_format = str(source_config.get("format", source_path.suffix.lstrip("."))).lower()
    try:
        if file_format in {"csv", "tsv"}:
            separator = "\t" if file_format == "tsv" else source_config.get("separator", ",")
            frame = pd.read_csv(
                source_path,
                sep=separator,
                header=int(source_config.get("header_row", 0)),
                usecols=source_config.get("use_columns"),
                nrows=source_config.get("nrows"),
                low_memory=False,
            )
        elif file_format in {"parquet", "pq"}:
            frame = pd.read_parquet(source_path)
        elif file_format in {"xlsx", "xls"}:
            frame = pd.read_excel(source_path, header=int(source_config.get("header_row", 0)))
        else:
            raise PreparationError(f"Unsupported dataset format '{file_format}' for {source_path}")
    except Exception as exc:
        if isinstance(exc, PreparationError):
            raise
        raise PreparationError(f"Could not read source dataset {source_path}: {exc}") from exc

    frame.columns = [str(column).strip() for column in frame.columns]
    unnamed = [column for column in frame.columns if column.lower().startswith("unnamed:")]
    if unnamed:
        frame = frame.drop(columns=unnamed)
    if frame.empty:
        raise PreparationError(f"Source dataset is empty: {source_path}")
    if frame.columns.duplicated().any():
        duplicates = frame.columns[frame.columns.duplicated()].tolist()
        raise PreparationError(f"Source dataset has duplicate column names: {duplicates}")
    return frame


def _apply_source_filter(frame: pd.DataFrame, source_config: dict[str, Any]) -> pd.DataFrame:
    filter_config = source_config.get("row_filter")
    if not filter_config:
        return frame
    target_column = _find_column(frame, filter_config.get("column"), ["loan_status", "target", "label"])
    allowed = {str(value).strip() for value in filter_config.get("allowed_values", [])}
    if not allowed:
        raise PreparationError("row_filter.allowed_values must contain at least one label")
    filtered = frame[frame[target_column].astype(str).str.strip().isin(allowed)].copy()
    if filtered.empty:
        raise PreparationError(f"row_filter removed every record from {target_column}")
    return filtered


def _find_column(frame: pd.DataFrame, requested: str | None, candidates: list[str]) -> str:
    normalized = {str(column).strip().lower(): str(column) for column in frame.columns}
    if requested:
        if requested in frame.columns:
            return requested
        match = normalized.get(requested.strip().lower())
        if match:
            return match
        raise PreparationError(f"Configured column '{requested}' is not present in the source dataset")
    for candidate in candidates:
        if candidate.lower() in normalized:
            return normalized[candidate.lower()]
    raise PreparationError(f"Could not infer a required column from candidates: {candidates}")


def _normalize_target(series: pd.Series, mapping: dict[str, Any] | None) -> tuple[pd.Series, dict[str, int]]:
    if series.isna().any():
        raise PreparationError(f"Target column contains {int(series.isna().sum())} missing values")

    if mapping:
        normalized_mapping = {str(key).strip(): int(value) for key, value in mapping.items()}
        normalized = series.map(lambda value: normalized_mapping.get(str(value).strip()))
        if normalized.isna().any():
            unknown = sorted({str(value) for value in series[normalized.isna()].unique()})
            raise PreparationError(f"Target mapping does not cover labels: {unknown}")
        return normalized.astype(int), normalized_mapping

    numeric = pd.to_numeric(series, errors="coerce")
    unique_numeric = set(numeric.dropna().unique().tolist())
    if not numeric.isna().any() and unique_numeric.issubset({0, 1}):
        return numeric.astype(int), {"0": 0, "1": 1}
    if len(unique_numeric) == 2 and not numeric.isna().any():
        ordered = sorted(unique_numeric)
        inferred = {str(ordered[0]): 0, str(ordered[1]): 1}
        return numeric.map({ordered[0]: 0, ordered[1]: 1}).astype(int), inferred

    labels = sorted({str(value).strip() for value in series.unique()})
    if len(labels) != 2:
        raise PreparationError(f"Target must be binary; observed labels: {labels[:10]}")
    inferred = {labels[0]: 0, labels[1]: 1}
    return series.map(inferred).astype(int), inferred


def _prepare_frame(raw: pd.DataFrame, source_config: dict[str, Any], source_hash: str) -> tuple[pd.DataFrame, dict[str, Any]]:
    target_column = _find_column(
        raw,
        source_config.get("target_column"),
        ["target", "label", "default", "default payment next month", "loan_status", "kredit", "y"],
    )
    id_column = source_config.get("id_column")
    if id_column:
        id_column = _find_column(raw, id_column, [])
    else:
        id_column = next((column for column in ["ID", "id", "SK_ID_CURR"] if column in raw.columns), None)

    normalized_target, label_mapping = _normalize_target(
        raw[target_column], source_config.get("target_label_mapping")
    )
    frame = raw.copy()
    if id_column:
        raw_ids = frame[id_column].astype(str).str.strip()
    else:
        raw_ids = pd.Series(
            [hashlib.sha256(row.to_json().encode("utf-8")).hexdigest()[:20] for _, row in frame.iterrows()],
            index=frame.index,
        )
    source_ids = f"{source_hash[:12]}:" + raw_ids
    if source_ids.duplicated().any():
        raise PreparationError("Source record identifiers are not unique; configure a unique id_column")

    frame[SOURCE_ID_COLUMN] = source_ids.values
    frame[NORMALIZED_TARGET_COLUMN] = normalized_target.values

    feature_columns = [
        column for column in raw.columns
        if column not in {target_column, id_column}
    ]
    if not feature_columns:
        raise PreparationError("No feature columns remain after removing the target and identifier")

    numeric_features = [column for column in feature_columns if pd.api.types.is_numeric_dtype(frame[column])]
    info = {
        "target_column": target_column,
        "id_column": id_column,
        "feature_columns": feature_columns,
        "numeric_feature_columns": numeric_features,
        "label_mapping": label_mapping,
        "source_rows": int(len(frame)),
        "source_columns": int(len(raw.columns)),
        "source_missing_values": int(raw.isna().sum().sum()),
        "source_duplicate_rows": int(raw.duplicated().sum()),
        "source_label_distribution": {
            str(key): int(value) for key, value in frame[NORMALIZED_TARGET_COLUMN].value_counts().sort_index().items()
        },
    }
    return frame, info


def _sample_random(frame: pd.DataFrame, size: int, rng: np.random.Generator) -> pd.DataFrame:
    if size > len(frame):
        raise PreparationError(f"Requested {size} records but only {len(frame)} remain in the training pool")
    indices = rng.choice(frame.index.to_numpy(), size=size, replace=False)
    return frame.loc[indices].copy()


def _sample_label_profile(
    frame: pd.DataFrame,
    size: int,
    positive_rate: float,
    rng: np.random.Generator,
) -> pd.DataFrame:
    if not 0 < positive_rate < 1:
        raise PreparationError(f"positive_rate must be between 0 and 1, received {positive_rate}")
    positive_count = int(round(size * positive_rate))
    negative_count = size - positive_count
    positive = frame[frame[NORMALIZED_TARGET_COLUMN] == 1]
    negative = frame[frame[NORMALIZED_TARGET_COLUMN] == 0]
    if positive_count > len(positive) or negative_count > len(negative):
        raise PreparationError(
            f"Cannot create label-skew partition of {size} records at positive_rate={positive_rate:.3f}; "
            f"need positive={positive_count}, negative={negative_count}, "
            f"available positive={len(positive)}, negative={len(negative)}"
        )
    result = pd.concat([
        _sample_random(positive, positive_count, rng),
        _sample_random(negative, negative_count, rng),
    ])
    return result.sample(frac=1, random_state=int(rng.integers(0, 2**31 - 1))).copy()


def _feature_score(frame: pd.DataFrame, columns: list[str]) -> pd.Series:
    if not columns:
        raise PreparationError("At least one numeric feature is required for feature skew")
    scores = []
    for column in columns:
        values = pd.to_numeric(frame[column], errors="coerce")
        if values.notna().sum() == 0:
            raise PreparationError(f"Feature skew column '{column}' has no numeric values")
        scores.append(values.fillna(values.median()).rank(pct=True))
    return pd.concat(scores, axis=1).mean(axis=1)


def _feature_candidate_pool(
    frame: pd.DataFrame,
    size: int,
    columns: list[str],
    direction: str,
    candidate_fraction: float,
) -> pd.DataFrame:
    if direction not in {"high", "low"}:
        raise PreparationError(f"Feature skew direction must be 'high' or 'low', received '{direction}'")
    if not 0 < candidate_fraction <= 1:
        raise PreparationError(f"candidate_fraction must be in (0, 1], received {candidate_fraction}")
    score = _feature_score(frame, columns)
    candidate_count = max(size, int(math.ceil(len(frame) * candidate_fraction)))
    ordered = score.sort_values(ascending=direction == "low").index
    return frame.loc[ordered[:candidate_count]].copy()


def _sample_client(
    remaining: pd.DataFrame,
    spec: dict[str, Any],
    global_positive_rate: float,
    feature_columns: list[str],
    rng: np.random.Generator,
) -> pd.DataFrame:
    size = int(spec["total_records"])
    sampling = spec.get("sampling", "iid")
    if sampling == "iid":
        return _sample_label_profile(remaining, size, global_positive_rate, rng)
    if sampling == "label_skew":
        return _sample_label_profile(remaining, size, float(spec["positive_rate"]), rng)
    if sampling == "feature_skew":
        candidates = _feature_candidate_pool(
            remaining,
            size,
            feature_columns,
            str(spec.get("direction", "high")),
            float(spec.get("candidate_fraction", 0.45)),
        )
        return _sample_random(candidates, size, rng)
    if sampling == "combined":
        candidates = _feature_candidate_pool(
            remaining,
            size,
            feature_columns,
            str(spec.get("direction", "low")),
            float(spec.get("candidate_fraction", 0.50)),
        )
        return _sample_label_profile(candidates, size, float(spec["positive_rate"]), rng)
    raise PreparationError(f"Unknown sampling profile '{sampling}' for {spec.get('client_id')}")


def _split_local(client_frame: pd.DataFrame, validation_fraction: float, seed: int) -> tuple[pd.DataFrame, pd.DataFrame]:
    if not 0 < validation_fraction < 1:
        raise PreparationError(f"local_validation_fraction must be between 0 and 1, received {validation_fraction}")
    counts = client_frame[NORMALIZED_TARGET_COLUMN].value_counts()
    if len(counts) != 2 or counts.min() < 2:
        raise PreparationError(
            f"Client partition cannot be stratified into train/validation; class counts are {counts.to_dict()}"
        )
    train, validation = train_test_split(
        client_frame,
        test_size=validation_fraction,
        stratify=client_frame[NORMALIZED_TARGET_COLUMN],
        random_state=seed,
    )
    return train.copy(), validation.copy()


def _target_distribution(frame: pd.DataFrame) -> dict[str, Any]:
    counts = frame[NORMALIZED_TARGET_COLUMN].value_counts().sort_index()
    total = len(frame)
    return {
        "counts": {str(int(key)): int(value) for key, value in counts.items()},
        "proportions": {str(int(key)): round(float(value / total), 6) for key, value in counts.items()},
        "default_count": int(counts.get(1, 0)),
        "non_default_count": int(counts.get(0, 0)),
        "default_proportion": round(float(counts.get(1, 0) / total), 6) if total else None,
        "non_default_proportion": round(float(counts.get(0, 0) / total), 6) if total else None,
        "class_imbalance_ratio_non_default_to_default": (
            round(float(counts.get(0, 0) / counts.get(1, 0)), 6) if counts.get(1, 0) else None
        ),
    }


def _feature_summaries(frame: pd.DataFrame, columns: list[str]) -> dict[str, Any]:
    summaries: dict[str, Any] = {}
    for column in columns:
        if column not in frame.columns:
            continue
        values = pd.to_numeric(frame[column], errors="coerce").dropna()
        if values.empty:
            continue
        summaries[column] = {
            "count": int(values.count()),
            "mean": round(float(values.mean()), 6),
            "std": round(float(values.std(ddof=0)), 6),
            "min": round(float(values.min()), 6),
            "q25": round(float(values.quantile(0.25)), 6),
            "median": round(float(values.median()), 6),
            "q75": round(float(values.quantile(0.75)), 6),
            "max": round(float(values.max()), 6),
        }
    return summaries


def _model_frame(frame: pd.DataFrame, feature_columns: list[str]) -> pd.DataFrame:
    result = frame[feature_columns].copy()
    result[TARGET_COLUMN] = frame[NORMALIZED_TARGET_COLUMN].astype(int).values
    return result


def _client_report(
    client_id: str,
    display_name: str,
    profile: str,
    train_frame: pd.DataFrame,
    validation_frame: pd.DataFrame,
    training_pool: pd.DataFrame,
    feature_columns: list[str],
    summary_columns: list[str],
    global_test_ids: set[str],
    all_client_ids: set[str],
) -> dict[str, Any]:
    combined = pd.concat([train_frame, validation_frame])
    client_ids = _id_set(combined)
    train_ids = _id_set(train_frame)
    missing_rates = {
        column: round(float(combined[column].isna().mean()), 6)
        for column in feature_columns
        if combined[column].isna().any()
    }
    population_target = _target_distribution(training_pool)
    client_target = _target_distribution(combined)
    feature_comparison: dict[str, Any] = {}
    for column, summary in _feature_summaries(combined, summary_columns).items():
        pool_values = pd.to_numeric(training_pool[column], errors="coerce").dropna()
        if not pool_values.empty:
            feature_comparison[column] = {
                "client_mean": summary["mean"],
                "training_pool_mean": round(float(pool_values.mean()), 6),
                "mean_delta": round(float(summary["mean"] - pool_values.mean()), 6),
            }
    return {
        "client_id": client_id,
        "display_name": display_name,
        "profile": profile,
        "status": "prepared",
        "training_records": int(len(train_frame)),
        "validation_records": int(len(validation_frame)),
        "total_records": int(len(combined)),
        "feature_count": int(len(feature_columns)),
        "target_distribution": client_target,
        "missing_value_rates": missing_rates,
        "selected_numeric_feature_summary": _feature_summaries(combined, summary_columns),
        "difference_from_training_population": {
            "default_proportion_delta": round(
                float((client_target["default_proportion"] or 0) - (population_target["default_proportion"] or 0)), 6
            ),
            "selected_feature_mean_comparison": feature_comparison,
        },
        "quality_checks": {
            "duplicate_rows": int(combined.duplicated().sum()),
            "duplicate_source_ids": int(combined[SOURCE_ID_COLUMN].duplicated().sum()),
            "training_validation_overlap": len(train_ids & _id_set(validation_frame)) == 0,
            "global_holdout_test_in_training": bool(global_test_ids & train_ids),
            "global_holdout_test_in_validation": bool(global_test_ids & _id_set(validation_frame)),
            "cross_client_overlap_checked_against": len(all_client_ids - client_ids),
        },
    }


def prepare(config_path: str | Path = "data_preparation/config.json", source_override: str | None = None) -> dict[str, Any]:
    """Create five source-aware bank partitions.

    Each benchmark receives its own stratified holdout and training pool. The
    client specs then draw disjoint rows from the configured source pool. This
    allows different banks to retain their real benchmark-specific schemas.
    """
    config_file = Path(config_path).resolve()
    config = _load_config(config_file)
    config_dir = config_file.parent
    source_specs = config.get("sources")
    if not isinstance(source_specs, dict) or not source_specs:
        raise PreparationError("Configuration must provide a non-empty sources object")
    if source_override:
        if len(source_specs) != 1:
            raise PreparationError("--source override is only supported for a single-source configuration")
        only_key = next(iter(source_specs))
        source_specs[only_key] = {**source_specs[only_key], "path": source_override}

    seed = int(config.get("seed", 42))
    split_config = config.get("split", {})
    holdout_fraction = float(split_config.get("holdout_test_fraction", 0.15))
    validation_fraction = float(split_config.get("local_validation_fraction", 0.20))
    if not 0 < holdout_fraction < 1 or not 0 < validation_fraction < 1:
        raise PreparationError("Holdout and local validation fractions must both be between 0 and 1")

    contexts: dict[str, dict[str, Any]] = {}
    for source_key, configured in source_specs.items():
        source_config = dict(configured)
        if not source_config.get("path"):
            raise PreparationError(f"Source '{source_key}' must provide path")
        source_path = _resolve_path(str(source_config["path"]), config_dir)
        source_hash = _source_identifier(source_path, source_config) if source_path.exists() else None
        raw = _load_source(source_path, source_config)
        raw = _apply_source_filter(raw, source_config)
        frame, source_info = _prepare_frame(raw, source_config, source_hash or "missing")
        if len(frame) < 20:
            raise PreparationError(f"Source '{source_key}' has too few usable rows: {len(frame)}")
        train_pool, global_test = train_test_split(
            frame,
            test_size=holdout_fraction,
            stratify=frame[NORMALIZED_TARGET_COLUMN],
            random_state=seed,
        )
        train_pool = train_pool.copy()
        global_test = global_test.copy()
        numeric_features = source_info["numeric_feature_columns"]
        feature_defaults = source_config.get("features", {})
        skew_columns = [column for column in feature_defaults.get("feature_skew_columns", []) if column in numeric_features]
        if not skew_columns:
            skew_columns = numeric_features[: min(3, len(numeric_features))]
        summary_columns = [column for column in feature_defaults.get("summary_columns", []) if column in numeric_features] or skew_columns
        contexts[str(source_key)] = {
            "config": source_config,
            "path": source_path,
            "hash": source_hash,
            "info": source_info,
            "train_pool": train_pool,
            "global_test": global_test,
            "global_test_ids": _id_set(global_test),
            "skew_columns": skew_columns,
            "summary_columns": summary_columns,
        }

    clients = config.get("clients", [])
    if len(clients) != 5:
        raise PreparationError(f"Exactly five client configurations are required, received {len(clients)}")
    client_ids = [str(spec.get("client_id")) for spec in clients]
    if len(set(client_ids)) != 5:
        raise PreparationError("Client IDs must be unique")

    rng = np.random.default_rng(seed)
    remaining = {key: context["train_pool"].copy() for key, context in contexts.items()}
    preliminary: list[tuple[dict[str, Any], str, pd.DataFrame]] = []
    for spec in clients:
        client_id = str(spec["client_id"])
        source_key = str(spec.get("source_key", ""))
        if source_key not in contexts:
            raise PreparationError(f"{client_id} references unknown source_key '{source_key}'")
        size = int(spec.get("total_records", 0))
        if size < 4:
            raise PreparationError(f"{client_id} total_records must be at least 4")
        context = contexts[source_key]
        selected = _sample_client(
            remaining[source_key],
            spec,
            float(context["train_pool"][NORMALIZED_TARGET_COLUMN].mean()),
            context["skew_columns"],
            rng,
        )
        selected_ids = _id_set(selected)
        remaining[source_key] = remaining[source_key][~remaining[source_key][SOURCE_ID_COLUMN].isin(selected_ids)].copy()
        preliminary.append((spec, source_key, selected))

    all_client_ids = set().union(*(_id_set(selected) for _, _, selected in preliminary))
    all_holdout_ids = set().union(*(context["global_test_ids"] for context in contexts.values()))
    if len(all_client_ids) != sum(len(selected) for _, _, selected in preliminary):
        raise PreparationError("Client selection produced overlapping source records")
    if all_client_ids & all_holdout_ids:
        raise PreparationError("Global holdout records leaked into a client selection")

    output_config = config.get("output", {})
    output_dir = _resolve_path(str(output_config.get("directory", "output")), config_dir)
    output_dir.mkdir(parents=True, exist_ok=True)
    for old_file in output_dir.rglob("*.csv"):
        old_file.unlink()
    for old_file in output_dir.rglob("*.json"):
        old_file.unlink()

    client_frames: dict[str, dict[str, pd.DataFrame]] = {}
    assignment_rows: list[pd.DataFrame] = []
    for index, (spec, source_key, selected) in enumerate(preliminary):
        client_id = str(spec["client_id"])
        local_train, validation = _split_local(selected, validation_fraction, seed + index + 1)
        client_frames[client_id] = {"train": local_train, "validation": validation}
        local_train_ids = _id_set(local_train)
        assignment_rows.append(pd.DataFrame({
            "source_record_id": selected[SOURCE_ID_COLUMN].astype(str).values,
            "source_key": source_key,
            "client_id": client_id,
            "split": ["train" if value in local_train_ids else "validation" for value in selected[SOURCE_ID_COLUMN].astype(str).tolist()],
        }))

    assignment_frame = pd.concat(assignment_rows, ignore_index=True)
    if assignment_frame["source_record_id"].duplicated().any():
        raise PreparationError("Partition assignments contain duplicate source records")

    for source_key, context in contexts.items():
        holdout_name = f"global_holdout_test__{source_key}.csv"
        _model_frame(context["global_test"], context["info"]["feature_columns"]).to_csv(output_dir / holdout_name, index=False)

    report_dir = output_dir / "reports"
    report_dir.mkdir(parents=True, exist_ok=True)
    reports = {}
    for spec, source_key, _ in preliminary:
        client_id = str(spec["client_id"])
        context = contexts[source_key]
        feature_columns = context["info"]["feature_columns"]
        client_output = output_dir / client_id
        client_output.mkdir(parents=True, exist_ok=True)
        for split_name, split_frame in client_frames[client_id].items():
            _model_frame(split_frame, feature_columns).to_csv(client_output / f"{split_name}.csv", index=False)
        report = _client_report(
            client_id,
            str(spec.get("display_name", client_id)),
            str(spec.get("profile", "custom")),
            client_frames[client_id]["train"],
            client_frames[client_id]["validation"],
            context["train_pool"],
            feature_columns,
            context["summary_columns"],
            context["global_test_ids"],
            all_client_ids,
        )
        report.update({
            "source_key": source_key,
            "source_path": str(context["path"]),
            "global_holdout_file": f"global_holdout_test__{source_key}.csv",
            "feature_columns": feature_columns,
            "target_column": TARGET_COLUMN,
        })
        reports[client_id] = report
        _write_json(report_dir / f"{client_id}.json", report)

    training_sets = [_id_set(frames["train"]) for frames in client_frames.values()]
    validation_sets = [_id_set(frames["validation"]) for frames in client_frames.values()]
    cross_training_overlap = sum(len(training_sets[left] & training_sets[right]) for left in range(len(training_sets)) for right in range(left + 1, len(training_sets)))
    cross_all_client_overlap = sum(len((training_sets[left] | validation_sets[left]) & (training_sets[right] | validation_sets[right])) for left in range(len(training_sets)) for right in range(left + 1, len(training_sets)))
    source_manifests = {}
    for source_key, context in contexts.items():
        source_path = context["path"]
        source_manifests[source_key] = {
            "identifier": context["hash"],
            "path": str(source_path.relative_to(config_dir.parent.parent)) if source_path.is_relative_to(config_dir.parent.parent) else source_path.name,
            "format": context["config"].get("format", source_path.suffix.lstrip(".")),
            "holdout_file": f"global_holdout_test__{source_key}.csv",
            **context["info"],
        }

    manifest: dict[str, Any] = {
        "pipeline_version": "phase1-multi-benchmark-v2",
        "status": "ready",
        "seed": seed,
        "source_datasets": source_manifests,
        "split": {
            "holdout_test_fraction": holdout_fraction,
            "local_validation_fraction": validation_fraction,
            "global_holdout_test_records": int(sum(len(context["global_test"]) for context in contexts.values())),
            "training_pool_records": int(sum(len(context["train_pool"]) for context in contexts.values())),
            "source_holdout_records": {key: int(len(context["global_test"])) for key, context in contexts.items()},
        },
        "feature_schema": {
            "per_source": {key: {"feature_columns": context["info"]["feature_columns"], "feature_count": len(context["info"]["feature_columns"]), "normalized_target_column": TARGET_COLUMN} for key, context in contexts.items()},
            "partition_files_exclude_source_identifier": True,
            "schemas_are_source_specific": True,
        },
        "clients": list(reports.values()),
        "integrity": {
            "client_count": len(clients),
            "source_count": len(contexts),
            "source_records_assigned_to_clients": int(len(all_client_ids)),
            "source_records_left_unused_in_training_pool": int(sum(len(value) for value in remaining.values())),
            "cross_client_training_overlap_count": int(cross_training_overlap),
            "cross_client_all_split_overlap_count": int(cross_all_client_overlap),
            "global_holdout_test_overlap_count": int(len(all_holdout_ids & all_client_ids)),
            "global_holdout_excluded_from_client_training": len(all_holdout_ids & all_client_ids) == 0,
            "all_client_training_validation_disjoint": all(not (_id_set(frames["train"]) & _id_set(frames["validation"])) for frames in client_frames.values()),
        },
        "limitations": [
            "This phase prepares partitions only; it does not implement local model training, encryption, differential privacy, or server-side aggregation.",
            "Each benchmark keeps its own feature schema; cross-bank preprocessing is not fit on a combined feature table.",
        ],
    }
    _write_json(output_dir / "manifest.json", manifest)
    frontend_manifest = _resolve_path(str(output_config.get("frontend_manifest", "../public/data/partition_manifest.json")), config_dir)
    _write_json(frontend_manifest, manifest)
    return manifest


def main() -> int:
    parser = argparse.ArgumentParser(description="Create reproducible five-client FinCredit partitions")
    parser.add_argument("--config", default="data_preparation/config.json")
    parser.add_argument("--source", help="Override source.path with an observed dataset path")
    args = parser.parse_args()
    try:
        manifest = prepare(args.config, source_override=args.source)
    except PreparationError as exc:
        print(f"PREPARATION_ERROR: {exc}")
        return 2
    print(json.dumps({
        "status": manifest["status"],
        "seed": manifest["seed"],
        "sources": {key: value["path"] for key, value in manifest["source_datasets"].items()},
        "clients": [
            {
                "client_id": client["client_id"],
                "training_records": client["training_records"],
                "validation_records": client["validation_records"],
                "default_proportion": client["target_distribution"]["default_proportion"],
            }
            for client in manifest["clients"]
        ],
        "integrity": manifest["integrity"],
    }, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
