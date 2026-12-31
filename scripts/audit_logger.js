
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const GENESIS_HASH = 'GENESIS';

const LOG_DIRECTORY = path.join(__dirname, '..', 'logs');
const LOG_FILE = path.join(LOG_DIRECTORY, 'audit.jsonl');

function sanitizeEvent(event) {
    const sensitiveFields = [
        'password',
        'session_cookie',
        'cookie',
        'private_key',
        'token',
        'secret'
    ];

    const cleaned = {};

    for (const [key, value] of Object.entries(event)) {
        if (sensitiveFields.includes(key.toLowerCase())) {
            continue;
        }

        cleaned[key] = value;
    }

    return cleaned;
}

function canonicalize(data) {
    if (Array.isArray(data)) {
        return `[${data.map(canonicalize).join(',')}]`;
    }

    if (data !== null && typeof data === 'object') {
        return `{${Object.keys(data).sort().map(
            key => `${JSON.stringify(key)}:${canonicalize(data[key])}`
        ).join(',')}}`;
    }

    return JSON.stringify(data);
}

function generateHash(previousHash, payload) {
    return crypto
        .createHash('sha256')
        .update(previousHash + canonicalize(payload))
        .digest('hex');
}

function createAuditEntry(event, previousHash = GENESIS_HASH) {
    const payload = sanitizeEvent(event);
    const hash = generateHash(previousHash, payload);

    return {
        ...payload,
        prev_hash: previousHash,
        hash
    };
}

function appendAuditEvent(event) {
    if (!event || typeof event !== 'object' || Array.isArray(event)) {
        throw new Error('Invalid audit event');
    }

    fs.mkdirSync(LOG_DIRECTORY, { recursive: true });

    const { verifyAuditLog } = require('./verify_audit');
    const { saveCheckpoint, verifyCheckpoint } =
        require('./audit_checkpoint');

    let previousHash = GENESIS_HASH;

    if (fs.existsSync(LOG_FILE)) {
        const content = fs.readFileSync(LOG_FILE, 'utf8');

        if (content.trim()) {
            const verification = verifyAuditLog(LOG_FILE);

            if (!verification.valid) {
                throw new Error(
                    'Audit log integrity check failed: ' +
                    verification.reason
                );
            }

            const checkpoint = verifyCheckpoint(LOG_FILE);

            if (!checkpoint.valid) {
                throw new Error(
                    'Checkpoint verification failed: ' +
                    checkpoint.reason
                );
            }

            const lines = content.trim().split('\n');
            const lastEntry = JSON.parse(lines[lines.length - 1]);

            previousHash = lastEntry.hash;
        }
    }

    const newEntry = createAuditEntry(event, previousHash);

    fs.appendFileSync(
        LOG_FILE,
        JSON.stringify(newEntry) + '\n',
        'utf8'
    );

    // Update checkpoint after successful append
    saveCheckpoint(LOG_FILE);

    return newEntry;
}

module.exports = {
    createAuditEntry,
    appendAuditEvent,
    generateHash,
    canonicalize,
    sanitizeEvent,
    GENESIS_HASH
};
