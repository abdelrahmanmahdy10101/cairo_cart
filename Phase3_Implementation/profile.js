// ============================================================
// Profile Logic – Validation (Pure Functions)
// ============================================================

const PHONE_REGEX = /^\d{8,15}$/;

/**
 * Validates profile update form values.
 * @param {string} fullName
 * @param {string} phone
 * @param {string} address
 * @returns {{ isValid: boolean, errors: object }}
 */
function validateProfile(fullName, phone, address) {
    const errors = {};
    let isValid = true;

    if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
        errors.fullName = "Full name is required.";
        isValid = false;
    }

    if (!phone || typeof phone !== 'string' || !phone.trim()) {
        errors.phone = "Phone number is required.";
        isValid = false;
    } else if (!PHONE_REGEX.test(phone.trim())) {
        errors.phone = "Phone must contain only digits and be 8 to 15 numbers.";
        isValid = false;
    }

    if (!address || typeof address !== 'string' || !address.trim()) {
        errors.address = "Address is required.";
        isValid = false;
    }

    return { isValid, errors };
}

module.exports = { validateProfile, PHONE_REGEX };
