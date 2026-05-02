const { describe, it } = require('node:test');
const assert = require('node:assert');
const { formatMoney, formatRemainingTime, getActiveOrders, getOrderItemCount } = require('./orders');

// ============================================================
// formatMoney
// ============================================================
describe('formatMoney Function', () => {

    // Positive
    it('should format integer correctly', () => {
        assert.strictEqual(formatMoney(100), 'EGP 100.00');
    });

    it('should format decimal correctly', () => {
        assert.strictEqual(formatMoney(19.99), 'EGP 19.99');
    });

    it('should format string number correctly', () => {
        assert.strictEqual(formatMoney("50.5"), 'EGP 50.50');
    });

    it('should format zero correctly', () => {
        assert.strictEqual(formatMoney(0), 'EGP 0.00');
    });

    // Negative
    it('should return EGP 0.00 for null', () => {
        assert.strictEqual(formatMoney(null), 'EGP 0.00');
    });

    it('should return EGP 0.00 for undefined', () => {
        assert.strictEqual(formatMoney(undefined), 'EGP 0.00');
    });

    it('should return EGP 0.00 for empty string', () => {
        assert.strictEqual(formatMoney(""), 'EGP 0.00');
    });
});

// ============================================================
// formatRemainingTime
// ============================================================
describe('formatRemainingTime Function', () => {

    // Positive
    it('should format future date with days and hours', () => {
        const future = new Date();
        future.setDate(future.getDate() + 2);
        future.setHours(future.getHours() + 3);
        const result = formatRemainingTime(future.toISOString());
        assert.ok(result.includes('d') && result.includes('remaining'));
    });

    it('should format future date with only hours if less than 1 day', () => {
        const future = new Date();
        future.setHours(future.getHours() + 5);
        const result = formatRemainingTime(future.toISOString());
        assert.ok(result.includes('h remaining'));
        assert.ok(!result.includes('d'));
    });

    // Negative
    it('should return empty string for null', () => {
        assert.strictEqual(formatRemainingTime(null), '');
    });

    it('should return empty string for empty string', () => {
        assert.strictEqual(formatRemainingTime(''), '');
    });

    it('should return "expired" for past date', () => {
        const past = new Date();
        past.setDate(past.getDate() - 1);
        assert.strictEqual(formatRemainingTime(past.toISOString()), 'expired');
    });

    it('should return "expired" for invalid date string', () => {
        assert.strictEqual(formatRemainingTime('not-a-date'), 'expired');
    });
});

// ============================================================
// getActiveOrders
// ============================================================
describe('getActiveOrders Function', () => {

    // Positive
    it('should return only non-cancelled orders', () => {
        const orders = [
            { orderNumber: 'ORD-1', status: 'Processing' },
            { orderNumber: 'ORD-2', status: 'Cancelled' },
            { orderNumber: 'ORD-3', status: 'Delivered' },
        ];
        const result = getActiveOrders(orders);
        assert.strictEqual(result.length, 2);
        assert.strictEqual(result[0].orderNumber, 'ORD-1');
        assert.strictEqual(result[1].orderNumber, 'ORD-3');
    });

    it('should return all orders when none are cancelled', () => {
        const orders = [
            { orderNumber: 'ORD-1', status: 'Processing' },
            { orderNumber: 'ORD-2', status: 'Delivered' },
        ];
        assert.strictEqual(getActiveOrders(orders).length, 2);
    });

    // Negative
    it('should return empty array when all orders are cancelled', () => {
        const orders = [
            { orderNumber: 'ORD-1', status: 'Cancelled' },
        ];
        assert.strictEqual(getActiveOrders(orders).length, 0);
    });

    it('should return empty array for null input', () => {
        assert.deepStrictEqual(getActiveOrders(null), []);
    });

    it('should return empty array for non-array input', () => {
        assert.deepStrictEqual(getActiveOrders("string"), []);
    });

    it('should skip null entries in the array', () => {
        const orders = [null, { orderNumber: 'ORD-1', status: 'Processing' }];
        assert.strictEqual(getActiveOrders(orders).length, 1);
    });
});

// ============================================================
// getOrderItemCount
// ============================================================
describe('getOrderItemCount Function', () => {

    // Positive
    it('should sum up item quantities', () => {
        const items = [
            { name: 'Laptop', quantity: 1 },
            { name: 'Mouse', quantity: 3 },
        ];
        assert.strictEqual(getOrderItemCount(items), 4);
    });

    it('should return 0 for empty items array', () => {
        assert.strictEqual(getOrderItemCount([]), 0);
    });

    // Negative
    it('should return 0 for null input', () => {
        assert.strictEqual(getOrderItemCount(null), 0);
    });

    it('should treat missing quantity as 0', () => {
        const items = [{ name: 'Item A' }, { name: 'Item B', quantity: 2 }];
        assert.strictEqual(getOrderItemCount(items), 2);
    });

    // ==========================================
    // Intentional Failure Demonstration
    // ==========================================
    it('INTENTIONAL FAILURE: This test is designed to fail so you can see the output', () => {
        assert.strictEqual(getOrderItemCount([]), 999, "Intentional failure: We expected 999 items, but got 0.");
    });
});
