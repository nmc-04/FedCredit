# Final Common Feature Schema

## Schema decision

**Schema version:** `common-parameters-v1-audit-blocked`  
**Status:** blocked; no feature is approved for federated training.

The requested strict policy is to use only parameters verified in all five bank datasets and to exclude fields whose meanings are not equivalent. Applying that policy to the actual project configuration produces an empty feature set.

```json
{
  "schema_version": "common-parameters-v1-audit-blocked",
  "features": [],
  "target": null,
  "status": "blocked",
  "reason": "No proposed parameter is verified as semantically comparable across all five configured bank pipelines."
}
```

This is an audit result, not a usable model input schema. It must not be passed to a trainer.

## Why the proposed fields cannot be finalized

| Candidate group | Evidence preventing inclusion |
|---|---|
| Age, income, employment fields | Missing from at least one configured bank; Lending Club age is absent, while Taiwan has no income or employment fields in the selected source. |
| Credit history and score | The banks expose different constructs: coded German history, Taiwan repayment statuses, Home external scores, and Lending Club FICO ranges. |
| Accounts, debt, enquiries, delinquency | Available fields differ in population, time horizon, and definition; related columns cannot be treated as equivalent without a new data dictionary. |
| Loan amount, tenure, EMI | German credit amount, Taiwan credit limit, Home credit amount, and Lending Club requested/funded amount are not the same quantity. Tenure and installment fields are missing from multiple banks. |
| `LOAN_TYPE` | No verified common source field exists. Dataset or bank identity cannot be used as a substitute. |

## Required schema properties for a future approved contract

If a new common data contract is supplied later, it must define for every canonical field:

- canonical name and version;
- source column and bank-specific data dictionary reference;
- data type, unit, and allowed range;
- categorical vocabulary and encoding;
- observation timestamp relative to the prediction point;
- missing-value policy that does not fabricate information;
- training-only imputation and scaling parameters;
- a schema digest and fixed feature order;
- a target definition and outcome horizon shared by every bank.

Bank-local adapters may transform an approved source field, but they may not infer an unavailable value or use a proxy whose meaning is materially different.

## Preprocessing rule

For any future non-empty schema, each bank must fit imputation, scaling, and categorical encoders using only its own training partition. Validation and global holdout partitions must be transformed with those fitted artifacts and must never fit or tune them. The current benchmark preprocessing artifacts must remain separate.

## Explicit exclusions

The following are not permitted as workarounds:

- filling absent income, age, tenure, EMI, or account fields with zero or a dataset mean;
- treating `LIMIT_BAL` as loan amount;
- treating `NAME_INCOME_TYPE` as employment type without an approved semantic mapping;
- treating `PAY_*` as a universal prior-default count;
- using bank ID or source dataset as `LOAN_TYPE`;
- including any target or post-outcome field;
- taking the union of all bank features and masking missing banks.

## Gate result

Because `features` is empty and the common target contract is not approved, the federated neural network input dimension cannot be set and no local federated training should begin.
