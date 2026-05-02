// ============================================================
// Track Order Logic – Order Number Validation (Pure Functions)
// ============================================================

const ORDER_NUMBER_REGEX = /^ORD-[A-Z0-9\-]+$/i;

/**
 * Validates an order number string.
 * @param {string} orderNumber
 * @returns {{ isValid: boolean, error: string }}
 */
function validateOrderNumber(orderNumber) {
    if (!orderNumber || typeof orderNumber !== 'string' || !orderNumber.trim()) {
        return { isValid: false, error: "Please enter an order number." };
    }

    if (!ORDER_NUMBER_REGEX.test(orderNumber.trim())) {
        return { isValid: false, error: "Enter a valid Cairo Cart order number." };
    }

    return { isValid: true, error: "" };
}

/**
 * Formats the remaining time string for tracking display.
 * Same as orders.js but returns "Unavailable" instead of empty string.
 * @param {string} targetDateString
 * @returns {string}
 */
function formatTrackingTime(targetDateString) {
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

module.exports = { validateOrderNumber, formatTrackingTime, ORDER_NUMBER_REGEX };
