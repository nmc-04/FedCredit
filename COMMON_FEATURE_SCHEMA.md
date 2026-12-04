# Proposed Common Federated Feature Schema

Status: proposal only  
Phase: read-only architecture audit  
Current pipelines changed: none

## Important limitation

The current five benchmark datasets do not provide a scientifically safe, fully observed common feature matrix. The concepts below are candidates for a new prospective bank data contract; they are not instructions to fabricate or backfill values in the existing benchmark artifacts.

The current local feature schemas must remain unchanged.

## Current concept comparison

| Financial concept | German | Taiwan | Home Credit | Lending Club | Compatibility assessment |
|---|---|---|---|---|---|
| Credit amount/exposure | `hoehe` | `LIMIT_BAL` | `AMT_CREDIT` | `loan_amnt`, `funded_amnt` | Broadly related, but amount, limit, and funded principal are not identical. Needs a strict contract. |
| Age | `alter` | `AGE` | `DAYS_BIRTH` derivation | Not present in selected Bank 5 features | Not common across all five. |
| Annual income | Not present | Not present | `AMT_INCOME_TOTAL` | `annual_inc` | Only two datasets currently expose it. |
| Monthly payment | Not present | Not present | `AMT_ANNUITY` | `installment` | Not common across all five. |
| Interest rate | Not present | Not present | Not present | `int_rate` | Lending Club-specific in the current schemas. |
| Debt-to-income | Not present | Not present | Not selected | `dti` | Lending Club-specific in the current schemas. |
| Credit score | Not present | Not present | Not selected | `fico_range_low/high` | Lending Club-specific in the current schemas. |
| Delinquency/payment behavior | German categorical history fields | `PAY_0`–`PAY_6` | Not selected | `delinq_2yrs` | Related risk signals, but measurement and time horizon differ. |
| Revolving utilization/balance | Not present | Bill/payment histories | Not selected | `revol_bal`, `revol_util` | Not common across all five. |
| Account counts | Not present | Bill/payment histories | Not selected | `open_acc`, `total_acc`, `mort_acc` | Not common across all five. |
| Demographic/categorical fields | German categorical benchmark codes | `SEX`, `EDUCATION`, `MARRIAGE` | application demographics | loan/product categories | Category vocabularies and meanings are not shared. |

## Proposed prospective contract

For a genuine future federated deployment, each bank should produce the same canonical underwriting record before local training. A proposed first contract is numeric and explicit about observation:

1. `credit_amount`
2. `annual_income`
3. `monthly_payment`
4. `interest_rate`
5. `debt_to_income`
6. `age_years`
7. `credit_score`
8. `delinquency_count_24m`
9. `revolving_balance`
10. `revolving_utilization`
11. `open_account_count`
12. `total_account_count`
13. `public_record_count`
14. `mortgage_account_count`
15. `dependents_count`

Each field should have a corresponding `is_observed` mask. The canonical contract must also define:

- Unit and currency.
- Observation timestamp and allowed lookback window.
- Whether the field is known at underwriting time.
- Allowed range and missing-value policy.
- Numeric scaling/version.
- Whether the value is customer-provided, bureau-derived, or institution-derived.
- A schema version and field-order digest.

This is a new data contract. Current benchmark columns must not be silently renamed into these fields unless a data dictionary proves semantic equivalence.

## Missing-feature handling

For a prospective common contract:

- Missingness must be represented explicitly by a mask.
- A missing value must not be confused with a valid zero.
- Numeric imputation, if used, must be fit on local training data under a fixed contract and must preserve the mask.
- A structural absence in a benchmark dataset must not be converted into a fabricated financial value.
- A bank that cannot supply a required field should be rejected from that common-model round or use an explicitly approved masked-input model policy.

For the current five benchmarks, the safest policy is not to create a common federated training matrix. Keep the benchmark models local until a data dictionary and common target are available.

## Shared, dataset-specific, and unsafe-to-align fields

### Potentially shared after formal definition

- Credit exposure amount.
- Applicant age.
- Income.
- Payment obligation.
- Delinquency count.
- Account counts.

These are concepts, not current verified column mappings.

### Dataset-specific in the current project

- German benchmark categorical credit-history codes.
- Taiwan six-period bill and payment histories.
- Home Credit external-source scores and application-specific fields.
- Lending Club grade/sub-grade, loan purpose, FICO range, and revolving fields.

### Not safe to align without additional evidence

- German `kredit` values with Taiwan next-month default.
- Taiwan `LIMIT_BAL` with a Lending Club funded principal.
- Home Credit `EXT_SOURCE_*` with a bureau credit score.
- Lending Club `grade`/`sub_grade` with German or Taiwan risk categories.
- Any dataset-specific categorical code based only on matching numeric values.

## Scientific appropriateness

The proposed schema is scientifically appropriate only for a new common data collection contract with a common underwriting event and observation window. It is not scientifically appropriate to force the existing four benchmark sources into that schema by zero-filling absent columns or averaging unrelated proxy fields.

The current project should therefore maintain two explicitly separate tracks:

1. **Benchmark track:** existing local pipelines and reports for dataset-specific comparison.
2. **Federated track:** new data-contract-compliant records and a common model once target semantics and field availability are standardized.

## Proposed future files

- `federated/contract.py` — canonical field names, units, masks, ranges, and schema digest.
- `federated/adapters.py` — bank-local validation/adaptation only where semantic mappings are approved.
- `federated/contract_schema.json` — versioned machine-readable contract.
- `tests/federated/test_contract.py` — contract and leakage checks.

No such files were created in this read-only phase.
