# Common Parameter Compatibility Report

## Overall result

**Compatibility status: FAILED.**

The project is not ready to update the common neural-network input or implement FedAvg. The failure is based on two independent gates:

1. The strict common feature intersection is empty.
2. The five binary targets use different outcome concepts and horizons.

Identical numeric labels do not make the targets scientifically identical.

## Target audit

| Bank | Original target | Current mapping | Numeric result | Semantic issue |
|---|---|---|---|---|
| Bank 1 | German `kredit` | raw `0 -> 1` default; raw `1 -> 0` non-default | 0 = no default, 1 = default after normalization | Historical German creditworthiness/bad-credit class; no verified common default event or horizon with the other datasets. |
| Bank 2 | Taiwan `default payment next month` | `0 -> 0`, `1 -> 1` | 0 = no default, 1 = default | Credit-card payment default in the next month. |
| Bank 3 | Taiwan `default payment next month` | `0 -> 0`, `1 -> 1` | 0 = no default, 1 = default | Same source and definition as Bank 2. |
| Bank 4 | Home Credit `TARGET` | `0 -> 0`, `1 -> 1` | 0 = no payment difficulty, 1 = payment difficulty | Late payment beyond the dataset's specified installment threshold within its loan sample, not Taiwan's next-month event. |
| Bank 5 | Lending Club `loan_status` | `Fully Paid -> 0`, `Charged Off -> 1` | 0 = fully paid, 1 = charged off | Loan-lifecycle charge-off outcome; the observation horizon and censoring rules differ from the other datasets. |

## Compatibility gates

| Gate | Result | Evidence |
|---|---|---|
| Same feature names | Fail | Current raw/configured schemas differ; no strict common parameter survives all five banks. |
| Same feature order | Fail | Current transformed feature counts are 68, 81, 80, 38, and 81. |
| Same input dimension | Fail | Existing preprocessing artifacts produce different dimensions. |
| Same target encoding | Pass numerically only | All normalized labels use 0/1 with 1 representing the local adverse class. |
| Same target semantics | Fail | Creditworthiness class, next-month card default, payment difficulty, and charge-off are different outcomes. |
| Same model parameter structure | Fail | Banks 1-4 use LightGBM; Bank 5 uses XGBoost. Tree artifacts are not a shared tensor parameterization. |
| FedAvg readiness | Fail | No common model, update protocol, secure aggregation, or verified target/feature contract exists. |

## Required action

Stop before model implementation. The correct next step is an explicit data-governance decision:

- provide a new five-bank application-time feature contract with real source availability; and
- define one outcome event, prediction horizon, censoring rule, and label-generation procedure shared by all five banks.

Until those conditions pass, the current LightGBM and XGBoost benchmark pipelines must remain independent and must not be aggregated.
