
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

process.env.AUDIT_CHECKPOINT_KEY ||= crypto.randomBytes(32).toString('hex');

const {
    createAuditEntry,
    sanitizeEvent,
    GENESIS_HASH
} = require('../scripts/audit_logger');

const {
    verifyAuditLog,
    verifyCompleteAuditLog
} = require('../scripts/verify_audit');

const {
    saveCheckpoint
} = require('../scripts/audit_checkpoint');

function createTestLog(entries) {
    const directory = fs.mkdtempSync(
        path.join(os.tmpdir(), 'audit-test-')
    );

    const file = path.join(directory, 'audit.jsonl');

    fs.writeFileSync(
        file,
        entries.map(entry => JSON.stringify(entry)).join('\n') + '\n'
    );

    return { file, directory };
}

test('verifies an unchanged audit log', () => {
    const first = createAuditEntry({ event: 'ADMIN_LOGIN', actor: 'admin1' });
    const second = createAuditEntry(
        { event: 'ROLE_UPDATED', actor: 'admin1' },
        first.hash
    );

    const { file } = createTestLog([first, second]);
    const result = verifyAuditLog(file);

    assert.equal(result.valid, true);
    assert.equal(result.reason, 'CHAIN_INTACT');
});

test('detects a modified historical record', () => {
    const first = createAuditEntry({ event: 'ADMIN_LOGIN' });
    const second = createAuditEntry({ event: 'ROLE_UPDATED' }, first.hash);

    first.event = 'FAKE_LOGIN';

    const { file } = createTestLog([first, second]);
    const result = verifyAuditLog(file);

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'HASH_MISMATCH');
});

test('detects a deleted historical record', () => {
    const first = createAuditEntry({ event: 'ADMIN_LOGIN' });
    const second = createAuditEntry(
        { event: 'CREDENTIAL_ROTATION' },
        first.hash
    );
    const third = createAuditEntry(
        { event: 'ROLE_UPDATED' },
        second.hash
    );

    const { file } = createTestLog([first, third]);
    const result = verifyAuditLog(file);

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'CHAIN_BROKEN');
});

test('detects reordered audit records', () => {
    const first = createAuditEntry({ event: 'ADMIN_LOGIN' });
    const second = createAuditEntry({ event: 'ROLE_UPDATED' }, first.hash);

    const { file } = createTestLog([second, first]);
    const result = verifyAuditLog(file);

    assert.equal(result.valid, false);
});

test('removes sensitive fields from audit events', () => {
    const event = sanitizeEvent({
        event: 'ADMIN_LOGIN',
        password: 'secret123',
        session_cookie: 'abc123',
        private_key: 'private123',
        actor: 'admin1'
    });

    assert.equal(event.password, undefined);
    assert.equal(event.session_cookie, undefined);
    assert.equal(event.private_key, undefined);
    assert.equal(event.actor, 'admin1');
});

test('starts the audit chain with GENESIS', () => {
    const entry = createAuditEntry({ event: 'ADMIN_LOGIN' });

    assert.equal(entry.prev_hash, GENESIS_HASH);
});

test('detects deletion of the final event using checkpoint', () => {
    const first = createAuditEntry({ event: 'ADMIN_LOGIN' });
    const second = createAuditEntry(
        { event: 'CREDENTIAL_ROTATION' },
        first.hash
    );

    const { file } = createTestLog([first, second]);

    saveCheckpoint(file);

    // Remove the final event.
    fs.writeFileSync(file, JSON.stringify(first) + '\n');

    const result = verifyCompleteAuditLog(file);

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'CHECKPOINT_MISMATCH');
});

test('detects an invalid checkpoint signature', () => {
    const first = createAuditEntry({ event: 'ADMIN_LOGIN' });
    const { file } = createTestLog([first]);

    saveCheckpoint(file);

    const checkpointFile = `${file}.checkpoint.json`;
    const checkpoint = JSON.parse(
        fs.readFileSync(checkpointFile, 'utf8')
    );

    checkpoint.signature = 'invalid-signature';

    fs.writeFileSync(
        checkpointFile,
        JSON.stringify(checkpoint)
    );

    const result = verifyCompleteAuditLog(file);

    assert.equal(result.valid, false);
    assert.equal(result.reason, 'CHECKPOINT_SIGNATURE_INVALID');
});
