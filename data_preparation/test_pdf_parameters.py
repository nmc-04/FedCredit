from __future__ import annotations

import pandas as pd
import pytest

from data_preparation.pdf_parameters import (
    ParameterValidationError,
    build_verified_feature_frame,
    normalize_target,
    trainable_parameters,
    verified_mappings,
)


@pytest.mark.parametrize("bank_id", ["bank-1", "bank-2", "bank-3", "bank-4", "bank-5"])
def test_verified_mapping_never_includes_target(bank_id: str) -> None:
    target_column = {"bank-1": "kredit", "bank-2": "default payment next month", "bank-3": "default payment next month", "bank-4": "TARGET", "bank-5": "loan_status"}[bank_id]
    for mapping in verified_mappings(bank_id).values():
        assert target_column not in mapping.source_columns
        assert "target" not in mapping.source_columns


def test_ambiguous_taiwan_limit_is_not_selected() -> None:
    frame = pd.DataFrame({"AGE": [25, 40], "LIMIT_BAL": [10000, 20000], "target": [0, 1]})
    features, metadata = build_verified_feature_frame(frame, "bank-2", ["age"])
    assert list(features.columns) == ["age"]
    assert metadata["source_columns"] == ["AGE"]


def test_missing_verified_column_fails_clearly() -> None:
    with pytest.raises(ParameterValidationError, match="missing mapped source columns"):
        build_verified_feature_frame(pd.DataFrame({"target": [0, 1]}), "bank-1", ["age"])


def test_feature_order_is_stable() -> None:
    frame = pd.DataFrame({"alter": [25, 40], "hoehe": [1000, 2000], "laufzeit": [12, 24], "target": [0, 1]})
    features, metadata = build_verified_feature_frame(frame, "bank-1", ["age", "loan_amount", "loan_tenure"])
    assert list(features.columns) == ["age", "loan_amount", "loan_tenure"]
    assert metadata["feature_order"] == ["age", "loan_amount", "loan_tenure"]


def test_target_mapping_and_unknown_status_reporting() -> None:
    frame = pd.DataFrame({"loan_status": ["Fully Paid", "Charged Off", "Current"]})
    target, report = normalize_target(frame, "bank-5")
    assert target.iloc[0] == 0
    assert target.iloc[1] == 1
    assert pd.isna(target.iloc[2])
    assert report["excluded_rows"] == 1
    assert report["excluded_values"] == ["Current"]


def test_trainable_parameters_only_use_present_source_columns() -> None:
    assert trainable_parameters("bank-5", ["annual_inc", "loan_amnt", "term", "installment"]) == ["annual_income", "loan_amount", "loan_tenure", "monthly_emi_installment"]

