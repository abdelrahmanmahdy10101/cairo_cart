// ============================================================
// Orders Logic – Money Formatting & Time Remaining (Pure Functions)
// ============================================================

/**
 * Formats a numeric value as Egyptian Pounds with 2 decimal places.
 * @param {number|string} value
 * @returns {string}
 */
function formatMoney(value) {
    return `EGP ${Number(value || 0).toFixed(2)}`;
}

/**
 * Calculates the remaining time from now until a target date.
 * Returns a human-readable string like "2d 5h remaining" or "expired".
 * @param {string} targetDateString - ISO date string
 * @returns {string}
 */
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

/**
 * Filters active orders from an orders array.
 * @param {Array} orders
 * @returns {Array}
 */
function getActiveOrders(orders) {
    if (!Array.isArray(orders)) {
        return [];
    }
    return orders.filter(order => order && order.status !== "Cancelled");
}

/**
 * Calculates total item count from an order's items array.
 * @param {Array} items
 * @returns {number}
 */
function getOrderItemCount(items) {
    if (!Array.isArray(items)) {
        return 0;
    }
    return items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
}

module.exports = { formatMoney, formatRemainingTime, getActiveOrders, getOrderItemCount };
