# Proposed Federated Model Design

Status: proposal only  
Current FedAvg implementation: none  
Current local benchmark models changed: none

## Design decision

Do not aggregate the existing LightGBM and XGBoost artifacts. They have incompatible feature indices, tree structures, estimator parameters, and target semantics.

For a genuine federated track, use a common neural-network architecture whose parameter shapes are identical at every bank and whose input is produced from a formally versioned common feature contract.

## Recommended first common architecture

Use a small feed-forward binary classifier with no batch-dependent state:

```text
Canonical numeric features: 15
Observation masks:           15
Input dimension:             30

Linear(30, 64)
ReLU
Linear(64, 32)
ReLU
Linear(32, 1)
Sigmoid at inference
```

The 15 fields correspond to the proposed contract in `COMMON_FEATURE_SCHEMA.md`. The 15 masks make structural missingness explicit. This architecture is a proposal, not an assertion that the current benchmarks can populate the fields.

### Why this architecture

- Every client has the same input dimension.
- Every client has the same layer order and tensor shapes.
- The model can be represented as a deterministic ordered state dictionary.
- It avoids tree-structure incompatibility.
- It avoids BatchNorm running-statistics complications in federated averaging.
- It is small enough for local training and update transport.
- A sigmoid output gives a common binary probability interface once the target contract is genuinely common.

The initial version should use a fixed loss definition, fixed optimizer policy, and fixed initialization seed. Class weighting must be globally specified rather than independently chosen by each bank if the server is to interpret updates as optimizing the same objective.

## Target semantics requirement

The architecture alone does not solve label incompatibility. Before federated training, all banks must agree on:

- The underwriting event.
- The prediction horizon, such as default within 12 months.
- The observation cutoff.
- Treatment of censored or unresolved loans.
- Positive and negative label definitions.
- Evaluation population and exclusion rules.

The current German, Taiwan, Home Credit, and Lending Club targets do not satisfy this verified common contract. A shared sigmoid output would be technically compatible but scientifically ambiguous if trained directly on the current labels.

## Parameter and serialization contract

The federated model should be serialized as a versioned tensor state, not as a Joblib tree artifact:

```json
{
  "model_family": "fed-credit-mlp",
  "architecture_version": "v1",
  "input_schema_version": "credit-contract-v1",
  "parameter_order": ["layer_0.weight", "layer_0.bias", "layer_1.weight", "layer_1.bias", "output.weight", "output.bias"],
  "dtype": "float32",
  "state_sha256": "..."
}
```

The exact tensor encoding should be binary and canonical in implementation, with the JSON portion acting as a manifest. The manifest must include parameter names, shapes, dtypes, model version, round number, and schema digest.

## Local training behavior

Each bank client would:

1. Validate the received global model manifest against its local contract.
2. Transform local records into the exact canonical input order.
3. Train only on its local records.
4. Keep raw records and local validation data on-premises.
5. Produce an update containing either parameter deltas or a client model state, plus sample count and metadata.
6. Apply clipping before privacy noise or transmission.
7. Sign the update manifest and send it over authenticated transport.

The current local LightGBM/XGBoost workflows should remain available as benchmark/reference workflows. They should not be silently converted into clients for the new neural model.

## Aggregation compatibility

For client updates \(\Delta_k\) with weights based on approved sample counts \(n_k\), the basic FedAvg update would be:

```text
global_next = global_current + sum_k((n_k / sum_j(n_j)) * delta_k)
```

The server may aggregate only updates that pass:

- Model-family and architecture fingerprint checks.
- Input schema digest checks.
- Round and model-version checks.
- Parameter name, shape, dtype, and finite-value checks.
- Authentication and signature checks.
- Replay and duplicate checks.
- Clipping-bound checks.

This formula is a future design target, not an implemented capability in the current project.

## Model versioning

Every global model should have:

- `model_id`.
- `architecture_version`.
- `input_schema_version`.
- `round_id`.
- `parent_model_id`.
- Initialization/training configuration digest.
- State hash.
- Creation timestamp.

Clients should reject a model with an unknown schema or unexpected parent round. The server should reject updates whose parent model does not match the active round.

## Recommended compatibility gates

FedAvg should remain disabled until all gates pass:

1. Common target specification approved.
2. Common feature contract versioned.
3. Every participating client produces the same input dimension and schema digest.
4. Model architecture fingerprints match.
5. Serialization round-trip preserves all tensors exactly within defined numeric tolerance.
6. Aggregation unit tests pass against known tensors.
7. Client isolation and security tests pass.
8. A non-production simulation round completes end to end.

## Limitations

- A fixed common contract may reduce predictive quality relative to dataset-specific models.
- Structural missingness masks can cause the model to learn dataset identity instead of credit risk.
- Different bank populations can create client drift and unstable global metrics.
- Non-IID labels and different default horizons may make a single global model inappropriate.
- Differential privacy and secure aggregation change the effective optimization behavior and must be evaluated separately.

## Exact files proposed for implementation later

- `federated/model.py`
- `federated/serialization.py`
- `federated/contract.py`
- `federated/aggregation.py`
- `federated/rounds.py`
- `backend/service.py` for coordinator endpoints after API approval
- New `tests/federated/test_model_compatibility.py`
- New `tests/federated/test_aggregation.py`

No implementation was performed in this phase.
