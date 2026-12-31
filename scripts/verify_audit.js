
const fs = require('fs');
const path = require('path');

const {
    generateHash,
    GENESIS_HASH
} = require('./audit_logger');

const LOG_FILE = path.join(__dirname, '..', 'logs', 'audit.jsonl');

// Verify hash-chain integrity
function verifyAuditLog(filePath = LOG_FILE) {
    if (!fs.existsSync(filePath)) {
        return {
            valid: false,
            reason: 'LOG_FILE_NOT_FOUND'
        };
    }

    const content = fs.readFileSync(filePath, 'utf8');

    if (!content.trim()) {
        return {
            valid: false,
            reason: 'EMPTY_LOG'
        };
    }

    const lines = content.trim().split('\n');
    let expectedPreviousHash = GENESIS_HASH;

    for (let i = 0; i < lines.length; i++) {
        let entry;

        try {
            entry = JSON.parse(lines[i]);
        } catch {
            return {
                valid: false,
                reason: 'INVALID_JSON',
                row: i + 1
            };
        }

        const { hash, prev_hash, ...payload } = entry;

        if (prev_hash !== expectedPreviousHash) {
            return {
                valid: false,
                reason: 'CHAIN_BROKEN',
                row: i + 1
            };
        }

        const calculatedHash = generateHash(
            expectedPreviousHash,
            payload
        );

        if (hash !== calculatedHash) {
            return {
                valid: false,
                reason: 'HASH_MISMATCH',
                row: i + 1
            };
        }

        expectedPreviousHash = hash;
    }

    return {
        valid: true,
        reason: 'CHAIN_INTACT',
        entries: lines.length,
        last_hash: expectedPreviousHash
    };
}

// Verify both chain and checkpoint
function verifyCompleteAuditLog(filePath = LOG_FILE) {
    const chainResult = verifyAuditLog(filePath);

    if (!chainResult.valid) {
        return chainResult;
    }

    const { verifyCheckpoint } = require('./audit_checkpoint');

    const checkpointResult = verifyCheckpoint(filePath);

    if (!checkpointResult.valid) {
        return checkpointResult;
    }

    return {
        valid: true,
        reason: 'CHAIN_AND_CHECKPOINT_VALID',
        entries: chainResult.entries
    };
}

// CLI execution
if (require.main === module) {
    const result = verifyCompleteAuditLog();

    console.log(JSON.stringify(result, null, 2));

    if (!result.valid) {
        process.exitCode = 1;
    }
}

module.exports = {
    verifyAuditLog,
    verifyCompleteAuditLog
};
