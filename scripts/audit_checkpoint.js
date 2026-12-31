
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const LOG_FILE = path.join(__dirname, '..', 'logs', 'audit.jsonl');

const CHECKPOINT_FILE = path.join(
    __dirname,
    '..',
    'logs',
    'audit.checkpoint.json'
);

// Get secret key from environment
function getSecretKey() {
    const key = process.env.AUDIT_CHECKPOINT_KEY;

    if (!key || key.length < 32) {
        throw new Error(
            'AUDIT_CHECKPOINT_KEY must contain at least 32 characters'
        );
    }

    return key;
}

// Create deterministic checkpoint data
function canonicalize(data) {
    return JSON.stringify({
        count: data.count,
        last_hash: data.last_hash
    });
}

// Generate HMAC signature
function generateSignature(data) {
    return crypto
        .createHmac('sha256', getSecretKey())
        .update(canonicalize(data))
        .digest('hex');
}

// Save the latest verified chain state
function saveCheckpoint(logFile = LOG_FILE) {
    if (!fs.existsSync(logFile)) {
        throw new Error('Audit log does not exist');
    }

    const content = fs.readFileSync(logFile, 'utf8').trim();

    if (!content) {
        throw new Error('Cannot checkpoint an empty audit log');
    }

    const entries = content.split('\n').map(line => JSON.parse(line));

    const checkpointData = {
        count: entries.length,
        last_hash: entries[entries.length - 1].hash
    };

    const checkpoint = {
        ...checkpointData,
        signature: generateSignature(checkpointData)
    };

    const checkpointFile = logFile === LOG_FILE
        ? CHECKPOINT_FILE
        : `${logFile}.checkpoint.json`;

    fs.writeFileSync(
        checkpointFile,
        JSON.stringify(checkpoint, null, 2),
        'utf8'
    );

    return checkpoint;
}

// Verify checkpoint signature and log state
function verifyCheckpoint(logFile = LOG_FILE) {
    const checkpointFile = logFile === LOG_FILE
        ? CHECKPOINT_FILE
        : `${logFile}.checkpoint.json`;

    if (!fs.existsSync(checkpointFile)) {
        return {
            valid: false,
            reason: 'CHECKPOINT_NOT_FOUND'
        };
    }

    try {
        const checkpoint = JSON.parse(
            fs.readFileSync(checkpointFile, 'utf8')
        );

        const checkpointData = {
            count: checkpoint.count,
            last_hash: checkpoint.last_hash
        };

        const expectedSignature = generateSignature(checkpointData);

        const actualBuffer = Buffer.from(
            checkpoint.signature || '',
            'hex'
        );

        const expectedBuffer = Buffer.from(
            expectedSignature,
            'hex'
        );

        if (
            actualBuffer.length !== expectedBuffer.length ||
            !crypto.timingSafeEqual(actualBuffer, expectedBuffer)
        ) {
            return {
                valid: false,
                reason: 'CHECKPOINT_SIGNATURE_INVALID'
            };
        }

        if (!fs.existsSync(logFile)) {
            return {
                valid: false,
                reason: 'LOG_FILE_NOT_FOUND'
            };
        }

        const content = fs.readFileSync(logFile, 'utf8').trim();

        const entries = content
            ? content.split('\n').map(line => JSON.parse(line))
            : [];

        const lastHash = entries.length
            ? entries[entries.length - 1].hash
            : 'GENESIS';

        if (
            entries.length !== checkpoint.count ||
            lastHash !== checkpoint.last_hash
        ) {
            return {
                valid: false,
                reason: 'CHECKPOINT_MISMATCH'
            };
        }

        return {
            valid: true,
            reason: 'CHECKPOINT_VALID'
        };

    } catch (error) {
        return {
            valid: false,
            reason: 'CHECKPOINT_VERIFICATION_FAILED'
        };
    }
}

module.exports = {
    saveCheckpoint,
    verifyCheckpoint,
    generateSignature
};
