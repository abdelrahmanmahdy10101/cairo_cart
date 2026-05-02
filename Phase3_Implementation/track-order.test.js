const { describe, it } = require('node:test');
const assert = require('node:assert');
const { validateOrderNumber, formatTrackingTime } = require('./track-order');

// ============================================================
// Order Number Validation
// ============================================================
describe('validateOrderNumber Function', () => {

    // Positive
    it('should pass with valid order number ORD-123', () => {
        const result = validateOrderNumber('ORD-123');
        assert.strictEqual(result.isValid, true);
        assert.strictEqual(result.error, '');
    });

    it('should pass with valid order number ORD-ABC-456', () => {
        const result = validateOrderNumber('ORD-ABC-456');
        assert.strictEqual(result.isValid, true);
    });

    it('should pass case-insensitively (ord-123)', () => {
        const result = validateOrderNumber('ord-123');
        assert.strictEqual(result.isValid, true);
    });

    it('should pass with long alphanumeric order number', () => {
        const result = validateOrderNumber('ORD-A1B2C3D4E5');
        assert.strictEqual(result.isValid, true);
    });

    // Negative
    it('should fail with empty string', () => {
        const result = validateOrderNumber('');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error.includes('enter'));
    });

    it('should fail with null', () => {
        const result = validateOrderNumber(null);
        assert.strictEqual(result.isValid, false);
    });

    it('should fail with order number that does not start with ORD-', () => {
        const result = validateOrderNumber('12345');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error.includes('valid'));
    });

    it('should fail with order number that has special chars', () => {
        const result = validateOrderNumber('ORD-@#$');
        assert.strictEqual(result.isValid, false);
    });

    it('should fail with whitespace-only input', () => {
        const result = validateOrderNumber('   ');
        assert.strictEqual(result.isValid, false);
    });

    it('should fail with just "ORD-" and no identifier', () => {
        const result = validateOrderNumber('ORD-');
        assert.strictEqual(result.isValid, false);
    });
});

// ============================================================
// Tracking Time Formatting
// ============================================================
describe('formatTrackingTime Function', () => {

    // Positive
    it('should return time remaining for future date', () => {
        const future = new Date();
        future.setDate(future.getDate() + 1);
        future.setHours(future.getHours() + 5);
        const result = formatTrackingTime(future.toISOString());
        assert.ok(result.includes('remaining'));
    });

    it('should show days and hours for dates more than 24h away', () => {
        const future = new Date();
        future.setDate(future.getDate() + 3);
        const result = formatTrackingTime(future.toISOString());
        assert.ok(result.includes('d') && result.includes('h'));
    });

    // Negative
    it('should return "Unavailable" for null', () => {
        assert.strictEqual(formatTrackingTime(null), 'Unavailable');
    });

    it('should return "Unavailable" for empty string', () => {
        assert.strictEqual(formatTrackingTime(''), 'Unavailable');
    });

    it('should return "Expired" for past dates', () => {
        const past = new Date();
        past.setDate(past.getDate() - 5);
        assert.strictEqual(formatTrackingTime(past.toISOString()), 'Expired');
    });

    it('should return "Expired" for invalid date string', () => {
        assert.strictEqual(formatTrackingTime('garbage'), 'Expired');
    });

    // ==========================================
    // Intentional Failure Demonstration
    // ==========================================
    it('INTENTIONAL FAILURE: This test is designed to fail so you can see the output', () => {
        const result = validateOrderNumber('ORD-123');
        assert.strictEqual(result.isValid, false, "Intentional failure: We expected it to fail, but it was valid.");
    });
});
