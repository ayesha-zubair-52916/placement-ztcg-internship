
# Hash-Chained Security Audit Logger

## Overview

This project implements a tamper-evident security audit logger using SHA-256 hash chaining and HMAC-protected checkpoints.

## Features

- Records important administrative and credential events.
- Connects each event to the previous event using SHA-256.
- Uses deterministic JSON canonicalization.
- Detects modified historical records.
- Detects deleted middle records.
- Detects reordered records.
- Detects deletion of the final record using a trusted checkpoint.
- Protects checkpoint integrity using HMAC-SHA256.
- Removes sensitive information before logging.
- Verifies existing records before appending new events.

## Hash Chain Formula

H(n) = SHA256(H(n-1) + Canonical Payload)

The first entry uses GENESIS as its previous hash.

## Checkpoint Protection

A checkpoint stores:

- Total number of audit entries.
- Hash of the last audit entry.
- HMAC-SHA256 signature.

The checkpoint helps detect deletion of the final audit record.

The secret key is provided through the AUDIT_CHECKPOINT_KEY environment variable and must never be committed to GitHub.

For stronger protection, store the checkpoint and secret key separately from the audit log, such as in protected remote storage or a key management service.

## Privacy Protection

The logger removes sensitive fields such as:

- Passwords
- Session cookies
- Private keys
- Tokens
- Secrets

## Security Testing

Automated tests verify:

1. Valid audit chain.
2. Modified record detection.
3. Deleted middle record detection.
4. Reordered record detection.
5. Sensitive information filtering.
6. Genesis hash initialization.
7. Final record deletion detection.
8. Invalid checkpoint signature detection.

## Running Tests

node --test tests/audit_logger.test.js

## Running the Verifier

node scripts/verify_audit.js

## Security Limitations

Hash chaining and checkpoints provide tamper detection, not physical immutability.

An attacker who can replace both the audit log and its checkpoint may bypass local verification if they also obtain the checkpoint secret.

For stronger security, protect the secret and checkpoint independently.
