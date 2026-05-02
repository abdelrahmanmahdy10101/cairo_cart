const { describe, it } = require('node:test');
const assert = require('node:assert');
const {
    normalizeCardNumber,
    formatCardNumber,
    luhnIsValid,
    validateCheckout
} = require('./checkout');

// ============================================================
// Card Number Utilities
// ============================================================
describe('normalizeCardNumber Function', () => {
    it('should strip spaces and dashes', () => {
        assert.strictEqual(normalizeCardNumber('4242 4242-4242 4242'), '4242424242424242');
    });

    it('should strip letters and special chars', () => {
        assert.strictEqual(normalizeCardNumber('42abc42!42@42'), '42424242');
    });

    it('should return empty string for null', () => {
        assert.strictEqual(normalizeCardNumber(null), '');
    });

    it('should return empty string for undefined', () => {
        assert.strictEqual(normalizeCardNumber(undefined), '');
    });
});

describe('formatCardNumber Function', () => {
    it('should format 16 digits into groups of 4', () => {
        assert.strictEqual(formatCardNumber('4242424242424242'), '4242 4242 4242 4242');
    });

    it('should handle fewer than 4 digits', () => {
        assert.strictEqual(formatCardNumber('42'), '42');
    });

    it('should cap at 19 digits', () => {
        const result = formatCardNumber('12345678901234567890123');
        const digitsOnly = result.replace(/\s/g, '');
        assert.ok(digitsOnly.length <= 19);
    });
});

// ============================================================
// Luhn Algorithm
// ============================================================
describe('luhnIsValid Function', () => {

    // ==========================================
    // 1. Positive Tests
    // ==========================================
    it('should return true for valid Visa test card 4242424242424242', () => {
        assert.strictEqual(luhnIsValid('4242424242424242'), true);
    });

    it('should return true for valid Mastercard test card 5555555555554444', () => {
        assert.strictEqual(luhnIsValid('5555555555554444'), true);
    });

    it('should return true for valid Amex test card 378282246310005', () => {
        assert.strictEqual(luhnIsValid('378282246310005'), true);
    });

    // ==========================================
    // 2. Negative Tests
    // ==========================================
    it('should return false for card with one wrong digit', () => {
        assert.strictEqual(luhnIsValid('4242424242424243'), false);
    });

    it('should return false for too-short card number', () => {
        assert.strictEqual(luhnIsValid('12345'), false);
    });

    it('should return false for all zeros', () => {
        assert.strictEqual(luhnIsValid('0000000000000'), false);
    });

    it('should return false for empty string', () => {
        assert.strictEqual(luhnIsValid(''), false);
    });
});

// ============================================================
// Full Checkout Form Validation
// ============================================================
describe('validateCheckout Function', () => {

    const validCashValues = {
        fullName: 'Jane Doe',
        email: 'jane@example.com',
        phone: '01012345678',
        addressLine1: '123 Main St',
        city: 'Cairo',
        postalCode: '12345',
        country: 'Egypt',
        paymentMethod: 'cash'
    };

    const nextYear = String(new Date().getFullYear() + 1);

    const validCardValues = {
        ...validCashValues,
        paymentMethod: 'card',
        cardholderName: 'Jane Doe',
        cardNumber: '4242424242424242',
        expiryMonth: '12',
        expiryYear: nextYear,
        cvv: '123'
    };

    // ==========================================
    // 1. Positive Tests
    // ==========================================
    it('should pass for valid cash-on-delivery checkout', () => {
        const result = validateCheckout(validCashValues);
        assert.strictEqual(result.isValid, true);
        assert.deepStrictEqual(result.errors, {});
    });

    it('should pass for valid card payment checkout', () => {
        const result = validateCheckout(validCardValues);
        assert.strictEqual(result.isValid, true);
        assert.deepStrictEqual(result.errors, {});
    });

    it('should pass with 4-digit CVV (e.g. Amex)', () => {
        const result = validateCheckout({ ...validCardValues, cvv: '1234' });
        assert.strictEqual(result.isValid, true);
    });

    it('should pass with 2-digit expiry year (e.g. 30 for 2030)', () => {
        const result = validateCheckout({ ...validCardValues, expiryYear: '30' });
        assert.strictEqual(result.isValid, true);
    });

    // ==========================================
    // 2. Negative Tests – Missing Fields
    // ==========================================
    it('should fail if fullName is missing', () => {
        const result = validateCheckout({ ...validCashValues, fullName: '' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.fullName.includes('required'));
    });

    it('should fail if email is missing', () => {
        const result = validateCheckout({ ...validCashValues, email: '' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.email.includes('required'));
    });

    it('should fail if phone is missing', () => {
        const result = validateCheckout({ ...validCashValues, phone: '' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.phone.includes('required'));
    });

    it('should fail if address is missing', () => {
        const result = validateCheckout({ ...validCashValues, addressLine1: '' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.addressLine1.includes('required'));
    });

    it('should fail if city is missing', () => {
        const result = validateCheckout({ ...validCashValues, city: '' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.city.includes('required'));
    });

    it('should fail if country is missing', () => {
        const result = validateCheckout({ ...validCashValues, country: '' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.country.includes('required'));
    });

    it('should fail if paymentMethod is missing', () => {
        const result = validateCheckout({ ...validCashValues, paymentMethod: '' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.paymentMethod.includes('payment method'));
    });

    // ==========================================
    // 3. Negative Tests – Invalid Formats
    // ==========================================
    it('should fail if email format is invalid', () => {
        const result = validateCheckout({ ...validCashValues, email: 'not-an-email' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.email.includes('valid email'));
    });

    it('should fail if phone has too few digits', () => {
        const result = validateCheckout({ ...validCashValues, phone: '123' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.phone.includes('digits'));
    });

    it('should fail if phone has letters', () => {
        const result = validateCheckout({ ...validCashValues, phone: 'abc12345678' });
        assert.strictEqual(result.isValid, false);
    });

    it('should fail if postal code has special characters', () => {
        const result = validateCheckout({ ...validCashValues, postalCode: '!@#$%' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.postalCode.includes('valid postal'));
    });

    // ==========================================
    // 4. Negative Tests – Card Payment Fields
    // ==========================================
    it('should fail if card payment chosen but cardholder name missing', () => {
        const result = validateCheckout({ ...validCardValues, cardholderName: '' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.cardholderName.includes('required'));
    });

    it('should fail if card number is empty', () => {
        const result = validateCheckout({ ...validCardValues, cardNumber: '' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.cardNumber.includes('required'));
    });

    it('should fail if card number fails Luhn check', () => {
        const result = validateCheckout({ ...validCardValues, cardNumber: '4242424242424243' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.cardNumber.includes('valid card'));
    });

    it('should fail if expiry month is 13 (out of range)', () => {
        const result = validateCheckout({ ...validCardValues, expiryMonth: '13' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.expiryMonth.includes('between 1 and 12'));
    });

    it('should fail if expiry month is 0', () => {
        const result = validateCheckout({ ...validCardValues, expiryMonth: '0' });
        assert.strictEqual(result.isValid, false);
    });

    it('should fail if card is expired (past year)', () => {
        const result = validateCheckout({ ...validCardValues, expiryYear: '2020' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.expiryYear.includes('passed'));
    });

    it('should fail if CVV is too short (2 digits)', () => {
        const result = validateCheckout({ ...validCardValues, cvv: '12' });
        assert.strictEqual(result.isValid, false);
        assert.ok(result.errors.cvv.includes('3 or 4 digits'));
    });

    it('should fail if CVV contains letters', () => {
        const result = validateCheckout({ ...validCardValues, cvv: 'abc' });
        assert.strictEqual(result.isValid, false);
    });

    it('should fail if CVV is too long (5 digits)', () => {
        const result = validateCheckout({ ...validCardValues, cvv: '12345' });
        assert.strictEqual(result.isValid, false);
    });

    // ==========================================
    // Intentional Failure Demonstration
    // ==========================================
    it('INTENTIONAL FAILURE: This test is designed to fail so you can see the output', () => {
        // Passing valid cash values, but asserting they should fail
        const result = validateCheckout(validCashValues);
        assert.strictEqual(result.isValid, false, "Intentional failure: We expected the checkout to fail, but it succeeded.");
    });
});
