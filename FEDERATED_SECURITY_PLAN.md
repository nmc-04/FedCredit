# Proposed Federated Security Plan

Status: recommendation only  
Current security implementation: demo bank scoping, artifact hashing, and local validation only  
Changes made in this phase: none

## Security control separation

These controls solve different problems and must not be treated as interchangeable:

| Control | Primary purpose | Proposed mechanism |
|---|---|---|
| Client authentication | Prove which bank is connecting | Mutual TLS client certificates or short-lived signed client credentials |
| Authorization | Limit actions to assigned bank/round | Server-side bank identity and policy checks |
| Encrypted transport | Protect data in transit | TLS 1.3 with certificate validation |
| Update integrity | Detect alteration | Digital signatures and canonical update hashes |
| Secure aggregation | Hide an individual update from the coordinator | Threshold secure aggregation protocol or trusted execution design |
| Differential privacy | Limit information leakage from the aggregate/model | Per-client clipping, calibrated noise, and privacy accounting |
| Replay protection | Reject stale/duplicate updates | Round ID, parent model ID, nonce, expiry, and one-use update ID |
| Auditability | Provide tamper-evident event history | Append-only signed events in immutable/WORM storage |

## Authenticated bank clients

The current `X-Role` and `X-Bank-Id` headers are not authentication. A production client should use one of:

1. Mutual TLS with one certificate per bank client, backed by a managed private CA; or
2. Short-lived OAuth2 client credentials with private-key signing and a server-side bank identity mapping.

Recommended baseline: mTLS for bank-to-coordinator service communication, with short-lived signed job tokens for individual round actions. Secrets and private keys must be stored in a managed key vault/HSM-backed service, not source files or frontend code.

Authorization should be evaluated from authenticated identity, not from a header chosen by the caller. Policies should cover bank ID, model ID, round ID, allowed datasets/contracts, and allowed operations.

## Transport and update protection

- Require TLS for every coordinator/client connection.
- Reject invalid, expired, revoked, or hostname-mismatched certificates.
- Use request bodies with canonical serialization before hashing/signing.
- Sign the update manifest and bind it to the parent model hash and round ID.
- Use bounded payload sizes and rate limits.
- Do not send raw customer records or per-record predictions to the coordinator.

## Secure aggregation

The coordinator should receive masked client updates that cannot be individually reconstructed under the agreed threat model. A threshold protocol should define:

- Minimum participating clients.
- Dropout recovery.
- Coordinator visibility guarantees.
- Key setup and rotation.
- What metadata remains visible, including sample counts and timing.
- Failure behavior when the threshold is not met.

Secure aggregation does not provide differential privacy and does not validate whether an update is useful or malicious; those controls are separate.

## Differential privacy

Recommended sequence:

1. Client computes a model delta locally.
2. Client clips the delta to a documented L2 norm.
3. Client applies calibrated noise according to the approved privacy accountant.
4. Client sends only the protected update through the secure aggregation protocol.
5. Coordinator records epsilon/delta consumption per approved privacy ledger.

The project must define the threat model, sampling assumptions, composition accountant, clipping norm, noise mechanism, and privacy budget before claiming differential privacy. A display-only epsilon value is not a privacy implementation.

## Update validation

Before aggregation, the coordinator should validate:

- Authenticated bank identity.
- Expected model and schema fingerprints.
- Exact tensor names, shapes, dtypes, and finite values.
- Norm and size bounds.
- Round and parent-model binding.
- Nonce, timestamp, expiry, and replay status.
- Signature and content hash.
- Client participation policy.

Validation can reject malformed or unauthorized updates, but it cannot prove that a model update is statistically benign. Robust aggregation or anomaly detection requires a separate design and evaluation.

## Version control and rollback

Persist an immutable record for every model and round:

- Model ID and parent ID.
- Architecture and input schema versions.
- Round state and participant set.
- Update manifests and verification results.
- Aggregation configuration.
- Privacy ledger reference.
- Resulting global state hash.

Support a controlled rollback to the last verified global model. Never silently replace a model pointer after a failed or partial round.

## Immutable audit events

Audit events should be append-only and tamper-evident. Suggested events include:

- Client authenticated.
- Round opened.
- Model distributed.
- Update received.
- Update rejected and reason category.
- Secure aggregation completed/failed.
- Privacy budget consumed.
- Global model created.
- Global model distributed.
- Rollback performed.

Events should exclude raw customer data and sensitive update contents. Store event hashes or a signed event chain and send the resulting log to immutable retention storage.

## Current gaps verified in the project

- CORS allows all origins.
- Bank scope is based on demo headers.
- No secure update endpoint exists.
- No secure aggregation exists.
- No differential privacy mechanism exists.
- No immutable audit log exists.
- Current Joblib artifact hashing protects local artifact integrity but is not an authenticated federated update protocol.

## Proposed future files

- `federated/security.py`
- `federated/update_protocol.py`
- `federated/audit.py`
- `backend/security_config.py`
- `backend/service.py` security middleware and coordinator endpoints
- `tests/federated/test_security.py`
- `tests/federated/test_replay_protection.py`

No security implementation was added in this read-only phase.
