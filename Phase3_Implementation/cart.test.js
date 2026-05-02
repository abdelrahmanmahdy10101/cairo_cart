const { describe, it } = require('node:test');
const assert = require('node:assert');
const { addToCart, removeFromCart } = require('./cart');

describe('addToCart Function', () => {
    
    // ==========================================
    // 1. Happy Path Tests
    // ==========================================
    it('should add a new product to an empty cart successfully', () => {
        const cart = [];
        const product = { id: 1, name: 'Laptop', price: 1000 };
        const result = addToCart(cart, product, 1);
        
        assert.strictEqual(result.length, 1);
        assert.strictEqual(result[0].product.name, 'Laptop');
        assert.strictEqual(result[0].quantity, 1);
    });

    it('should increase quantity if product already exists in cart', () => {
        const cart = [{ product: { id: 1, name: 'Laptop', price: 1000 }, quantity: 1 }];
        const product = { id: 1, name: 'Laptop', price: 1000 };
        
        const result = addToCart(cart, product, 2);
        
        assert.strictEqual(result.length, 1);
        assert.strictEqual(result[0].quantity, 3); // 1 + 2 = 3
    });

    it('should add a different product to a cart that already has items', () => {
        const cart = [{ product: { id: 1, name: 'Laptop', price: 1000 }, quantity: 1 }];
        const product2 = { id: 2, name: 'Mouse', price: 50 };
        
        const result = addToCart(cart, product2, 1);
        
        assert.strictEqual(result.length, 2);
        assert.strictEqual(result[1].product.name, 'Mouse');
        assert.strictEqual(result[1].quantity, 1);
    });

    // ==========================================
    // 2. Edge Cases Tests
    // ==========================================
    it('should handle adding a product with a very large quantity', () => {
        const cart = [];
        const product = { id: 3, name: 'Pen', price: 1 };
        
        const result = addToCart(cart, product, 999999);
        assert.strictEqual(result[0].quantity, 999999);
    });

    it('should default quantity to 1 if not provided', () => {
        const cart = [];
        const product = { id: 4, name: 'Keyboard', price: 100 };
        
        const result = addToCart(cart, product); // No quantity passed
        assert.strictEqual(result[0].quantity, 1);
    });

    // ==========================================
    // 3. Negative Tests (Error Handling)
    // ==========================================
    it('should throw error if cart is not an array', () => {
        const product = { id: 1, name: 'Laptop', price: 1000 };
        assert.throws(() => addToCart(null, product), /Invalid cart/);
        assert.throws(() => addToCart("string", product), /Invalid cart/);
    });

    it('should throw error if product is invalid or null', () => {
        const cart = [];
        assert.throws(() => addToCart(cart, null), /Invalid product/);
        assert.throws(() => addToCart(cart, "string"), /Invalid product/);
    });

    it('should throw error if product is missing required fields', () => {
        const cart = [];
        const productNoId = { name: 'Laptop', price: 1000 };
        const productNoName = { id: 1, price: 1000 };
        
        assert.throws(() => addToCart(cart, productNoId), /missing required fields/);
        assert.throws(() => addToCart(cart, productNoName), /missing required fields/);
    });

    it('should throw error if product price is invalid', () => {
        const cart = [];
        const productNegativePrice = { id: 1, name: 'Laptop', price: -50 };
        const productStringPrice = { id: 1, name: 'Laptop', price: "100" };
        
        assert.throws(() => addToCart(cart, productNegativePrice), /invalid price/);
        assert.throws(() => addToCart(cart, productStringPrice), /missing required fields or invalid price/);
    });

    it('should throw error if quantity is invalid', () => {
        const cart = [];
        const product = { id: 1, name: 'Laptop', price: 1000 };
        
        assert.throws(() => addToCart(cart, product, -1), /positive integer/);
        assert.throws(() => addToCart(cart, product, 0), /positive integer/);
        assert.throws(() => addToCart(cart, product, 1.5), /positive integer/);
        assert.throws(() => addToCart(cart, product, "abc"), /positive integer/);
    });
});

describe('removeFromCart Function', () => {
    it('should decrease quantity when removing part of an existing cart item', () => {
        const cart = [{ product: { id: 1, name: 'Laptop', price: 1000 }, quantity: 3 }];

        const result = removeFromCart(cart, 1, 1);

        assert.strictEqual(result.length, 1);
        assert.strictEqual(result[0].quantity, 2);
    });

    it('should remove the product when the removed quantity matches the cart quantity', () => {
        const cart = [{ product: { id: 2, name: 'Mouse', price: 50 }, quantity: 2 }];

        const result = removeFromCart(cart, 2, 2);

        assert.strictEqual(result.length, 0);
    });

    it('should leave the cart unchanged if the product does not exist', () => {
        const cart = [{ product: { id: 3, name: 'Keyboard', price: 100 }, quantity: 1 }];

        const result = removeFromCart(cart, 99, 1);

        assert.deepStrictEqual(result, cart);
        assert.notStrictEqual(result, cart);
    });

    it('should throw error if the product id or quantity is invalid', () => {
        const cart = [{ product: { id: 1, name: 'Laptop', price: 1000 }, quantity: 1 }];

        assert.throws(() => removeFromCart(cart, null, 1), /Invalid product id/);
        assert.throws(() => removeFromCart(cart, 1, 0), /positive integer/);
        assert.throws(() => removeFromCart(cart, 1, "abc"), /positive integer/);
    });

    // ==========================================
    // Intentional Failure Demonstration
    // ==========================================
    it('INTENTIONAL FAILURE: This test is designed to fail so you can see the output', () => {
        assert.strictEqual(1 + 1, 3, "Intentional failure: We expected 3, but got 2.");
    });
});
