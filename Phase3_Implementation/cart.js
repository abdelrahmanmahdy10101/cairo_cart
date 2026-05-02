function addToCart(cart, product, quantity = 1) {
    // 1. Validate Cart
    if (!Array.isArray(cart)) {
        throw new Error("Invalid cart: must be an array");
    }
    
    // 2. Validate Product Object
    if (!product || typeof product !== 'object') {
        throw new Error("Invalid product: must be an object");
    }

    // 3. Validate Product Fields
    if (!product.id || !product.name || typeof product.price !== 'number' || product.price < 0) {
        throw new Error("Invalid product data: missing required fields or invalid price");
    }

    // 4. Validate Quantity
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
        throw new Error("Invalid quantity: must be a positive integer");
    }

    // 5. Add to Cart Logic
    const existingItemIndex = cart.findIndex(item => item.product.id === product.id);
    
    // Create a new cart array to avoid mutating the original directly (best practice)
    const newCart = [...cart];

    if (existingItemIndex > -1) {
        // Product exists, increase quantity
        newCart[existingItemIndex] = {
            ...newCart[existingItemIndex],
            quantity: newCart[existingItemIndex].quantity + qty
        };
    } else {
        // Product does not exist, add it
        newCart.push({
            product: { ...product },
            quantity: qty
        });
    }

    return newCart;
}

function removeFromCart(cart, productId, quantity = 1) {
    if (!Array.isArray(cart)) {
        throw new Error("Invalid cart: must be an array");
    }

    if (productId === undefined || productId === null || productId === "") {
        throw new Error("Invalid product id");
    }

    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
        throw new Error("Invalid quantity: must be a positive integer");
    }

    const existingItemIndex = cart.findIndex(item => item.product.id === productId);
    if (existingItemIndex === -1) {
        return [...cart];
    }

    const existingItem = cart[existingItemIndex];
    const remainingQuantity = existingItem.quantity - qty;

    if (remainingQuantity <= 0) {
        return cart.filter(item => item.product.id !== productId);
    }

    return cart.map((item, index) => (
        index === existingItemIndex
            ? { ...item, quantity: remainingQuantity }
            : item
    ));
}

module.exports = { addToCart, removeFromCart };
