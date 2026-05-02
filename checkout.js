document.addEventListener("DOMContentLoaded", () => {
    const checkoutSummaryEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.checkoutSummaryEndpoint) ||
        "http://localhost:5001/api/checkout/summary";
    const checkoutPlaceOrderEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.checkoutPlaceOrderEndpoint) ||
        "http://localhost:5001/api/checkout/place-order";
    const profileEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.profileEndpoint) ||
        "http://localhost:5001/api/auth/profile";

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const PHONE_REGEX = /^\d{8,15}$/;
    const POSTAL_CODE_REGEX = /^[A-Za-z0-9\-\s]{3,12}$/;

    const fields = {
        paymentMethod: document.querySelector('input[name="payment-method"]:checked'),
        fullName: document.getElementById("full-name"),
        email: document.getElementById("email"),
        phone: document.getElementById("phone"),
        addressLine1: document.getElementById("address-line1"),
        city: document.getElementById("city"),
        postalCode: document.getElementById("postal-code"),
        country: document.getElementById("country"),
        cardholderName: document.getElementById("cardholder-name"),
        cardNumber: document.getElementById("card-number"),
        expiryMonth: document.getElementById("expiry-month"),
        expiryYear: document.getElementById("expiry-year"),
        cvv: document.getElementById("cvv"),
    };

    const errors = {
        paymentMethod: document.getElementById("payment-method-error"),
        fullName: document.getElementById("full-name-error"),
        email: document.getElementById("email-error"),
        phone: document.getElementById("phone-error"),
        addressLine1: document.getElementById("address-line1-error"),
        city: document.getElementById("city-error"),
        postalCode: document.getElementById("postal-code-error"),
        country: document.getElementById("country-error"),
        cardholderName: document.getElementById("cardholder-name-error"),
        cardNumber: document.getElementById("card-number-error"),
        expiryMonth: document.getElementById("expiry-month-error"),
        expiryYear: document.getElementById("expiry-year-error"),
        cvv: document.getElementById("cvv-error"),
    };

    const messageBox = document.getElementById("checkout-message");
    const summaryState = document.getElementById("checkout-summary-state");
    const summaryDetails = document.getElementById("checkout-summary-details");
    const checkoutItems = document.getElementById("checkout-items");
    const placeOrderButton = document.getElementById("place-order-button");
    const paymentBadge = document.getElementById("payment-badge");
    const paymentCardFields = document.getElementById("payment-card-fields");

    let checkoutSummary = null;
    let authUser = getAuthUser();

    function getAuthUser() {
        try {
            const raw = localStorage.getItem("authUser") || sessionStorage.getItem("authUser");
            return raw ? JSON.parse(raw) : null;
        } catch (error) {
            return null;
        }
    }

    function getGuestCartItems() {
        if (window.CartClient && typeof window.CartClient.getLocalCart === "function") {
            return window.CartClient.getLocalCart();
        }

        try {
            return JSON.parse(localStorage.getItem("cart")) || [];
        } catch (error) {
            return [];
        }
    }

    function setMessage(type, text) {
        if (!messageBox) {
            return;
        }

        messageBox.textContent = text;
        messageBox.classList.remove("hidden", "bg-red-100", "text-red-700", "border-red-200", "bg-green-100", "text-green-700", "border-green-200");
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

    function setFieldError(key, message) {
        const field = fields[key];
        const error = errors[key];
        if (!field || !error) {
            return;
        }

        if (!message) {
            error.textContent = "";
            error.classList.add("hidden");
            field.classList.remove("border-red-500", "focus:border-red-500", "focus:ring-red-200");
            field.removeAttribute("aria-invalid");
            return;
        }

        error.textContent = message;
        error.classList.remove("hidden");
        field.classList.add("border-red-500", "focus:border-red-500", "focus:ring-red-200");
        field.setAttribute("aria-invalid", "true");
    }

    function clearFieldErrors() {
        Object.keys(errors).forEach((key) => setFieldError(key, ""));
    }

    function requestJson(url, options) {
        return fetch(url, options).then(async (response) => {
            const body = await response.json().catch(() => ({}));
            if (!response.ok) {
                const error = new Error(body.message || "Request failed.");
                error.status = response.status;
                error.body = body;
                throw error;
            }
            return body;
        });
    }

    function normalizeCardNumber(value) {
        return String(value || "").replace(/[^\d]/g, "");
    }

    function getSelectedPaymentMethod() {
        const selected = document.querySelector('input[name="payment-method"]:checked');
        return selected ? selected.value : "";
    }

    function isCardPaymentSelected() {
        return getSelectedPaymentMethod() === "card";
    }

    function syncPaymentMethodUI() {
        const isCardPayment = isCardPaymentSelected();

        if (paymentCardFields) {
            paymentCardFields.classList.toggle("hidden", !isCardPayment);
        }

        if (paymentBadge) {
            const label = paymentBadge.lastChild;
            if (label && label.nodeType === Node.TEXT_NODE) {
                label.textContent = isCardPayment ? " Card payment" : " Cash on delivery";
            } else {
                paymentBadge.innerHTML = `
                    <span class="material-icons text-sm text-primary">${isCardPayment ? "credit_card" : "payments"}</span>
                    ${isCardPayment ? "Card payment" : "Cash on delivery"}
                `;
            }
        }
    }

    function formatCardNumber(value) {
        return normalizeCardNumber(value).slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
    }

    function luhnIsValid(cardNumber) {
        const digits = normalizeCardNumber(cardNumber).split("").map(Number);
        if (digits.length < 13) {
            return false;
        }

        let checksum = 0;
        const parity = digits.length % 2;
        digits.forEach((digit, index) => {
            let current = digit;
            if (index % 2 === parity) {
                current *= 2;
                if (current > 9) {
                    current -= 9;
                }
            }
            checksum += current;
        });
        return checksum % 10 === 0;
    }

    function getPayloadItems() {
        if (authUser && authUser.email) {
            return [];
        }
        return getGuestCartItems().map((item) => ({
            name: item.name,
            category: item.category || "",
            quantity: Number(item.quantity || 0),
        }));
    }

    function buildSummaryPayload() {
        if (authUser && authUser.email) {
            return { email: authUser.email };
        }
        return { items: getPayloadItems() };
    }

    async function hasCheckoutItems() {
        if (authUser && authUser.email && window.CartClient && typeof window.CartClient.syncBadgeFromSource === "function") {
            const serverCartItems = await window.CartClient.syncBadgeFromSource();
            return Array.isArray(serverCartItems) && serverCartItems.length > 0;
        }

        const guestItems = getPayloadItems();
        return Array.isArray(guestItems) && guestItems.length > 0;
    }

    function renderSummary(summary) {
        checkoutSummary = summary;
        summaryState.classList.add("hidden");
        summaryDetails.classList.remove("hidden");

        checkoutItems.innerHTML = summary.items.map((item) => `
            <article class="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3">
                <div class="h-16 w-16 overflow-hidden rounded-xl bg-white/10">
                    <img src="${item.image || ""}" alt="${item.name}" class="h-full w-full object-contain">
                </div>
                <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-semibold text-white">${item.name}</p>
                    <p class="mt-1 text-xs text-gray-300">${item.brand || "Cairo Cart"} · Qty ${Number(item.quantity || 0)}</p>
                </div>
                <div class="text-right">
                    <p class="text-sm font-bold text-white">EGP ${Number(item.lineTotal || 0).toFixed(2)}</p>
                    <p class="mt-1 text-[11px] text-gray-300">EGP ${Number(item.price || 0).toFixed(2)} each</p>
                </div>
            </article>
        `).join("");

        document.getElementById("summary-count").textContent = String(summary.count || 0);
        document.getElementById("summary-subtotal").textContent = `EGP ${Number(summary.subtotal || 0).toFixed(2)}`;
        document.getElementById("summary-shipping").textContent = `EGP ${Number(summary.shipping || 0).toFixed(2)}`;
        document.getElementById("summary-tax").textContent = `EGP ${Number(summary.tax || 0).toFixed(2)}`;
        document.getElementById("summary-total").textContent = `EGP ${Number(summary.total || 0).toFixed(2)}`;
        placeOrderButton.disabled = false;
    }

    function renderSummaryError(message) {
        checkoutSummary = null;
        summaryDetails.classList.add("hidden");
        summaryState.classList.remove("hidden");
        summaryState.innerHTML = `
            <div class="space-y-3">
                <p class="font-semibold text-white">Checkout unavailable</p>
                <p class="text-sm text-gray-300">${message}</p>
                <a href="cart.html" class="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-primary transition-colors hover:border-primary/60">
                    <span class="material-icons text-sm">shopping_cart</span>
                    Return to cart
                </a>
            </div>
        `;
        placeOrderButton.disabled = true;
    }

    async function loadCheckoutSummary() {
        summaryState.classList.remove("hidden");
        summaryDetails.classList.add("hidden");
        placeOrderButton.disabled = true;
        summaryState.textContent = "Loading your order summary...";

        try {
            const hasItems = await hasCheckoutItems();
            if (!hasItems) {
                renderSummaryError("Your cart is empty. Add products before continuing to checkout.");
                return;
            }

            const summary = await requestJson(checkoutSummaryEndpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(buildSummaryPayload()),
            });
            renderSummary(summary);
        } catch (error) {
            renderSummaryError(error.message || "We could not load your cart summary.");
        }
    }

    async function preloadProfileData() {
        if (!authUser || !authUser.email) {
            if (!fields.country.value.trim()) {
                fields.country.value = "Egypt";
            }
            return;
        }

        fields.fullName.value = authUser.fullName || "";
        fields.email.value = authUser.email || "";
        fields.email.readOnly = true;
        fields.email.classList.add("cursor-not-allowed", "bg-gray-100");

        try {
            const response = await requestJson(`${profileEndpoint}?email=${encodeURIComponent(authUser.email)}`);
            const user = response.user || {};
            fields.fullName.value = user.fullName || fields.fullName.value;
            fields.phone.value = user.phone || "";
            fields.addressLine1.value = user.address || "";
            if (!fields.country.value.trim()) {
                fields.country.value = "Egypt";
            }
        } catch (error) {
            if (!fields.country.value.trim()) {
                fields.country.value = "Egypt";
            }
        }
    }

    function collectFormValues() {
        return {
            paymentMethod: getSelectedPaymentMethod(),
            fullName: fields.fullName.value.trim(),
            email: fields.email.value.trim().toLowerCase(),
            phone: fields.phone.value.trim(),
            addressLine1: fields.addressLine1.value.trim(),
            city: fields.city.value.trim(),
            postalCode: fields.postalCode.value.trim(),
            country: fields.country.value.trim(),
            cardholderName: fields.cardholderName.value.trim(),
            cardNumber: normalizeCardNumber(fields.cardNumber.value),
            expiryMonth: fields.expiryMonth.value.trim(),
            expiryYear: fields.expiryYear.value.trim(),
            cvv: fields.cvv.value.trim(),
        };
    }

    function validateForm(values) {
        clearFieldErrors();
        let valid = true;

        if (!values.fullName) {
            setFieldError("fullName", "Full name is required.");
            valid = false;
        }
        if (!values.email) {
            setFieldError("email", "Email address is required.");
            valid = false;
        } else if (!EMAIL_REGEX.test(values.email)) {
            setFieldError("email", "Enter a valid email address.");
            valid = false;
        }
        if (!values.phone) {
            setFieldError("phone", "Phone number is required.");
            valid = false;
        } else if (!PHONE_REGEX.test(values.phone)) {
            setFieldError("phone", "Phone number must contain 8 to 15 digits.");
            valid = false;
        }
        if (!values.addressLine1) {
            setFieldError("addressLine1", "Address line is required.");
            valid = false;
        }
        if (!values.city) {
            setFieldError("city", "City is required.");
            valid = false;
        }
        if (!values.postalCode) {
            setFieldError("postalCode", "Postal code is required.");
            valid = false;
        } else if (!POSTAL_CODE_REGEX.test(values.postalCode)) {
            setFieldError("postalCode", "Enter a valid postal code.");
            valid = false;
        }
        if (!values.country) {
            setFieldError("country", "Country is required.");
            valid = false;
        }
        if (!values.paymentMethod) {
            setFieldError("paymentMethod", "Please choose a payment method.");
            valid = false;
        }

        if (values.paymentMethod === "card") {
            if (!values.cardholderName) {
                setFieldError("cardholderName", "Cardholder name is required.");
                valid = false;
            }
            if (!values.cardNumber) {
                setFieldError("cardNumber", "Card number is required.");
                valid = false;
            } else if (values.cardNumber.length < 13 || values.cardNumber.length > 19 || !luhnIsValid(values.cardNumber)) {
                setFieldError("cardNumber", "Enter a valid card number.");
                valid = false;
            }

            const month = Number(values.expiryMonth);
            let year = Number(values.expiryYear);
            if (!values.expiryMonth) {
                setFieldError("expiryMonth", "Expiry month is required.");
                valid = false;
            } else if (!Number.isInteger(month) || month < 1 || month > 12) {
                setFieldError("expiryMonth", "Expiry month must be between 1 and 12.");
                valid = false;
            }
            if (!values.expiryYear) {
                setFieldError("expiryYear", "Expiry year is required.");
                valid = false;
            } else {
                if (year < 100) {
                    year += 2000;
                }
                if (!Number.isInteger(year) || year < 2000) {
                    setFieldError("expiryYear", "Enter a valid expiry year.");
                    valid = false;
                } else {
                    const now = new Date();
                    const currentYear = now.getFullYear();
                    const currentMonth = now.getMonth() + 1;
                    if (year < currentYear || (year === currentYear && month < currentMonth)) {
                        setFieldError("expiryYear", "Card expiry date has passed.");
                        valid = false;
                    }
                }
            }

            if (!values.cvv) {
                setFieldError("cvv", "CVV is required.");
                valid = false;
            } else if (!/^\d{3,4}$/.test(values.cvv)) {
                setFieldError("cvv", "CVV must be 3 or 4 digits.");
                valid = false;
            }
        } else {
            setFieldError("cardholderName", "");
            setFieldError("cardNumber", "");
            setFieldError("expiryMonth", "");
            setFieldError("expiryYear", "");
            setFieldError("cvv", "");
        }

        return valid;
    }

    function buildOrderPayload(values) {
        const payload = {
            ...values,
            items: getPayloadItems(),
        };

        if (values.paymentMethod !== "card") {
            payload.cardholderName = "";
            payload.cardNumber = "";
            payload.expiryMonth = "";
            payload.expiryYear = "";
            payload.cvv = "";
        }

        if (authUser && authUser.email) {
            payload.email = authUser.email;
        }

        return payload;
    }

    async function placeOrder() {
        clearMessage();

        if (!checkoutSummary || !Array.isArray(checkoutSummary.items) || checkoutSummary.items.length === 0) {
            setMessage("error", "Your order summary is empty. Please return to the cart and try again.");
            return;
        }

        const values = collectFormValues();
        if (!validateForm(values)) {
            setMessage("error", "Please fix the highlighted checkout fields before placing the order.");
            return;
        }

        placeOrderButton.disabled = true;
        placeOrderButton.textContent = "Placing Order...";

        try {
            const payload = buildOrderPayload(values);

            const result = await requestJson(checkoutPlaceOrderEndpoint, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(payload),
            });

            sessionStorage.setItem("lastOrderNumber", result.order.orderNumber);
            if (window.CartClient) {
                window.CartClient.saveLocalCart([]);
                window.CartClient.updateCartBadge(0);
            } else {
                localStorage.removeItem("cart");
            }

            window.location.href = `checkout-success.html?orderNumber=${encodeURIComponent(result.order.orderNumber)}`;
        } catch (error) {
            const fieldErrors = error.body && error.body.fieldErrors;
            if (fieldErrors) {
                Object.keys(fieldErrors).forEach((key) => setFieldError(key, fieldErrors[key]));
            }
            setMessage("error", error.message || "Unable to place order right now.");
        } finally {
            placeOrderButton.disabled = !checkoutSummary;
            placeOrderButton.textContent = "Place Order";
        }
    }

    function attachFieldBehaviors() {
        Object.keys(fields).forEach((key) => {
            const field = fields[key];
            if (!field) {
                return;
            }
            field.addEventListener("input", () => {
                if (errors[key] && !errors[key].classList.contains("hidden")) {
                    setFieldError(key, "");
                }
            });
        });

        document.querySelectorAll('input[name="payment-method"]').forEach((input) => {
            input.addEventListener("change", () => {
                setFieldError("paymentMethod", "");
                syncPaymentMethodUI();
            });
        });

        fields.cardNumber.addEventListener("input", () => {
            fields.cardNumber.value = formatCardNumber(fields.cardNumber.value);
        });

        fields.expiryMonth.addEventListener("input", () => {
            fields.expiryMonth.value = fields.expiryMonth.value.replace(/[^\d]/g, "").slice(0, 2);
        });

        fields.expiryYear.addEventListener("input", () => {
            fields.expiryYear.value = fields.expiryYear.value.replace(/[^\d]/g, "").slice(0, 4);
        });

        fields.cvv.addEventListener("input", () => {
            fields.cvv.value = fields.cvv.value.replace(/[^\d]/g, "").slice(0, 4);
        });
    }

    attachFieldBehaviors();
    syncPaymentMethodUI();
    preloadProfileData();
    loadCheckoutSummary();

    placeOrderButton.addEventListener("click", placeOrder);
});
