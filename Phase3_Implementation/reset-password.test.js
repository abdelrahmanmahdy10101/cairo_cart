const { describe, it } = require('node:test');
const assert = require('node:assert');
const { validateResetEmail, validateOtp, validateNewPassword } = require('./reset-password');

// ============================================================
// Step 1: Reset Email Validation
// ============================================================
describe('validateResetEmail Function', () => {

    // Positive
    it('should pass with a valid email', () => {
        const result = validateResetEmail('user@example.com');
        assert.strictEqual(result.isValid, true);
        assert.strictEqual(result.error, '');
    });

    it('should pass with complex valid email', () => {
        const result = validateResetEmail('first.last+tag@sub.domain.co');
        assert.strictEqual(result.isValid, true);
    });

    // Negative
    it('should fail with empty string', () => {
        const result = validateResetEmail('');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error.includes('valid email'));
    });

    it('should fail with null', () => {
        const result = validateResetEmail(null);
        assert.strictEqual(result.isValid, false);
    });

    it('should fail with invalid email format', () => {
        const result = validateResetEmail('not-an-email');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error.includes('valid email'));
    });

    it('should fail with email missing domain', () => {
        const result = validateResetEmail('user@');
        assert.strictEqual(result.isValid, false);
    });

    it('should fail with whitespace-only input', () => {
        const result = validateResetEmail('   ');
        assert.strictEqual(result.isValid, false);
    });
});

// ============================================================
// Step 2: OTP Verification
// ============================================================
describe('validateOtp Function', () => {

    // Positive
    it('should pass with valid email and OTP', () => {
        const result = validateOtp('user@example.com', '123456');
        assert.strictEqual(result.isValid, true);
        assert.strictEqual(result.error, '');
    });

    // Negative
    it('should fail if email is invalid', () => {
        const result = validateOtp('bad-email', '123456');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error.includes('valid email'));
    });

    it('should fail if email is empty', () => {
        const result = validateOtp('', '123456');
        assert.strictEqual(result.isValid, false);
    });

    it('should fail if OTP is empty', () => {
        const result = validateOtp('user@example.com', '');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error.includes('OTP'));
    });

    it('should fail if OTP is null', () => {
        const result = validateOtp('user@example.com', null);
        assert.strictEqual(result.isValid, false);
    });

    it('should fail if OTP is only whitespace', () => {
        const result = validateOtp('user@example.com', '   ');
        assert.strictEqual(result.isValid, false);
    });
});

// ============================================================
// Step 3: New Password Validation
// ============================================================
describe('validateNewPassword Function', () => {

    // Positive
    it('should pass with strong matching passwords and verified OTP', () => {
        const result = validateNewPassword('MyStr0ng!Pass', 'MyStr0ng!Pass', true);
        assert.strictEqual(result.isValid, true);
        assert.strictEqual(result.error, '');
    });

    // Negative
    it('should fail if OTP is not yet verified', () => {
        const result = validateNewPassword('MyStr0ng!Pass', 'MyStr0ng!Pass', false);
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error.includes('verify OTP'));
    });

    it('should fail if password is too weak (no uppercase)', () => {
        const result = validateNewPassword('mystr0ng!pass', 'mystr0ng!pass', true);
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error.includes('8 characters'));
    });

    it('should fail if password is too weak (no digit)', () => {
        const result = validateNewPassword('MyStrong!Pass', 'MyStrong!Pass', true);
        assert.strictEqual(result.isValid, false);
    });

    it('should fail if password is too weak (no special char)', () => {
        const result = validateNewPassword('MyStr0ngPass', 'MyStr0ngPass', true);
        assert.strictEqual(result.isValid, false);
    });

    it('should fail if password is too short', () => {
        const result = validateNewPassword('Ab1!', 'Ab1!', true);
        assert.strictEqual(result.isValid, false);
    });

    it('should fail if password is empty', () => {
        const result = validateNewPassword('', '', true);
        assert.strictEqual(result.isValid, false);
    });

    it('should fail if confirmation does not match', () => {
        const result = validateNewPassword('MyStr0ng!Pass', 'DifferentPass1!', true);
        assert.strictEqual(result.isValid, false);
        assert.ok(result.error.includes('does not match'));
    });

    // ==========================================
    // Intentional Failure Demonstration
    // ==========================================
    it('INTENTIONAL FAILURE: This test is designed to fail so you can see the output', () => {
        const result = validateNewPassword('MyStr0ng!Pass', 'MyStr0ng!Pass', true);
        assert.strictEqual(result.isValid, false, "Intentional failure: We expected it to fail, but it was valid.");
    });
});
