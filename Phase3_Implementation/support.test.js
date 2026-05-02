const { describe, it } = require('node:test');
const assert = require('node:assert');
const { buildMailtoUrl } = require('./support');

const SUPPORT_EMAIL = 'cairocart801@gmail.com';

describe('buildMailtoUrl Function', () => {

    // ==========================================
    // 1. Positive (Happy Path) Tests
    // ==========================================
    it('should build a valid mailto URL with all fields filled', () => {
        const result = buildMailtoUrl({
            name: 'Ahmed',
            email: 'ahmed@test.com',
            subject: 'Order Issue',
            orderNumber: 'ORD-123',
            body: 'My order is delayed.'
        }, SUPPORT_EMAIL);

        assert.strictEqual(result.error, '');
        assert.ok(result.url.startsWith('mailto:cairocart801@gmail.com?'));
        assert.ok(result.url.includes('subject=Order+Issue'));
        assert.ok(result.url.includes('My+order+is+delayed'));
    });

    it('should build mailto URL even with optional fields missing', () => {
        const result = buildMailtoUrl({
            name: '',
            email: '',
            subject: 'General Inquiry',
            orderNumber: '',
            body: 'Just a question.'
        }, SUPPORT_EMAIL);

        assert.strictEqual(result.error, '');
        assert.ok(result.url.includes('mailto:'));
        assert.ok(result.url.includes('Not+provided'));
    });

    it('should include "Not provided" for missing name, email, and order number', () => {
        const result = buildMailtoUrl({
            subject: 'Test',
            body: 'Hello'
        }, SUPPORT_EMAIL);

        assert.strictEqual(result.error, '');
        // "Not provided" appears for name, email, orderNumber
        const occurrences = (result.url.match(/Not\+provided/g) || []).length;
        assert.strictEqual(occurrences, 3);
    });

    // ==========================================
    // 2. Negative Tests
    // ==========================================
    it('should fail if subject is empty', () => {
        const result = buildMailtoUrl({
            name: 'Ahmed',
            email: 'ahmed@test.com',
            subject: '',
            body: 'Some message'
        }, SUPPORT_EMAIL);

        assert.strictEqual(result.url, '');
        assert.ok(result.error.includes('subject'));
    });

    it('should fail if body is empty', () => {
        const result = buildMailtoUrl({
            name: 'Ahmed',
            email: 'ahmed@test.com',
            subject: 'Subject here',
            body: ''
        }, SUPPORT_EMAIL);

        assert.strictEqual(result.url, '');
        assert.ok(result.error.includes('message'));
    });

    it('should fail if both subject and body are empty', () => {
        const result = buildMailtoUrl({
            subject: '',
            body: ''
        }, SUPPORT_EMAIL);

        assert.strictEqual(result.url, '');
        assert.ok(result.error.length > 0);
    });

    it('should fail if subject is only whitespace', () => {
        const result = buildMailtoUrl({
            subject: '   ',
            body: 'Hello'
        }, SUPPORT_EMAIL);

        assert.strictEqual(result.url, '');
        assert.ok(result.error.includes('subject'));
    });

    it('should fail if body is only whitespace', () => {
        const result = buildMailtoUrl({
            subject: 'Subject',
            body: '   '
        }, SUPPORT_EMAIL);

        assert.strictEqual(result.url, '');
        assert.ok(result.error.includes('message'));
    });

    // ==========================================
    // Intentional Failure Demonstration
    // ==========================================
    it('INTENTIONAL FAILURE: This test is designed to fail so you can see the output', () => {
        assert.strictEqual(true, false, "Intentional failure: We expected false to be true.");
    });
});
