"""Dataset-to-loan-profile compatibility inspection for Phase 2.

The compatibility layer is deliberately conservative. It never creates a loan
parameter value. A profile without the authoritative parameter definitions is
reported as UNRESOLVED rather than AVAILABLE.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pandas as pd


STATUS_ORDER = ("AVAILABLE", "DERIVABLE", "MISSING_VALUES", "UNSUPPORTED", "UNRESOLVED")


def load_profiles(path: str | Path) -> dict[str, Any]:
    with Path(path).open("r", encoding="utf-8") as handle:
        return json.load(handle)


def _column_details(frame: pd.DataFrame, column: str) -> dict[str, Any]:
    if column not in frame.columns:
        return {"column": column, "present": False, "missing_count": None, "missing_rate": None}
    missing_count = int(frame[column].isna().sum())
    return {
        "column": column,
        "present": True,
        "dtype": str(frame[column].dtype),
        "missing_count": missing_count,
        "missing_rate": missing_count / len(frame) if len(frame) else 0.0,
    }


def evaluate_parameter(frame: pd.DataFrame, parameter: dict[str, Any]) -> dict[str, Any]:
    name = parameter.get("name") or parameter.get("parameter") or parameter.get("source_column") or "unnamed"
    source_column = parameter.get("source_column")
    dependencies = list(parameter.get("dependencies") or [])
    if source_column:
        details = _column_details(frame, source_column)
        if not details["present"]:
            return {"name": name, "status": "UNSUPPORTED", "reason": "Required source column is absent.", "columns": [details]}
        if details["missing_count"]:
            return {"name": name, "status": "MISSING_VALUES", "reason": "Source column exists but contains missing values.", "columns": [details]}
        return {"name": name, "status": "AVAILABLE", "reason": "Source column exists with no missing values.", "columns": [details]}

    if parameter.get("derivation"):
        dependency_details = [_column_details(frame, column) for column in dependencies]
        if all(item["present"] and item["missing_count"] == 0 for item in dependency_details):
            return {"name": name, "status": "DERIVABLE", "reason": "Declared derivation dependencies are present.", "derivation": parameter["derivation"], "columns": dependency_details}
        return {"name": name, "status": "UNSUPPORTED", "reason": "One or more derivation dependencies are absent or incomplete.", "derivation": parameter["derivation"], "columns": dependency_details}

    return {"name": name, "status": "UNSUPPORTED", "reason": "No source column or approved derivation was declared.", "columns": []}


def build_compatibility_matrix(source_csv: str | Path, profiles_path: str | Path, max_rows: int | None = None) -> dict[str, Any]:
    frame = pd.read_csv(source_csv, nrows=max_rows)
    profiles_doc = load_profiles(profiles_path)
    source_columns = list(frame.columns)
    target = None
    for candidate in ("target", "default payment next month", "TARGET", "kredit"):
        if candidate in frame.columns:
            target = candidate
            break

    loan_types = []
    for profile in profiles_doc.get("profiles", []):
        profile_status = profile.get("status", "UNRESOLVED")
        parameter_results = []
        if profile_status == "UNRESOLVED" or not profile.get("parameters"):
            overall = "UNRESOLVED"
            reason = profiles_doc.get("reason", "Authoritative loan parameter definitions are unresolved.")
        else:
            parameter_results = [evaluate_parameter(frame, item) for item in profile["parameters"]]
            statuses = {item["status"] for item in parameter_results}
            if "UNSUPPORTED" in statuses:
                overall = "UNSUPPORTED"
            elif "MISSING_VALUES" in statuses:
                overall = "MISSING_VALUES"
            elif "DERIVABLE" in statuses:
                overall = "DERIVABLE"
            else:
                overall = "AVAILABLE"
            reason = "Parameter requirements evaluated against the source dataset."
        loan_types.append({
            "loan_type": profile.get("loan_type"),
            "display_name": profile.get("display_name", profile.get("loan_type")),
            "status": overall,
            "reason": reason,
            "parameters": parameter_results,
        })

    return {
        "dataset": str(source_csv),
        "source_columns": source_columns,
        "source_row_count": int(len(frame)),
        "source_row_count_is_sampled": max_rows is not None,
        "target_column": target,
        "loan_types": loan_types,
        "status_definitions": {
            "AVAILABLE": "Required parameter is directly present with no missing values.",
            "DERIVABLE": "Required parameter has an approved derivation from present dependencies.",
            "MISSING_VALUES": "Required source exists but contains missing values.",
            "UNSUPPORTED": "The dataset lacks the required source or approved derivation.",
            "UNRESOLVED": "The authoritative parameter definition is not available, so no compatibility claim is made.",
        },
        "source_document": profiles_doc.get("source_document"),
        "profile_document_status": profiles_doc.get("status"),
        "profile_document_reason": profiles_doc.get("reason"),
    }
