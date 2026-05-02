const { describe, it } = require('node:test');
const assert = require('node:assert');
const { validateProfile } = require('./profile');

describe('validateProfile Function', () => {

    // ==========================================
    // 1. Positive (Happy Path) Tests
    // ==========================================
    it('should pass with valid fullname, phone and address', () => {
        const result = validateProfile('Ahmed Hassan', '01012345678', '15 Tahrir St, Cairo');
        assert.strictEqual(result.isValid, true);
        assert.deepStrictEqual(result.errors, {});
    });

    it('should pass with minimum-length phone (8 digits)', () => {
        const result = validateProfile('User', '12345678', 'Address');
        assert.strictEqual(result.isValid, true);
    });

    it('should pass with maximum-length phone (15 digits)', () => {
        const result = validateProfile('User', '123456789012345', 'Address');
        assert.strictEqual(result.isValid, true);
    });

    // ==========================================
    // 2. Negative Tests – Missing Fields
    // ==========================================
    it('should fail when fullname is empty', () => {
        const result = validateProfile('', '01012345678', 'Address');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.fullName.includes('required'));
    });

    it('should fail when phone is empty', () => {
        const result = validateProfile('User', '', 'Address');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.phone.includes('required'));
    });

    it('should fail when address is empty', () => {
        const result = validateProfile('User', '01012345678', '');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.address.includes('required'));
    });

    it('should fail when all fields are empty', () => {
        const result = validateProfile('', '', '');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.fullName);
        assert.ok(result.errors.phone);
        assert.ok(result.errors.address);
    });

    // ==========================================
    // 3. Negative Tests – Invalid Formats
    // ==========================================
    it('should fail when phone is too short (less than 8 digits)', () => {
        const result = validateProfile('User', '1234', 'Address');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.phone.includes('8 to 15'));
    });

    it('should fail when phone is too long (more than 15 digits)', () => {
        const result = validateProfile('User', '1234567890123456', 'Address');
        assert.strictEqual(result.isValid, false);
    });

    it('should fail when phone contains letters', () => {
        const result = validateProfile('User', '0101abc5678', 'Address');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.phone.includes('digits'));
    });

    // ==========================================
    // 4. Edge Cases
    // ==========================================
    it('should fail when fullname is only whitespace', () => {
        const result = validateProfile('   ', '01012345678', 'Address');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.fullName);
    });

    it('should fail when inputs are null', () => {
        const result = validateProfile(null, null, null);
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.fullName);
        assert.ok(result.errors.phone);
        assert.ok(result.errors.address);
    });

    // ==========================================
    // 5. Intentional Failure Demonstration
    // ==========================================
    it('INTENTIONAL FAILURE: This test is designed to fail so you can see the output', () => {
        // We are passing valid data, but asserting that it should be INVALID (false)
        const result = validateProfile('Ahmed Hassan', '01012345678', 'Cairo');
        
        // This will fail because result.isValid is true, but we expect false
        assert.strictEqual(result.isValid, false, "Intentional failure: We expected it to be invalid, but it was valid.");
    });
});
