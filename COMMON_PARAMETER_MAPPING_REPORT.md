# Common Parameter Mapping Report

## Audit status

**Status: completed - implementation blocked.**

This report audits the 15 proposed common parameters from `params (1).pdf` against the actual five-bank source configurations and raw dataset headers. It does not modify datasets, preprocessing artifacts, benchmark models, APIs, or frontend components.

The project currently assigns:

| Bank | Source dataset | Current local model | Current transformed inputs |
|---|---|---|---:|
| Bank 1 | German Credit | LightGBM | 68 |
| Bank 2 | Taiwan Credit | LightGBM | 81 |
| Bank 3 | Taiwan Credit | LightGBM | 80 |
| Bank 4 | Home Credit | LightGBM | 38 |
| Bank 5 | Lending Club | XGBoost with categorical-aware SMOTE | 81 |

Banks 2 and 3 are different partitions of the same Taiwan source dataset. The current local pipelines intentionally retain their own feature schemas.

## Parameter audit

`Absent` means the field is not present in the configured source feature set. `Related` means a field exists but its meaning, unit, time horizon, or granularity is not equivalent enough for the strict common contract.

| Proposed parameter | Bank 1 - German | Bank 2 - Taiwan | Bank 3 - Taiwan | Bank 4 - Home Credit | Bank 5 - Lending Club | Result |
|---|---|---|---|---|---|---|
| Age | `alter` - age in years | `AGE` - age in years | `AGE` - age in years | `DAYS_BIRTH` - relative days; derivable to age | Absent from configured source features | Exclude: absent in Bank 5 |
| Annual Income | Absent | Absent | Absent | `AMT_INCOME_TOTAL` | `annual_inc` exists in raw data but is not in the configured Bank 5 feature list | Exclude: absent from Banks 1-3 configured features |
| Employment Type | `beruf` - coded occupation/employment category | Absent | Absent | `NAME_INCOME_TYPE` - income-source category | `emp_title` is raw free text and excluded | Exclude: absent from Banks 2-3 and not equivalent |
| Employment Length | `beszeit` - coded employment-duration category | Absent | Absent | `DAYS_EMPLOYED` - days before application | `emp_length` exists in raw data but is not in the configured feature list | Exclude: absent from Banks 2-3 |
| Credit History | German coded credit-history fields, including `moral`/`bishkred` concepts | `PAY_0`-`PAY_6` - repayment-status history | `PAY_0`-`PAY_6` - repayment-status history | No direct credit-history field in configured features | `earliest_cr_line` is a credit-history date but is not configured | Exclude: measurements are not equivalent |
| Credit Score Information | Absent | Absent | Absent | `EXT_SOURCE_1`-`EXT_SOURCE_3` - normalized external scores | `fico_range_low`/`fico_range_high` - FICO ranges | Exclude: absent from Banks 1-3 and different score systems |
| Existing Credit Accounts | `bishkred` is an ordinal credit-account concept | Absent | Absent | Absent from configured features | `open_acc`/`total_acc` are available in raw data but not configured | Exclude: absent from Banks 2 and 4 configured features |
| Outstanding Debt | Absent as a direct field | `BILL_AMT1`-`BILL_AMT6` are billing amounts, not a common debt balance | Same Taiwan billing amounts | Absent from configured features | `revol_bal` is a revolving balance, not a common total debt measure | Exclude: no equivalent five-bank field |
| Debt-to-Income Ratio | Absent | Absent | Absent | Absent from configured features | `dti` | Exclude: only Bank 5 has the configured field |
| Credit Enquiries | Absent | Absent | Absent | Raw bureau-enquiry columns exist but are not configured | `inq_last_6mths` exists in raw data but is not configured | Exclude: not available in all configured pipelines |
| Previous Defaults/Delinquencies | No verified equivalent configured field | Repayment status is not a common prior-default count | Same Taiwan repayment status | Social-circle delinquency fields are not applicant prior-default history | `delinq_2yrs` | Exclude: different definitions and observation units |
| Loan Amount | `hoehe` - credit amount | `LIMIT_BAL` - credit limit, not loan amount | `LIMIT_BAL` - credit limit, not loan amount | `AMT_CREDIT` - credit amount | `loan_amnt`/`funded_amnt` - requested/funded amount | Exclude: Taiwan is a limit, not a loan amount |
| Loan Tenure | `laufzeit` - duration | Absent | Absent | Absent from configured features | `term` | Exclude: absent from Banks 2-4 |
| Monthly EMI/Instalment | `rate` is an installment-rate category, not an EMI amount | Absent | Absent | `AMT_ANNUITY` - loan annuity | `installment` - scheduled installment | Exclude: absent from Banks 2-3 and German meaning differs |
| `LOAN_TYPE` | No explicit loan-type field | No explicit loan-type field | No explicit loan-type field | `NAME_CONTRACT_TYPE` is cash/revolving, not the proposed five loan categories | `purpose` is a loan purpose, not a verified common loan-type field | Exclude: bank identity cannot substitute for `LOAN_TYPE` |

## Strict intersection

The verified strict common-parameter intersection is:

```text
EMPTY
```

No proposed parameter is simultaneously present in all five configured pipelines with an equivalent definition, unit, and prediction-time meaning.

## Leakage review

The target columns are excluded by the current preparation pipeline. However, several raw fields must not be repurposed casually:

- Taiwan's `default payment next month` is the target, not a feature.
- Home Credit's `TARGET` is the target, not a feature.
- Lending Club outcome and post-origination repayment fields must not enter an application-time feature contract.
- Any payment, recovery, charge-off, settlement, or post-loan field must be rejected unless its observation time is explicitly before the prediction point.

## Decision

Do not create a common federated training matrix from the current five datasets. The existing local benchmark pipelines remain unchanged. A future implementation needs either a new shared data contract with genuinely available fields or an approved reduction to a smaller set of sources; it must not fill the empty intersection with fabricated values or bank identity.
