(function () {
    const CART_API = {
        get: (window.AUTH_CONFIG && window.AUTH_CONFIG.cartGetEndpoint) || "http://localhost:5001/api/cart",
        add: (window.AUTH_CONFIG && window.AUTH_CONFIG.cartAddEndpoint) || "http://localhost:5001/api/cart/add",
        update: (window.AUTH_CONFIG && window.AUTH_CONFIG.cartUpdateEndpoint) || "http://localhost:5001/api/cart/update",
        remove: (window.AUTH_CONFIG && window.AUTH_CONFIG.cartRemoveEndpoint) || "http://localhost:5001/api/cart/remove",
    };

    function getAuthUser() {
        try {
            const raw = localStorage.getItem("authUser") || sessionStorage.getItem("authUser");
            return raw ? JSON.parse(raw) : null;
        } catch (error) {
            return null;
        }
    }

    function getLocalCart() {
        try {
            return JSON.parse(localStorage.getItem("cart")) || [];
        } catch (error) {
            return [];
        }
    }

    function saveLocalCart(items) {
        localStorage.setItem("cart", JSON.stringify(items));
    }

    function getCartCount(items) {
        return items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    }

    function updateCartBadge(count) {
        document.querySelectorAll('a[href="cart.html"]').forEach((cartLink) => {
            const badge = cartLink.querySelector("span.absolute");
            if (!badge) {
                return;
            }
            badge.textContent = String(count);
            if (count <= 0) {
                badge.classList.add("hidden");
            } else {
                badge.classList.remove("hidden");
            }
        });
    }

    function ensureToastRoot() {
        let toastRoot = document.getElementById("cart-toast-root");
        if (toastRoot) {
            return toastRoot;
        }
        toastRoot = document.createElement("div");
        toastRoot.id = "cart-toast-root";
        toastRoot.className = "fixed top-4 right-4 z-[120] flex flex-col gap-3";
        document.body.appendChild(toastRoot);
        return toastRoot;
    }

    function showCartToast(message) {
        const toastRoot = ensureToastRoot();
        const toast = document.createElement("div");
        toast.className = "rounded-xl bg-gray-900 px-4 py-3 text-sm font-medium text-white shadow-2xl";
        toast.textContent = message;
        toastRoot.appendChild(toast);
        window.setTimeout(() => {
            toast.remove();
        }, 2600);
    }

    async function requestJson(url, options) {
        const response = await fetch(url, options);
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(body.message || "Cart request failed.");
        }
        return body;
    }

    async function syncBadgeFromSource() {
        const authUser = getAuthUser();
        if (authUser && authUser.email) {
            try {
                const body = await requestJson(`${CART_API.get}?email=${encodeURIComponent(authUser.email)}`);
                updateCartBadge(Number(body.count || 0));
                return body.items || [];
            } catch (error) {
                const localCart = getLocalCart();
                updateCartBadge(getCartCount(localCart));
                return localCart;
            }
        }

        const localCart = getLocalCart();
        updateCartBadge(getCartCount(localCart));
        return localCart;
    }

    async function addProductToCart(product, quantity) {
        const qty = Math.max(1, Number(quantity || 1));
        const authUser = getAuthUser();

        if (authUser && authUser.email) {
            try {
                const body = await requestJson(CART_API.add, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        email: authUser.email,
                        name: product.name,
                        category: product.category,
                        brand: product.brand,
                        image: product.image,
                        price: Number(product.price || 0),
                        quantity: qty,
                    }),
                });
                updateCartBadge(Number(body.count || 0));
                showCartToast(body.message || `${product.name} added to cart.`);
                return body.items || [];
            } catch (error) {
                showCartToast(error.message || "Unable to add this item right now.");
                return [];
            }
        }

        const cart = getLocalCart();
        const existingItem = cart.find((item) => item.name === product.name);
        if (existingItem) {
            existingItem.quantity += qty;
        } else {
            cart.push({
                id: product.id || Date.now(),
                name: product.name,
                price: Number(product.price || 0),
                image: product.image || "",
                category: product.category || "",
                quantity: qty,
                brand: product.brand || "",
            });
        }
        saveLocalCart(cart);
        updateCartBadge(getCartCount(cart));
        showCartToast(`${product.name} added to cart.`);
        return cart;
    }

    async function updateCartItemQuantity(name, quantity) {
        const authUser = getAuthUser();
        if (authUser && authUser.email) {
            const body = await requestJson(CART_API.update, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: authUser.email,
                    name,
                    quantity,
                }),
            });
            updateCartBadge(Number(body.count || 0));
            return body.items || [];
        }

        const cart = getLocalCart()
            .map((item) => (item.name === name ? { ...item, quantity } : item))
            .filter((item) => Number(item.quantity || 0) > 0);
        saveLocalCart(cart);
        updateCartBadge(getCartCount(cart));
        return cart;
    }

    async function removeCartItem(name) {
        const authUser = getAuthUser();
        if (authUser && authUser.email) {
            const body = await requestJson(CART_API.remove, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    email: authUser.email,
                    name,
                }),
            });
            updateCartBadge(Number(body.count || 0));
            return body.items || [];
        }

        const cart = getLocalCart().filter((item) => item.name !== name);
        saveLocalCart(cart);
        updateCartBadge(getCartCount(cart));
        return cart;
    }

    window.CartClient = {
        getAuthUser,
        getLocalCart,
        saveLocalCart,
        getCartCount,
        updateCartBadge,
        showCartToast,
        syncBadgeFromSource,
        addProductToCart,
        updateCartItemQuantity,
        removeCartItem,
    };

    document.addEventListener("DOMContentLoaded", function () {
        syncBadgeFromSource();
    });
})();
