document.addEventListener("DOMContentLoaded", () => {
    const orderDetailEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.orderDetailEndpoint) ||
        "http://localhost:5001/api/orders/detail";

    const feedback = document.getElementById("order-feedback");
    const orderNumberElement = document.getElementById("order-number");
    const copyOrderButton = document.getElementById("copy-order-number");
    const orderContactEmail = document.getElementById("order-contact-email");
    const orderItems = document.getElementById("order-items");
    const orderSubtotal = document.getElementById("order-subtotal");
    const orderShipping = document.getElementById("order-shipping");
    const orderTax = document.getElementById("order-tax");
    const orderTotal = document.getElementById("order-total");
    const shippingAddress = document.getElementById("shipping-address");
    const trackOrderLink = document.getElementById("track-order-link");

    function setFeedback(type, text) {
        if (!feedback) {
            return;
        }
        feedback.textContent = text;
        feedback.classList.remove("hidden", "bg-red-100", "text-red-700", "border-red-200", "bg-green-100", "text-green-700", "border-green-200");
        if (type === "error") {
            feedback.classList.add("border", "border-red-200", "bg-red-100", "text-red-700");
        } else {
            feedback.classList.add("border", "border-green-200", "bg-green-100", "text-green-700");
        }
    }

    function getOrderNumber() {
        const params = new URLSearchParams(window.location.search);
        return params.get("orderNumber") || sessionStorage.getItem("lastOrderNumber") || "";
    }

    async function requestJson(url) {
        const response = await fetch(url);
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(body.message || "Unable to load order details.");
        }
        return body;
    }

    function renderOrder(order) {
        const orderNumber = order.orderNumber || "";
        const createdAt = order.createdAt ? new Date(order.createdAt) : null;

        document.title = `Cairo Cart - ${orderNumber}`;
        orderNumberElement.textContent = orderNumber;
        orderContactEmail.textContent = order.customer.email || "your inbox";
        if (trackOrderLink) {
            trackOrderLink.href = `track-order.html?orderNumber=${encodeURIComponent(orderNumber)}`;
        }
        orderItems.innerHTML = (order.items || []).map((item) => `
            <div class="flex gap-3 items-center">
                <div class="w-12 h-12 bg-gray-50 rounded-md overflow-hidden flex-shrink-0">
                    <img src="${item.image || ""}" alt="${item.name}" class="w-full h-full object-contain">
                </div>
                <div class="flex-grow">
                    <p class="text-sm font-medium text-gray-900 dark:text-white line-clamp-1">${item.name}</p>
                    <p class="text-xs text-gray-500">${item.brand || "Cairo Cart"} · Qty: ${Number(item.quantity || 0)}</p>
                </div>
                <span class="text-sm font-bold">EGP ${Number(item.lineTotal || 0).toFixed(2)}</span>
            </div>
        `).join("");

        orderSubtotal.textContent = `EGP ${Number(order.subtotal || 0).toFixed(2)}`;
        orderShipping.textContent = `EGP ${Number(order.shipping || 0).toFixed(2)}`;
        orderTax.textContent = `EGP ${Number(order.tax || 0).toFixed(2)}`;
        orderTotal.textContent = `EGP ${Number(order.total || 0).toFixed(2)}`;
        shippingAddress.innerHTML = `
            ${order.customer.fullName || ""}<br>
            ${order.shippingAddress.addressLine1 || ""}<br>
            ${order.shippingAddress.city || ""}, ${order.shippingAddress.postalCode || ""}<br>
            ${order.shippingAddress.country || ""}
        `;

        if (createdAt) {
            setFeedback("success", `Order confirmed on ${createdAt.toLocaleDateString()} at ${createdAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}.`);
        }

        copyOrderButton.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(orderNumber);
                setFeedback("success", "Order number copied to clipboard.");
            } catch (error) {
                setFeedback("error", "Unable to copy the order number from this browser.");
            }
        });
    }

    async function init() {
        const orderNumber = getOrderNumber();
        if (!orderNumber) {
            setFeedback("error", "No order number was found for this confirmation page.");
            orderNumberElement.textContent = "Unavailable";
            orderItems.innerHTML = '<p class="text-sm text-gray-500 dark:text-gray-400">We could not find order data to display here.</p>';
            shippingAddress.textContent = "Order details unavailable.";
            return;
        }

        try {
            const result = await requestJson(`${orderDetailEndpoint}?orderNumber=${encodeURIComponent(orderNumber)}`);
            renderOrder(result.order || {});
        } catch (error) {
            setFeedback("error", error.message || "Unable to load order details.");
            orderNumberElement.textContent = orderNumber;
            orderItems.innerHTML = '<p class="text-sm text-gray-500 dark:text-gray-400">The order was placed, but we could not load the item summary right now.</p>';
            shippingAddress.textContent = "Shipping details unavailable.";
        }
    }

    init();
});
