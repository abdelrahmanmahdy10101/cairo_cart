document.addEventListener("DOMContentLoaded", () => {
    const orderDetailEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.orderDetailEndpoint) ||
        "http://localhost:5001/api/orders/detail";
    const orderCancelEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.orderCancelEndpoint) ||
        "http://localhost:5001/api/orders/cancel";

    const form = document.getElementById("track-order-form");
    const orderNumberInput = document.getElementById("track-order-number");
    const orderNumberError = document.getElementById("track-order-number-error");
    const submitButton = document.getElementById("track-order-submit");
    const messageBox = document.getElementById("tracking-message");
    const emptyState = document.getElementById("tracking-empty-state");
    const resultPanel = document.getElementById("tracking-result");
    const cancelOrderButton = document.getElementById("result-cancel-order");

    const resultElements = {
        orderNumber: document.getElementById("result-order-number"),
        status: document.getElementById("result-status"),
        deliveryDate: document.getElementById("result-delivery-date"),
        statusCaption: document.getElementById("result-status-caption"),
        daysRemaining: document.getElementById("result-days-remaining"),
        createdAt: document.getElementById("result-created-at"),
        shippingAddress: document.getElementById("result-shipping-address"),
        items: document.getElementById("result-items"),
        timeline: document.getElementById("timeline-steps"),
        cancelCaption: document.getElementById("result-cancel-caption"),
    };

    const ORDER_NUMBER_REGEX = /^ORD-[A-Z0-9\-]+$/i;

    function setMessage(type, text) {
        if (!messageBox) {
            return;
        }

        messageBox.textContent = text;
        messageBox.classList.remove("hidden", "border", "border-red-200", "bg-red-100", "text-red-700", "border-green-200", "bg-green-100", "text-green-700");
        if (type === "error") {
            messageBox.classList.add("border", "border-red-200", "bg-red-100", "text-red-700");
        } else {
            messageBox.classList.add("border", "border-green-200", "bg-green-100", "text-green-700");
        }
    }

    function clearMessage() {
        if (!messageBox) {
            return;
        }
        messageBox.textContent = "";
        messageBox.classList.add("hidden");
        messageBox.classList.remove("border", "border-red-200", "bg-red-100", "text-red-700", "border-green-200", "bg-green-100", "text-green-700");
    }

    function setFieldError(text) {
        if (!orderNumberError) {
            return;
        }

        if (!text) {
            orderNumberError.textContent = "";
            orderNumberError.classList.add("hidden");
            orderNumberInput.classList.remove("border-red-500", "focus:border-red-500", "focus:ring-red-200");
            return;
        }

        orderNumberError.textContent = text;
        orderNumberError.classList.remove("hidden");
        orderNumberInput.classList.add("border-red-500", "focus:border-red-500", "focus:ring-red-200");
    }

    async function requestJson(url) {
        const response = await fetch(url);
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(body.message || "Unable to load order details.");
        }
        return body;
    }

    function getRequestedOrderNumber() {
        const params = new URLSearchParams(window.location.search);
        return params.get("orderNumber") || sessionStorage.getItem("lastOrderNumber") || "";
    }

    function getAuthUser() {
        try {
            const raw = localStorage.getItem("authUser") || sessionStorage.getItem("authUser");
            return raw ? JSON.parse(raw) : null;
        } catch (error) {
            return null;
        }
    }

    function formatRemainingTime(targetDateString) {
        if (!targetDateString) {
            return "Unavailable";
        }

        const now = new Date();
        const target = new Date(targetDateString);
        const diff = target.getTime() - now.getTime();

        if (Number.isNaN(target.getTime()) || diff <= 0) {
            return "Expired";
        }

        const totalHours = Math.floor(diff / (1000 * 60 * 60));
        const days = Math.floor(totalHours / 24);
        const hours = totalHours % 24;

        if (days > 0) {
            return `${days}d ${hours}h remaining`;
        }

        return `${Math.max(hours, 0)}h remaining`;
    }

    function renderTimeline(stepIndex) {
        const steps = Array.from(resultElements.timeline.children);
        steps.forEach((step, index) => {
            const dot = step.querySelector("div.h-4");
            const title = step.querySelector("p.font-semibold");
            const description = step.querySelector("p.text-sm");
            if (!dot || !title || !description) {
                return;
            }

            const isComplete = index < stepIndex;
            dot.classList.toggle("bg-primary", isComplete);
            dot.classList.toggle("bg-gray-300", !isComplete);
            dot.classList.toggle("dark:bg-gray-600", !isComplete);
            title.classList.toggle("text-gray-900", isComplete);
            title.classList.toggle("dark:text-white", isComplete);
            title.classList.toggle("text-gray-500", !isComplete);
            description.classList.toggle("text-gray-500", isComplete);
            description.classList.toggle("dark:text-gray-300", isComplete);
            description.classList.toggle("text-gray-400", !isComplete);
        });
    }

    async function cancelCurrentOrder(order) {
        const authUser = getAuthUser();
        const email = authUser && authUser.email ? String(authUser.email).trim().toLowerCase() : "";

        if (!email) {
            setMessage("error", "Please sign in with the same account before cancelling this order.");
            return;
        }

        try {
            const response = await fetch(orderCancelEndpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    email,
                    orderNumber: order.orderNumber,
                }),
            });
            const body = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(body.message || "Unable to cancel this order.");
            }

            setMessage("success", body.message || "Order cancelled successfully.");
            renderOrder(body.order || order);
        } catch (error) {
            setMessage("error", error.message || "Unable to cancel this order.");
        }
    }

    function renderOrder(order) {
        const timeline = order.timeline || {};
        const createdAt = order.createdAt ? new Date(order.createdAt) : null;
        const expectedDeliveryAt = timeline.expectedDeliveryAt ? new Date(timeline.expectedDeliveryAt) : null;
        const isCancelled = order.status === "Cancelled";
        const hasDelivered = order.status === "Delivered";

        emptyState.classList.add("hidden");
        resultPanel.classList.remove("hidden");

        resultElements.orderNumber.textContent = order.orderNumber || "-";
        resultElements.status.textContent = order.status || "-";
        resultElements.deliveryDate.textContent = isCancelled
            ? "Cancelled"
            : expectedDeliveryAt
                ? expectedDeliveryAt.toLocaleString()
                : "-";
        resultElements.statusCaption.textContent = timeline.statusCaption || "-";
        resultElements.createdAt.textContent = createdAt ? createdAt.toLocaleString() : "-";
        resultElements.shippingAddress.innerHTML = `
            ${order.customer.fullName || ""}<br>
            ${order.shippingAddress.addressLine1 || ""}<br>
            ${order.shippingAddress.city || ""}, ${order.shippingAddress.postalCode || ""}<br>
            ${order.shippingAddress.country || ""}
        `;

        resultElements.daysRemaining.textContent = isCancelled
            ? "Cancelled"
            : hasDelivered
                ? "Delivered"
                : formatRemainingTime(timeline.expectedDeliveryAt);

        resultElements.items.innerHTML = (order.items || []).map((item) => `
            <div class="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm dark:border-gray-700 dark:bg-[#152e2b]">
                <div class="flex items-center justify-between gap-3">
                    <p class="font-semibold text-gray-900 dark:text-white">${item.name}</p>
                    <span class="text-xs font-bold uppercase tracking-[0.18em] text-primary">Qty ${Number(item.quantity || 0)}</span>
                </div>
                <p class="mt-1 text-gray-500 dark:text-gray-300">${item.brand || "Cairo Cart"} · EGP ${Number(item.lineTotal || 0).toFixed(2)}</p>
            </div>
        `).join("");

        resultElements.cancelCaption.textContent = isCancelled
            ? "This order has already been cancelled."
            : timeline.canCancel
                ? `You can cancel this order for ${formatRemainingTime(timeline.cancelUntil)}.`
                : "The cancellation window is closed for this order.";

        if (cancelOrderButton) {
            cancelOrderButton.classList.toggle("hidden", !timeline.canCancel || isCancelled);
            cancelOrderButton.onclick = () => cancelCurrentOrder(order);
        }

        renderTimeline(Number(timeline.stepIndex || 0));
        setMessage(
            "success",
            isCancelled
                ? `Order ${order.orderNumber} has been cancelled.`
                : hasDelivered
                    ? `Order ${order.orderNumber} has reached the end of the 3-day delivery window.`
                    : `Order ${order.orderNumber} is on track for delivery within 3 days from the order time.`
        );
    }

    async function loadOrder(orderNumber) {
        clearMessage();
        setFieldError("");

        if (!orderNumber) {
            setFieldError("Please enter an order number.");
            return;
        }

        if (!ORDER_NUMBER_REGEX.test(orderNumber)) {
            setFieldError("Enter a valid Cairo Cart order number.");
            return;
        }

        submitButton.disabled = true;
        submitButton.textContent = "Checking...";

        try {
            const result = await requestJson(`${orderDetailEndpoint}?orderNumber=${encodeURIComponent(orderNumber)}`);
            renderOrder(result.order || {});
        } catch (error) {
            emptyState.classList.remove("hidden");
            resultPanel.classList.add("hidden");
            if (cancelOrderButton) {
                cancelOrderButton.classList.add("hidden");
            }
            setMessage("error", error.message || "Unable to find that order.");
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Track Order";
        }
    }

    if (orderNumberInput) {
        orderNumberInput.addEventListener("input", () => setFieldError(""));
    }

    if (form) {
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            loadOrder(orderNumberInput.value.trim().toUpperCase());
        });
    }

    const initialOrderNumber = getRequestedOrderNumber();
    if (initialOrderNumber) {
        orderNumberInput.value = initialOrderNumber.toUpperCase();
        loadOrder(orderNumberInput.value);
    }
});
