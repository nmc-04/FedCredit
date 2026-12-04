# Bank Feature Availability Report

## PDF-parameter risk track

The separate risk track selects only verified parameters that are present in each authorized prepared partition. It does not modify the existing benchmark artifacts or latest-model pointers.

| Bank | Parameters used | Model feature dimension | Parameters excluded from this track |
|---|---|---:|---|
| Bank 1 | Age, employment type, employment length, credit history, existing credit accounts, loan amount, loan tenure | 7 | Income, score, debt, DTI, enquiries, prior defaults, EMI, loan type unavailable or ambiguous. |
| Bank 2 | Age, credit history (`PAY_0`, `PAY_2`-`PAY_6`) | 7 | All other parameters unavailable or ambiguous; `LIMIT_BAL` is a credit limit. |
| Bank 3 | Age, credit history (`PAY_0`, `PAY_2`-`PAY_6`) | 7 | Same source and exclusions as Bank 2. |
| Bank 4 | Age, annual income, employment length, credit score information, loan amount, monthly annuity | 8 | Employment type and loan type ambiguous; account, debt, DTI, enquiries, and prior defaults unavailable. |
| Bank 5 | Annual income, FICO range, open/total accounts, DTI, prior delinquencies, loan amount, term, installment | 10 | Age unavailable; `emp_length` and `inq_last_6mths` exist in the raw file but are not in the authorized prepared partition; ambiguous history/debt/type fields excluded. |

## Stable feature order

The generated PDF-track schemas use these fixed local orders:

- Bank 1: `age`, `employment_type`, `employment_length`, `credit_history`, `existing_credit_accounts`, `loan_amount`, `loan_tenure`
- Banks 2-3: `age`, `credit_history__PAY_0`, `credit_history__PAY_2`, `credit_history__PAY_3`, `credit_history__PAY_4`, `credit_history__PAY_5`, `credit_history__PAY_6`
- Bank 4: `age`, `annual_income`, `employment_length`, `credit_score_information__EXT_SOURCE_1`, `credit_score_information__EXT_SOURCE_2`, `credit_score_information__EXT_SOURCE_3`, `loan_amount`, `monthly_emi_installment`
- Bank 5: `annual_income`, `credit_score_information__fico_range_low`, `credit_score_information__fico_range_high`, `existing_credit_accounts__open_acc`, `existing_credit_accounts__total_acc`, `debt_to_income_ratio`, `previous_defaults_delinquencies`, `loan_amount`, `loan_tenure`, `monthly_emi_installment`

## Preprocessing controls

- Numerical missing values are imputed inside each bank's training-fitted pipeline.
- Categorical values are imputed and one-hot encoded with unknown-category handling.
- Home Credit day fields and Lending Club term/employment fields are converted deterministically.
- Validation and global holdout data are transformed with the fitted training pipeline only.
- No validation or holdout rows are resampled.
- No target or post-outcome field is selected.

## Loan-category decision

No bank receives a fabricated `LOAN_TYPE`. The available source datasets do not verify the five PDF categories of education, home, gold, personal, and vehicle loans. The Home Credit contract type and Lending Club purpose are not accepted as substitutes.

