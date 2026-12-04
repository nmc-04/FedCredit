# PDF Parameter Mapping Report

## Scope and implementation status

The uploaded PDF was treated as the authoritative list of proposed credit-risk parameters. The new implementation is isolated in `data_preparation/pdf_parameters.py` and does not replace the existing Phase 2/3 benchmark pipelines.

Mapping statuses are conservative:

- **Available**: direct documented field.
- **Equivalent**: deterministic unit or representation conversion is documented.
- **Unavailable**: no corresponding field in the configured source.
- **Ambiguous**: related field exists, but its meaning is not equivalent enough to use automatically.

## Verified parameter mappings

### Bank 1 - German Credit

| PDF parameter | Actual column | Status | Confidence | Reason |
|---|---|---|---|---|
| Age | `alter` | Available | High | Applicant age in years. |
| Employment Type | `beruf` | Available | High | Coded job category. |
| Employment Length | `beszeit` | Available | High | Coded present-employment duration. |
| Credit History | `moral` | Available | High | Coded credit-history status. |
| Existing Credit Accounts | `bishkred` | Available | High | Existing credits at the bank. |
| Loan Amount | `hoehe` | Available | High | Credit amount. |
| Loan Tenure | `laufzeit` | Available | High | Duration in months. |
| Monthly EMI/Instalment | `rate` | Ambiguous | Low | Installment-rate percentage, not EMI amount. |
| Other PDF parameters | - | Unavailable | - | No verified field in the configured source. |

### Banks 2 and 3 - Taiwan Credit

| PDF parameter | Actual column | Status | Confidence | Reason |
|---|---|---|---|---|
| Age | `AGE` | Available | High | Applicant age in years. |
| Credit History | `PAY_0`, `PAY_2`-`PAY_6` | Available | High | Monthly repayment-status history. |
| Loan Amount | `LIMIT_BAL` | Ambiguous | Low | Credit limit, not loan amount. |
| Previous Defaults/Delinquencies | `PAY_0`, `PAY_2`-`PAY_6` | Ambiguous | Low | Repayment statuses, not a prior-default count. |
| Other PDF parameters | - | Unavailable | - | No verified field in the configured source. |

### Bank 4 - Home Credit

| PDF parameter | Actual column | Status | Confidence | Reason |
|---|---|---|---|---|
| Age | `DAYS_BIRTH` | Equivalent | High | Converted from relative days to years. |
| Annual Income | `AMT_INCOME_TOTAL` | Available | High | Total income. |
| Employment Length | `DAYS_EMPLOYED` | Equivalent | High | Converted from relative days to years; sentinel values become missing. |
| Credit Score Information | `EXT_SOURCE_1`, `EXT_SOURCE_2`, `EXT_SOURCE_3` | Available | High | Normalized external scores. |
| Loan Amount | `AMT_CREDIT` | Available | High | Credit amount of the loan. |
| Monthly EMI/Instalment | `AMT_ANNUITY` | Available | High | Loan annuity. |
| Employment Type | `NAME_INCOME_TYPE` | Ambiguous | Low | Income source, not verified employment type. |
| Loan Type | `NAME_CONTRACT_TYPE` | Ambiguous | Low | Cash/revolving contract type, not the five PDF loan categories. |

### Bank 5 - Lending Club

| PDF parameter | Actual column | Status | Confidence | Reason |
|---|---|---|---|---|
| Annual Income | `annual_inc` | Available | High | Annual income. |
| Employment Length | `emp_length` | Equivalent | High | Deterministically parsed to years; not in the existing prepared benchmark partition. |
| Credit Score Information | `fico_range_low`, `fico_range_high` | Available | High | FICO score range. |
| Existing Credit Accounts | `open_acc`, `total_acc` | Available | High | Open and total account counts. |
| Debt-to-Income Ratio | `dti` | Available | High | Debt-to-income ratio. |
| Credit Enquiries | `inq_last_6mths` | Available | High | Inquiries in the prior six months; not in the existing prepared benchmark partition. |
| Previous Defaults/Delinquencies | `delinq_2yrs` | Available | High | Delinquencies in the prior two years. |
| Loan Amount | `loan_amnt` | Available | High | Listed loan amount. |
| Loan Tenure | `term` | Equivalent | High | Parsed from the reported month string. |
| Monthly EMI/Instalment | `installment` | Available | High | Monthly payment owed. |
| Credit History | `earliest_cr_line` | Ambiguous | Low | Age of credit history, not complete credit history. |
| Outstanding Debt | `revol_bal` | Ambiguous | Low | Revolving balance, not total outstanding debt. |
| Employment Type | `emp_title` | Ambiguous | Low | Free-text job title. |
| Loan Type | `purpose` | Ambiguous | Low | Loan purpose, not a verified common loan category. |

## Target handling

The module maps the targets as follows:

| Bank | Original target | Mapping |
|---|---|---|
| Bank 1 | `kredit` | `0 -> 1` default, `1 -> 0` no default |
| Bank 2 | `default payment next month` | `0 -> 0`, `1 -> 1` |
| Bank 3 | `default payment next month` | `0 -> 0`, `1 -> 1` |
| Bank 4 | `TARGET` | `0 -> 0`, `1 -> 1` |
| Bank 5 | `loan_status` | `Fully Paid -> 0`, `Charged Off -> 1`; all other statuses excluded |

The target is never included in the selected feature frame.

