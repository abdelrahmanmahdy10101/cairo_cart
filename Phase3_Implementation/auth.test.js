const { describe, it } = require('node:test');
const assert = require('node:assert');
const { validateSignup, validateSignin, EMAIL_REGEX, STRONG_PASSWORD_REGEX } = require('./auth');

// ============================================================
// Sign Up Validation
// ============================================================
describe('validateSignup Function', () => {

    // ==========================================
    // 1. Positive (Happy Path) Tests
    // ==========================================
    it('should pass with valid fullname, email and strong password', () => {
        const result = validateSignup('John Doe', 'john@example.com', 'MyStr0ng!Pass');
        assert.strictEqual(result.isValid, true);
        assert.deepStrictEqual(result.errors, {});
    });

    it('should pass with a complex email address', () => {
        const result = validateSignup('Jane', 'jane.doe+test@sub.example.co', 'Abc12345!');
        assert.strictEqual(result.isValid, true);
    });

    it('should pass with minimum-length strong password (8 chars)', () => {
        const result = validateSignup('User', 'user@test.com', 'Abcd123!');
        assert.strictEqual(result.isValid, true);
    });

    // ==========================================
    // 2. Negative Tests – Missing Fields
    // ==========================================
    it('should fail when fullname is empty', () => {
        const result = validateSignup('', 'john@example.com', 'MyStr0ng!Pass');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.fullname);
        assert.ok(result.errors.fullname.includes('required'));
    });

    it('should fail when email is empty', () => {
        const result = validateSignup('John', '', 'MyStr0ng!Pass');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.email);
        assert.ok(result.errors.email.includes('required'));
    });

    it('should fail when password is empty', () => {
        const result = validateSignup('John', 'john@example.com', '');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.password);
        assert.ok(result.errors.password.includes('required'));
    });

    it('should fail when all fields are empty', () => {
        const result = validateSignup('', '', '');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.fullname);
        assert.ok(result.errors.email);
        assert.ok(result.errors.password);
    });

    // ==========================================
    // 3. Negative Tests – Invalid Format
    // ==========================================
    it('should fail with invalid email format (no @)', () => {
        const result = validateSignup('John', 'john.example.com', 'MyStr0ng!Pass');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.email.includes('valid email'));
    });

    it('should fail with invalid email format (no domain)', () => {
        const result = validateSignup('John', 'john@', 'MyStr0ng!Pass');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.email);
    });

    it('should fail with weak password (no uppercase)', () => {
        const result = validateSignup('John', 'john@test.com', 'mystr0ng!pass');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.password.includes('8 characters'));
    });

    it('should fail with weak password (no digit)', () => {
        const result = validateSignup('John', 'john@test.com', 'MyStrong!Pass');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.password);
    });

    it('should fail with weak password (no special character)', () => {
        const result = validateSignup('John', 'john@test.com', 'MyStr0ngPass');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.password);
    });

    it('should fail with weak password (less than 8 chars)', () => {
        const result = validateSignup('John', 'john@test.com', 'Ab1!');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.password);
    });

    // ==========================================
    // 4. Edge Case Tests
    // ==========================================
    it('should fail when fullname is only whitespace', () => {
        const result = validateSignup('   ', 'john@test.com', 'MyStr0ng!Pass');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.fullname);
    });

    it('should fail when inputs are null', () => {
        const result = validateSignup(null, null, null);
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.fullname);
        assert.ok(result.errors.email);
        assert.ok(result.errors.password);
    });
});

// ============================================================
// Sign In Validation
// ============================================================
describe('validateSignin Function', () => {

    // ==========================================
    // 1. Positive (Happy Path) Tests
    // ==========================================
    it('should pass with valid email and password', () => {
        const result = validateSignin('john@example.com', 'MyStr0ng!Pass');
        assert.strictEqual(result.isValid, true);
        assert.deepStrictEqual(result.errors, {});
    });

    it('should pass with any password (no strength check on signin)', () => {
        const result = validateSignin('john@example.com', 'short');
        assert.strictEqual(result.isValid, true);
    });

    // ==========================================
    // 2. Negative Tests
    // ==========================================
    it('should fail when email is empty', () => {
        const result = validateSignin('', 'password');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.email.includes('required'));
    });

    it('should fail when email format is invalid', () => {
        const result = validateSignin('not-an-email', 'password');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.email.includes('valid email'));
    });

    it('should fail when password is empty', () => {
        const result = validateSignin('john@test.com', '');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.password.includes('required'));
    });

    it('should fail when both fields are empty', () => {
        const result = validateSignin('', '');
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.email);
        assert.ok(result.errors.password);
    });

    // ==========================================
    // Intentional Failure Demonstration
    // ==========================================
    it('INTENTIONAL FAILURE: This test is designed to fail so you can see the output', () => {
        // We pass valid login data, but assert that it should fail
        const result = validateSignin('john@example.com', 'MyStr0ng!Pass');
        assert.strictEqual(result.isValid, false, "Intentional failure: We expected it to be invalid, but it was valid.");
    });
});
