# Common Federated Feature Schema

## Compatibility result

**Strict common feature intersection: empty.**

The separate PDF-parameter risk models have local, stable schemas, but their input dimensions are 7, 7, 7, 8, and 10. No parameter is verified as available and semantically comparable across all five banks.

Therefore this file intentionally defines a blocked common schema rather than forcing an invalid shared input:

```json
{
  "schema_version": "pdf-common-v1-blocked",
  "features": [],
  "input_dimension": 0,
  "target": null,
  "fedavg_ready": false,
  "reason": "No non-empty strict intersection of verified PDF parameters exists across all five banks."
}
```

## Why no feature is shared

- Age is absent from the Lending Club prepared feature set.
- Income and employment fields are absent from the German and Taiwan prepared feature sets.
- Credit history and score fields are measured differently across the datasets.
- `LIMIT_BAL` is a Taiwan credit limit, not a loan amount.
- Loan tenure and installment amount are absent from multiple banks.
- `LOAN_TYPE` is not identified consistently and cannot be replaced by bank identity.

## Target compatibility

The normalized labels are technically 0/1, but the outcomes are not equivalent:

- German: historical good/bad credit class;
- Taiwan: next-month credit-card default;
- Home Credit: payment difficulty within the dataset's installment definition;
- Lending Club: fully paid versus charged off over the loan lifecycle.

The common target gate therefore also fails. A shared sigmoid output would not make these outcome definitions scientifically identical.

## Federated decision

The PDF-parameter local track is complete for supported fields, but no common neural network or FedAvg update protocol is implemented. The existing LightGBM/XGBoost benchmark models and the new bank-local PDF-track models must remain separate until a new shared data contract and shared target horizon are approved.

