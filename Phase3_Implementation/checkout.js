// ============================================================
// Checkout Logic – Form Validation, Card Validation (Pure Functions)
// ============================================================

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^\d{8,15}$/;
const POSTAL_CODE_REGEX = /^[A-Za-z0-9\-\s]{3,12}$/;

/**
 * Strips all non-digit characters from a card number string.
 */
function normalizeCardNumber(value) {
    return String(value || "").replace(/[^\d]/g, "");
}

/**
 * Formats a card number string into groups of 4 digits.
 */
function formatCardNumber(value) {
    return normalizeCardNumber(value).slice(0, 19).replace(/(.{4})/g, "$1 ").trim();
}

/**
 * Validates a card number using the Luhn algorithm.
 */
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

/**
 * Validates all checkout form values.
 * @param {object} values - The form values to validate
 * @returns {{ isValid: boolean, errors: object }}
 */
function validateCheckout(values) {
    const errors = {};
    let isValid = true;

    if (!values.fullName) { errors.fullName = "Full name is required."; isValid = false; }
    if (!values.email) { errors.email = "Email address is required."; isValid = false; }
    else if (!EMAIL_REGEX.test(values.email)) { errors.email = "Enter a valid email address."; isValid = false; }
    if (!values.phone) { errors.phone = "Phone number is required."; isValid = false; }
    else if (!PHONE_REGEX.test(values.phone)) { errors.phone = "Phone number must contain 8 to 15 digits."; isValid = false; }
    if (!values.addressLine1) { errors.addressLine1 = "Address line is required."; isValid = false; }
    if (!values.city) { errors.city = "City is required."; isValid = false; }
    if (!values.postalCode) { errors.postalCode = "Postal code is required."; isValid = false; }
    else if (!POSTAL_CODE_REGEX.test(values.postalCode)) { errors.postalCode = "Enter a valid postal code."; isValid = false; }
    if (!values.country) { errors.country = "Country is required."; isValid = false; }
    if (!values.paymentMethod) { errors.paymentMethod = "Please choose a payment method."; isValid = false; }

    if (values.paymentMethod === "card") {
        if (!values.cardholderName) { errors.cardholderName = "Cardholder name is required."; isValid = false; }
        if (!values.cardNumber) { errors.cardNumber = "Card number is required."; isValid = false; }
        else if (values.cardNumber.length < 13 || values.cardNumber.length > 19 || !luhnIsValid(values.cardNumber)) {
            errors.cardNumber = "Enter a valid card number."; isValid = false;
        }

        const month = Number(values.expiryMonth);
        let year = Number(values.expiryYear);
        if (!values.expiryMonth) { errors.expiryMonth = "Expiry month is required."; isValid = false; }
        else if (!Number.isInteger(month) || month < 1 || month > 12) {
            errors.expiryMonth = "Expiry month must be between 1 and 12."; isValid = false;
        }
        if (!values.expiryYear) { errors.expiryYear = "Expiry year is required."; isValid = false; }
        else {
            if (year < 100) year += 2000;
            if (!Number.isInteger(year) || year < 2000) {
                errors.expiryYear = "Enter a valid expiry year."; isValid = false;
            } else {
                const now = new Date();
                if (year < now.getFullYear() || (year === now.getFullYear() && month < now.getMonth() + 1)) {
                    errors.expiryYear = "Card expiry date has passed."; isValid = false;
                }
            }
        }

        if (!values.cvv) { errors.cvv = "CVV is required."; isValid = false; }
        else if (!/^\d{3,4}$/.test(values.cvv)) { errors.cvv = "CVV must be 3 or 4 digits."; isValid = false; }
    }

    return { isValid, errors };
}

module.exports = {
    normalizeCardNumber,
    formatCardNumber,
    luhnIsValid,
    validateCheckout,
    EMAIL_REGEX,
    PHONE_REGEX,
    POSTAL_CODE_REGEX
};
