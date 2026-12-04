# Proposed Federated Learning Test Plan

Status: test design only  
Current federated implementation: none  
Changes made in this phase: none

## Test boundaries

The existing tests validate local preprocessing, local training, job state transitions, bank scoping, artifact verification, SMOTE, and the frontend build. They do not validate a federated model, update exchange, aggregation, synchronization, secure aggregation, or differential privacy.

The future test suite must keep the existing Bank 1–5 local tests and add a separate federated test namespace. It must not rewrite local benchmark tests to make a federated design appear compatible.

## 1. Model architecture compatibility

### Unit tests

- Construct the common model and assert a stable architecture fingerprint.
- Assert every layer has the expected parameter name, shape, dtype, and order.
- Reject an update from a different architecture version.
- Reject a model with a changed activation, hidden width, output dimension, or parameter order.
- Assert the output is one binary probability for the approved target contract.

### Property tests

- Generate random valid state dictionaries and verify shape validation.
- Mutate one tensor name, shape, dtype, or rank at a time and assert rejection.
- Verify deterministic model initialization for the approved seed.

## 2. Feature-schema compatibility

- Assert the canonical field order is stable.
- Assert the schema version and digest are required.
- Reject missing required fields unless the approved mask policy allows them.
- Reject unknown fields when strict mode is enabled.
- Assert units, ranges, timestamp cutoffs, and missingness masks are validated.
- Assert no target, post-outcome, identifier, or future-information field can enter the feature vector.
- Verify local adapters produce the exact common input dimension and digest.
- Test that a bank cannot use another bank's private schema as a substitute.

## 3. Model serialization

- Serialize and deserialize the common tensor state.
- Assert parameter order, shape, dtype, and values survive the round trip within a defined tolerance.
- Assert the state hash changes when any tensor changes.
- Reject truncated, malformed, or extra-parameter payloads.
- Bind the serialized state to architecture version, schema version, model ID, and round ID.
- Keep Joblib tests for existing local benchmark models separate from federated tensor serialization tests.

## 4. Aggregation correctness

- Test weighted FedAvg against hand-calculated small tensors.
- Test equal-weight and unequal-weight cases.
- Test that sample-count weights sum to one and reject invalid weights.
- Reject updates with NaN, infinity, wrong shape, wrong dtype, wrong model ID, wrong schema digest, or wrong round ID.
- Test clipping before aggregation.
- Test minimum-participant and quorum behavior.
- Test dropout behavior under the secure-aggregation protocol.
- Test deterministic aggregation for the same ordered inputs.
- Test that rejected updates do not affect the global state.

## 5. Client isolation

- Bank A cannot read Bank B's jobs, reports, schemas, updates, or private validation results.
- Bank A cannot submit an update under Bank B's authenticated identity.
- A client cannot request a model for an unauthorized round or schema.
- Coordinator responses do not contain raw customer rows.
- Cross-bank storage paths and object keys are scoped by authenticated identity.
- Failed authorization attempts create audit events without exposing private details.

## 6. Training-round lifecycle

Test the state machine:

```text
created
→ initialized
→ distributed
→ collecting
→ validated
→ aggregating
→ completed
```

Also test:

- Invalid transitions are rejected.
- Duplicate client submissions are rejected or idempotently handled.
- Round timeout and quorum failure are explicit terminal states.
- A server restart resumes or safely interrupts a round.
- The next round references the previous global model ID.
- Partial aggregation never becomes the active global model.
- Failed rounds do not overwrite the last verified global model.

## 7. Global-model synchronization

- A client accepts only the expected model ID, architecture version, schema version, and round.
- A client rejects stale or future models.
- A downloaded model hash is verified before activation.
- Activation is atomic from the client’s perspective.
- A client can roll back to its last verified local copy.
- Synchronization status is backed by backend evidence, not frontend simulation.

## 8. Security validation

- Invalid client certificates or credentials are rejected.
- Authorization is evaluated from authenticated identity, not caller-selected bank headers.
- Expired signatures, invalid signatures, altered payloads, and mismatched hashes are rejected.
- Replayed nonce/round/model combinations are rejected.
- Payload size, rate, and timeout limits are enforced.
- Secure-aggregation threshold failure does not reveal individual updates.
- Differential-privacy accounting matches the configured mechanism and ledger.
- Audit events are append-only and tamper-evident.

## 9. Integration and simulation tests

Before any real deployment:

1. Use five synthetic clients generated from the common contract.
2. Run at least two local rounds.
3. Assert all clients produce compatible updates.
4. Assert the server creates one verified global state per completed round.
5. Assert one client can drop out without violating the privacy threshold policy.
6. Assert all round and security events are recorded.
7. Compare centralized and federated smoke-test behavior without treating the result as production evidence.

## 10. Regression tests

Every federated change should rerun:

- Existing Phase 2 and Phase 3 Python tests.
- Bank-scope tests.
- Artifact hash verification tests.
- Frontend production build.
- API contract tests.
- New federated compatibility and security suites.

Existing Bank 1–5 local artifacts and reports must remain byte-for-byte unchanged unless a separately approved migration is being tested.

## Proposed future test files

- `tests/federated/test_contract.py`
- `tests/federated/test_model_compatibility.py`
- `tests/federated/test_serialization.py`
- `tests/federated/test_aggregation.py`
- `tests/federated/test_round_lifecycle.py`
- `tests/federated/test_client_isolation.py`
- `tests/federated/test_synchronization.py`
- `tests/federated/test_security.py`
- `tests/federated/test_end_to_end_round.py`

No tests were added in this read-only phase.
