"""Authoritative PDF-parameter mappings for the separate risk-model track.

This module deliberately does not alter the existing Phase 2/3 benchmark
pipelines. It exposes conservative, auditable mappings for the parameters in
the supplied PDF and rejects ambiguous proxies instead of silently selecting
them.
"""

from __future__ import annotations

from dataclasses import dataclass
import hashlib
import json
import re
from typing import Any, Literal

import pandas as pd


MappingStatus = Literal["Available", "Equivalent", "Unavailable", "Ambiguous"]

PDF_PARAMETERS: tuple[str, ...] = (
    "age",
    "annual_income",
    "employment_type",
    "employment_length",
    "credit_history",
    "credit_score_information",
    "existing_credit_accounts",
    "outstanding_debt",
    "debt_to_income_ratio",
    "credit_enquiries",
    "previous_defaults_delinquencies",
    "loan_amount",
    "loan_tenure",
    "monthly_emi_installment",
    "loan_type",
)


@dataclass(frozen=True)
class ParameterMapping:
    parameter: str
    source_columns: tuple[str, ...]
    status: MappingStatus
    confidence: str
    reason: str
    units: str
    categorical: bool = False
    transform: str = "none"

@dataclass(frozen=True)
class TargetSpec:
    source_column: str
    mapping: dict[str, int]
    allowed_values: tuple[str, ...] | None
    reason: str

def _m(
    parameter: str,
    *columns: str,
    status: MappingStatus,
    confidence: str,
    reason: str,
    units: str,
    categorical: bool = False,
    transform: str = "none",
) -> ParameterMapping:
    return ParameterMapping(parameter, tuple(columns), status, confidence, reason, units, categorical, transform)


_UNAVAILABLE_REASON = "No verified corresponding field exists in the configured source."


def _bank_map() -> dict[str, ParameterMapping]:
    return {
        parameter: _m(
            parameter,
            status="Unavailable",
            confidence="none",
            reason=_UNAVAILABLE_REASON,
            units="not applicable",
        )
        for parameter in PDF_PARAMETERS
    }


def _german_map() -> dict[str, ParameterMapping]:
    result = _bank_map()
    result.update(
        {
            "age": _m("age", "alter", status="Available", confidence="high", reason="German Credit defines alter as applicant age.", units="years"),
            "employment_type": _m("employment_type", "beruf", status="Available", confidence="high", reason="German Credit defines beruf as a coded job category.", units="coded category", categorical=True),
            "employment_length": _m("employment_length", "beszeit", status="Available", confidence="high", reason="German Credit defines beszeit as present employment duration category.", units="coded duration category", categorical=True),
            "credit_history": _m("credit_history", "moral", status="Available", confidence="high", reason="German Credit defines moral as credit-history status.", units="coded category", categorical=True),
            "existing_credit_accounts": _m("existing_credit_accounts", "bishkred", status="Available", confidence="high", reason="German Credit defines bishkred as the number of existing credits at the bank.", units="coded count category", categorical=True),
            "loan_amount": _m("loan_amount", "hoehe", status="Available", confidence="high", reason="German Credit defines hoehe as credit amount.", units="dataset currency units"),
            "loan_tenure": _m("loan_tenure", "laufzeit", status="Available", confidence="high", reason="German Credit defines laufzeit as duration in months.", units="months"),
            "monthly_emi_installment": _m("monthly_emi_installment", "rate", status="Ambiguous", confidence="low", reason="rate is an installment-rate percentage, not a monthly EMI amount.", units="percentage"),
        }
    )
    return result


def _taiwan_map() -> dict[str, ParameterMapping]:
    result = _bank_map()
    result.update(
        {
            "age": _m("age", "AGE", status="Available", confidence="high", reason="Taiwan Credit defines AGE as applicant age.", units="years"),
            "credit_history": _m(
                "credit_history",
                "PAY_0",
                "PAY_2",
                "PAY_3",
                "PAY_4",
                "PAY_5",
                "PAY_6",
                status="Available",
                confidence="high",
                reason="PAY fields record repayment status over the reported credit-card history months.",
                units="coded monthly repayment-status categories",
                categorical=True,
            ),
            "loan_amount": _m("loan_amount", "LIMIT_BAL", status="Ambiguous", confidence="low", reason="LIMIT_BAL is a credit limit, not a requested or funded loan amount.", units="credit-limit currency units"),
            "previous_defaults_delinquencies": _m("previous_defaults_delinquencies", "PAY_0", "PAY_2", "PAY_3", "PAY_4", "PAY_5", "PAY_6", status="Ambiguous", confidence="low", reason="PAY fields are repayment statuses, not a verified prior-default count.", units="coded repayment-status categories", categorical=True),
        }
    )
    return result


def _home_map() -> dict[str, ParameterMapping]:
    result = _bank_map()
    result.update(
        {
            "age": _m("age", "DAYS_BIRTH", status="Equivalent", confidence="high", reason="Home Credit provides age in days relative to application; deterministic conversion to years is available.", units="years after conversion", transform="days_to_years"),
            "annual_income": _m("annual_income", "AMT_INCOME_TOTAL", status="Available", confidence="high", reason="Home Credit defines AMT_INCOME_TOTAL as total income.", units="dataset currency units"),
            "employment_length": _m("employment_length", "DAYS_EMPLOYED", status="Equivalent", confidence="high", reason="Home Credit provides days before application that current employment started; deterministic conversion to years is available.", units="years after conversion", transform="days_to_years"),
            "employment_type": _m("employment_type", "NAME_INCOME_TYPE", status="Ambiguous", confidence="low", reason="NAME_INCOME_TYPE is an income-source category, not a verified employment-type field.", units="category", categorical=True),
            "credit_score_information": _m("credit_score_information", "EXT_SOURCE_1", "EXT_SOURCE_2", "EXT_SOURCE_3", status="Available", confidence="high", reason="Home Credit documents these as normalized external scores.", units="normalized score"),
            "loan_amount": _m("loan_amount", "AMT_CREDIT", status="Available", confidence="high", reason="Home Credit defines AMT_CREDIT as the credit amount of the loan.", units="dataset currency units"),
            "monthly_emi_installment": _m("monthly_emi_installment", "AMT_ANNUITY", status="Available", confidence="high", reason="Home Credit defines AMT_ANNUITY as the loan annuity.", units="dataset currency units"),
            "loan_type": _m("loan_type", "NAME_CONTRACT_TYPE", status="Ambiguous", confidence="low", reason="Cash/revolving contract type is not a verified education/home/gold/personal/vehicle loan category.", units="category", categorical=True),
        }
    )
    return result


def _lending_club_map() -> dict[str, ParameterMapping]:
    result = _bank_map()
    result.update(
        {
            "annual_income": _m("annual_income", "annual_inc", status="Available", confidence="high", reason="Lending Club defines annual_inc as annual income.", units="dataset currency units"),
            "employment_length": _m("employment_length", "emp_length", status="Equivalent", confidence="high", reason="Lending Club reports employment duration categories that can be deterministically parsed to years.", units="years after parsing", transform="employment_length_years"),
            "credit_history": _m("credit_history", "earliest_cr_line", status="Ambiguous", confidence="low", reason="Earliest credit-line date is an age-of-history signal, not a complete credit-history measure.", units="date"),
            "credit_score_information": _m("credit_score_information", "fico_range_low", "fico_range_high", status="Available", confidence="high", reason="Lending Club reports FICO score ranges.", units="score points"),
            "existing_credit_accounts": _m("existing_credit_accounts", "open_acc", "total_acc", status="Available", confidence="high", reason="Lending Club reports open and total account counts.", units="counts"),
            "outstanding_debt": _m("outstanding_debt", "revol_bal", status="Ambiguous", confidence="low", reason="revol_bal is revolving balance, not a verified total outstanding debt measure.", units="dataset currency units"),
            "debt_to_income_ratio": _m("debt_to_income_ratio", "dti", status="Available", confidence="high", reason="Lending Club defines dti as debt-to-income ratio.", units="ratio/percentage as supplied"),
            "credit_enquiries": _m("credit_enquiries", "inq_last_6mths", status="Available", confidence="high", reason="Lending Club reports inquiries in the last six months.", units="count"),
            "previous_defaults_delinquencies": _m("previous_defaults_delinquencies", "delinq_2yrs", status="Available", confidence="high", reason="Lending Club reports delinquencies in the prior two years.", units="count"),
            "loan_amount": _m("loan_amount", "loan_amnt", status="Available", confidence="high", reason="Lending Club defines loan_amnt as the listed loan amount.", units="dataset currency units"),
            "loan_tenure": _m("loan_tenure", "term", status="Equivalent", confidence="high", reason="Lending Club reports the loan term in months and can be parsed deterministically.", units="months after parsing", transform="term_months"),
            "monthly_emi_installment": _m("monthly_emi_installment", "installment", status="Available", confidence="high", reason="Lending Club reports the monthly payment owed by the borrower.", units="dataset currency units"),
            "employment_type": _m("employment_type", "emp_title", status="Ambiguous", confidence="low", reason="emp_title is free-text job title and is not a stable employment-type vocabulary.", units="free text"),
            "loan_type": _m("loan_type", "purpose", status="Ambiguous", confidence="low", reason="purpose describes loan purpose, not a verified common loan-category field.", units="category", categorical=True),
        }
    )
    return result


BANK_PARAMETER_MAPPINGS: dict[str, dict[str, ParameterMapping]] = {
    "bank-1": _german_map(),
    "bank-2": _taiwan_map(),
    "bank-3": _taiwan_map(),
    "bank-4": _home_map(),
    "bank-5": _lending_club_map(),
}

TARGET_SPECS: dict[str, TargetSpec] = {
    "bank-1": TargetSpec("kredit", {"0": 1, "1": 0}, None, "German bad-credit code is inverted into 1=default and 0=no default."),
    "bank-2": TargetSpec("default payment next month", {"0": 0, "1": 1}, None, "Taiwan next-month default target is already 0/1."),
    "bank-3": TargetSpec("default payment next month", {"0": 0, "1": 1}, None, "Taiwan next-month default target is already 0/1."),
    "bank-4": TargetSpec("TARGET", {"0": 0, "1": 1}, None, "Home Credit payment-difficulty target is already 0/1."),
    "bank-5": TargetSpec("loan_status", {"Fully Paid": 0, "Charged Off": 1}, ("Fully Paid", "Charged Off"), "Only fully paid and charged-off outcomes are unambiguous for this binary mapping; other statuses are excluded."),
}


class ParameterValidationError(ValueError):
    """Raised when a PDF-parameter mapping cannot be applied safely."""


def _require_bank(bank_id: str) -> None:
    if bank_id not in BANK_PARAMETER_MAPPINGS:
        raise ParameterValidationError(f"Unknown bank id: {bank_id}")


def verified_mappings(bank_id: str) -> dict[str, ParameterMapping]:
    _require_bank(bank_id)
    return {name: item for name, item in BANK_PARAMETER_MAPPINGS[bank_id].items() if item.status in {"Available", "Equivalent"}}


def trainable_parameters(bank_id: str, columns: list[str] | tuple[str, ...]) -> list[str]:
    available = set(columns)
    return [
        name
        for name, mapping in verified_mappings(bank_id).items()
        if set(mapping.source_columns).issubset(available)
    ]


def _transform_series(series: pd.Series, transform: str) -> pd.Series:
    if transform == "none":
        return series
    if transform == "days_to_years":
        numeric = pd.to_numeric(series, errors="coerce")
        numeric = numeric.mask(numeric.abs() >= 365243)
        return numeric.abs() / 365.25
    if transform == "term_months":
        return pd.to_numeric(series.astype("string").str.extract(r"(\d+)", expand=False), errors="coerce")
    if transform == "employment_length_years":
        text = series.astype("string").str.strip().str.lower()
        result = pd.Series(float("nan"), index=series.index, dtype="float64")
        result.loc[text.str.match(r"^10\+ years$")] = 10.0
        result.loc[text.str.match(r"^< 1 year$")] = 0.5
        match = text.str.extract(r"^(\d+) years?$", expand=False)
        result.loc[match.notna()] = pd.to_numeric(match[match.notna()], errors="coerce")
        return result
    raise ParameterValidationError(f"Unsupported parameter transform: {transform}")


def build_verified_feature_frame(
    frame: pd.DataFrame,
    bank_id: str,
    parameter_names: list[str] | tuple[str, ...] | None = None,
) -> tuple[pd.DataFrame, dict[str, Any]]:
    """Build stable, leakage-free features from only verified PDF mappings."""
    _require_bank(bank_id)
    names = list(parameter_names) if parameter_names is not None else list(verified_mappings(bank_id))
    mappings = verified_mappings(bank_id)
    result: dict[str, pd.Series] = {}
    used_sources: list[str] = []
    for name in names:
        if name not in mappings:
            raise ParameterValidationError(f"Parameter '{name}' is not verified for {bank_id}")
        mapping = mappings[name]
        missing = [column for column in mapping.source_columns if column not in frame.columns]
        if missing:
            raise ParameterValidationError(f"{bank_id} is missing mapped source columns for {name}: {missing}")
        used_sources.extend(mapping.source_columns)
        if len(mapping.source_columns) == 1:
            result[name] = _transform_series(frame[mapping.source_columns[0]], mapping.transform)
        else:
            for source in mapping.source_columns:
                result[f"{name}__{source}"] = _transform_series(frame[source], mapping.transform)
    features = pd.DataFrame(result, index=frame.index)
    target_columns = {TARGET_SPECS[bank_id].source_column, "target"}
    if target_columns.intersection(features.columns) or target_columns.intersection(used_sources):
        raise ParameterValidationError(f"Target leakage detected in {bank_id} PDF feature selection")
    metadata = {
        "bank_id": bank_id,
        "parameter_order": names,
        "feature_order": list(features.columns),
        "source_columns": used_sources,
        "feature_count": len(features.columns),
        "schema_sha256": hashlib.sha256(json.dumps(list(features.columns), separators=(",", ":")).encode()).hexdigest(),
    }
    return features, metadata


def normalize_target(frame: pd.DataFrame, bank_id: str) -> tuple[pd.Series, dict[str, Any]]:
    """Normalize a raw or prepared target and report excluded ambiguous rows."""
    _require_bank(bank_id)
    spec = TARGET_SPECS[bank_id]
    if "target" in frame.columns:
        values = pd.to_numeric(frame["target"], errors="coerce")
        invalid = values.isna() | ~values.isin([0, 1])
        if invalid.any():
            raise ParameterValidationError(f"Prepared target contains invalid labels for {bank_id}")
        return values.astype(int), {"source_column": "target", "mapping": {"0": 0, "1": 1}, "excluded_rows": 0, "reason": "Prepared partition already contains the normalized target."}
    if spec.source_column not in frame.columns:
        raise ParameterValidationError(f"Target column '{spec.source_column}' is missing for {bank_id}")
    raw = frame[spec.source_column].astype("string").str.strip()
    mapped = raw.map(spec.mapping)
    invalid = mapped.isna()
    if spec.allowed_values is not None:
        invalid = invalid | ~raw.isin(spec.allowed_values)
    result = mapped.where(~invalid).astype("Int64")
    return result, {"source_column": spec.source_column, "mapping": spec.mapping, "excluded_rows": int(invalid.sum()), "excluded_values": sorted({str(value) for value in raw[invalid].dropna().unique()}), "reason": spec.reason}


def validate_no_target_leakage(features: pd.DataFrame, bank_id: str) -> None:
    _require_bank(bank_id)
    forbidden = {TARGET_SPECS[bank_id].source_column, "target"}
    leaked = forbidden.intersection(features.columns)
    if leaked:
        raise ParameterValidationError(f"Target columns entered the feature frame for {bank_id}: {sorted(leaked)}")

