document.addEventListener("DOMContentLoaded", () => {
    const orderListEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.orderListEndpoint) ||
        "http://localhost:5001/api/orders/list";
    const orderCancelEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.orderCancelEndpoint) ||
        "http://localhost:5001/api/orders/cancel";
    const flashMessageKey = "ordersFlashMessage";

    const messageBox = document.getElementById("orders-message");
    const loadingState = document.getElementById("orders-loading-state");
    const emptyState = document.getElementById("orders-empty-state");
    const loginState = document.getElementById("orders-login-state");
    const ordersList = document.getElementById("orders-list");
    const ordersCount = document.getElementById("orders-count");
    const customerEmail = document.getElementById("orders-customer-email");

    function getAuthUser() {
        try {
            const raw = localStorage.getItem("authUser") || sessionStorage.getItem("authUser");
            return raw ? JSON.parse(raw) : null;
        } catch (error) {
            return null;
        }
    }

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

    async function requestJson(url) {
        const response = await fetch(url);
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(body.message || "Unable to load your orders.");
        }
        return body;
    }

    function updateAuthAvatar() {
        const authLink = document.getElementById("orders-auth-link");
        const authIcon = document.getElementById("orders-auth-icon");
        const authLabel = document.getElementById("orders-auth-label");
        const authUser = getAuthUser();

        if (!authLink || !authIcon || !authLabel) {
            return authUser;
        }

        if (authUser && authUser.fullName) {
            const initials = authUser.fullName
                .split(/\s+/)
                .filter(Boolean)
                .slice(0, 2)
                .map((part) => part[0].toUpperCase())
                .join("");
            authLink.href = "profile.html";
            authIcon.textContent = initials || "U";
            authIcon.classList.remove("material-icons");
            authIcon.classList.add("text-sm", "font-bold");
            authLabel.textContent = "Profile";
            return authUser;
        }

        authLink.href = "login.html";
        authIcon.textContent = "person_outline";
        authIcon.classList.add("material-icons");
        authIcon.classList.remove("text-sm", "font-bold");
        authLabel.textContent = "Sign In";
        return authUser;
    }

    function formatMoney(value) {
        return `EGP ${Number(value || 0).toFixed(2)}`;
    }

    function formatRemainingTime(targetDateString) {
        if (!targetDateString) {
            return "";
        }

        const now = new Date();
        const target = new Date(targetDateString);
        const diff = target.getTime() - now.getTime();

        if (Number.isNaN(target.getTime()) || diff <= 0) {
            return "expired";
        }

        const totalHours = Math.floor(diff / (1000 * 60 * 60));
        const days = Math.floor(totalHours / 24);
        const hours = totalHours % 24;

        if (days > 0) {
            return `${days}d ${hours}h remaining`;
        }

        return `${Math.max(hours, 0)}h remaining`;
    }

    async function cancelOrder(orderNumber) {
        const authUser = getAuthUser();
        const email = authUser && authUser.email ? String(authUser.email).trim().toLowerCase() : "";

        if (!email) {
            setMessage("error", "Please sign in before cancelling an order.");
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
                    orderNumber,
                }),
            });
            const body = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(body.message || "Unable to cancel this order.");
            }

            sessionStorage.setItem(flashMessageKey, "Cancelled successfully. The order was removed from your active orders list.");
            init();
        } catch (error) {
            setMessage("error", error.message || "Unable to cancel this order.");
        }
    }

    function renderOrders(orders) {
        const activeOrders = orders.filter((order) => order && order.status !== "Cancelled");

        loadingState.classList.add("hidden");
        loginState.classList.add("hidden");
        emptyState.classList.toggle("hidden", activeOrders.length !== 0);
        ordersList.classList.toggle("hidden", activeOrders.length === 0);
        ordersCount.textContent = String(activeOrders.length);

        if (!activeOrders.length) {
            emptyState.querySelector("h2").textContent = "No active orders right now";
            emptyState.querySelector("p").textContent = "Cancelled orders are removed from this list. Complete a new checkout and your next active order will appear here.";
            return;
        }

        ordersList.innerHTML = activeOrders.map((order) => {
            const createdAt = order.createdAt ? new Date(order.createdAt) : null;
            const itemCount = Array.isArray(order.items)
                ? order.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0)
                : 0;
            const firstItem = Array.isArray(order.items) && order.items.length ? order.items[0].name : "Order items";
            const timeline = order.timeline || {};
            const deliveryCountdown = formatRemainingTime(timeline.expectedDeliveryAt);
            const cancelCountdown = formatRemainingTime(timeline.cancelUntil);
            const canCancel = Boolean(timeline.canCancel);
            const cancelButton = canCancel
                ? `<button data-cancel-order="${order.orderNumber || ""}" class="inline-flex items-center justify-center gap-2 rounded-full border border-red-300 px-5 py-3 text-sm font-bold text-red-600 transition-colors hover:bg-red-50 dark:border-red-700 dark:text-red-400">
                        <span class="material-icons text-base">cancel</span>
                        Cancel Order
                   </button>`
                : `<div class="rounded-2xl bg-gray-100 px-4 py-3 text-center text-xs font-bold uppercase tracking-[0.12em] text-gray-500 dark:bg-gray-800 dark:text-gray-300">
                        Cancellation closes after 12 hours
                   </div>`;

            return `
                <article class="rounded-2xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-700 dark:bg-[#112522]">
                    <div class="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div class="space-y-3">
                            <div class="flex flex-wrap items-center gap-3">
                                <span class="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-primary">${order.status || "Processing"}</span>
                                <span class="text-xs font-semibold text-gray-500 dark:text-gray-300">${createdAt ? createdAt.toLocaleString() : "Date unavailable"}</span>
                            </div>
                            <div>
                                <h3 class="text-xl font-bold text-gray-900 dark:text-white">${order.orderNumber || "Order"}</h3>
                                <p class="mt-1 text-sm text-gray-500 dark:text-gray-300">${firstItem}${itemCount > 1 ? ` and ${itemCount - 1} more item${itemCount - 1 === 1 ? "" : "s"}` : ""}</p>
                            </div>
                            <div class="grid gap-3 sm:grid-cols-3">
                                <div>
                                    <p class="text-xs font-bold uppercase tracking-[0.18em] text-primary">Items</p>
                                    <p class="mt-1 text-sm font-semibold text-gray-900 dark:text-white">${itemCount}</p>
                                </div>
                                <div>
                                    <p class="text-xs font-bold uppercase tracking-[0.18em] text-primary">Total</p>
                                    <p class="mt-1 text-sm font-semibold text-gray-900 dark:text-white">${formatMoney(order.total)}</p>
                                </div>
                                <div>
                                    <p class="text-xs font-bold uppercase tracking-[0.18em] text-primary">Ship To</p>
                                    <p class="mt-1 text-sm font-semibold text-gray-900 dark:text-white">${(order.shippingAddress && order.shippingAddress.city) || "N/A"}</p>
                                </div>
                            </div>
                            <div class="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <p class="text-xs font-bold uppercase tracking-[0.18em] text-primary">Delivery Timer</p>
                                    <p class="mt-1 text-sm font-semibold text-gray-900 dark:text-white">${order.status === "Cancelled" ? "Cancelled" : deliveryCountdown || "Unavailable"}</p>
                                </div>
                                <div>
                                    <p class="text-xs font-bold uppercase tracking-[0.18em] text-primary">Cancel Until</p>
                                    <p class="mt-1 text-sm font-semibold text-gray-900 dark:text-white">${canCancel ? cancelCountdown : "Closed"}</p>
                                </div>
                            </div>
                        </div>
                        <div class="flex flex-col gap-3 sm:flex-row lg:flex-col lg:min-w-[180px]">
                            <a href="checkout-success.html?orderNumber=${encodeURIComponent(order.orderNumber || "")}" class="inline-flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-background-dark transition-colors hover:bg-primary-dark">
                                <span class="material-icons text-base">visibility</span>
                                View Confirmation
                            </a>
                            <a href="track-order.html?orderNumber=${encodeURIComponent(order.orderNumber || "")}" class="inline-flex items-center justify-center gap-2 rounded-full border border-gray-300 px-5 py-3 text-sm font-bold text-gray-900 transition-colors hover:border-primary hover:text-primary dark:border-gray-600 dark:text-white">
                                <span class="material-icons text-base">local_shipping</span>
                                Track Order
                            </a>
                            ${cancelButton}
                        </div>
                    </div>
                </article>
            `;
        }).join("");

        ordersList.querySelectorAll("[data-cancel-order]").forEach((button) => {
            button.addEventListener("click", () => {
                const orderNumber = button.getAttribute("data-cancel-order") || "";
                if (!orderNumber) {
                    return;
                }
                cancelOrder(orderNumber);
            });
        });
    }

    async function init() {
        clearMessage();
        const authUser = updateAuthAvatar();
        const email = authUser && authUser.email ? String(authUser.email).trim().toLowerCase() : "";
        const flashMessage = sessionStorage.getItem(flashMessageKey);

        if (flashMessage) {
            sessionStorage.removeItem(flashMessageKey);
        }

        if (window.WishlistStorage && typeof window.WishlistStorage.updateBadge === "function") {
            window.WishlistStorage.updateBadge();
        }

        customerEmail.textContent = email || "Not signed in";

        if (!email) {
            loadingState.classList.add("hidden");
            loginState.classList.remove("hidden");
            ordersCount.textContent = "0";
            return;
        }

        try {
            const result = await requestJson(`${orderListEndpoint}?email=${encodeURIComponent(email)}`);
            renderOrders(Array.isArray(result.orders) ? result.orders : []);
            const activeOrders = Array.isArray(result.orders)
                ? result.orders.filter((order) => order && order.status !== "Cancelled")
                : [];
            if (flashMessage) {
                setMessage("success", flashMessage);
            } else if (activeOrders.length) {
                setMessage("success", `Loaded ${activeOrders.length} active order${activeOrders.length === 1 ? "" : "s"} for ${email}.`);
            }
        } catch (error) {
            loadingState.classList.add("hidden");
            ordersList.classList.add("hidden");
            emptyState.classList.add("hidden");
            setMessage("error", error.message || "Unable to load your orders right now.");
        }
    }

    init();
});
