// ============================================================
// Auth Logic – Sign Up & Sign In Validation (Pure Functions)
// ============================================================

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

/**
 * Validates sign-up inputs.
 * @param {string} fullname
 * @param {string} email
 * @param {string} password
 * @returns {{ isValid: boolean, errors: object }}
 */
function validateSignup(fullname, email, password) {
    const errors = {};
    let isValid = true;

    if (!fullname || typeof fullname !== 'string' || !fullname.trim()) {
        errors.fullname = 'Full name is required.';
        isValid = false;
    }

    if (!email || typeof email !== 'string' || !email.trim()) {
        errors.email = 'Email address is required.';
        isValid = false;
    } else if (!EMAIL_REGEX.test(email.trim())) {
        errors.email = 'Enter a valid email format (example@domain.com).';
        isValid = false;
    }

    if (!password) {
        errors.password = 'Password is required.';
        isValid = false;
    } else if (!STRONG_PASSWORD_REGEX.test(password)) {
        errors.password = 'Password must be at least 8 characters with uppercase, lowercase, number, and special character.';
        isValid = false;
    }

    return { isValid, errors };
}

/**
 * Validates sign-in inputs.
 * @param {string} email
 * @param {string} password
 * @returns {{ isValid: boolean, errors: object }}
 */
function validateSignin(email, password) {
    const errors = {};
    let isValid = true;

    if (!email || typeof email !== 'string' || !email.trim()) {
        errors.email = 'Email address is required.';
        isValid = false;
    } else if (!EMAIL_REGEX.test(email.trim())) {
        errors.email = 'Enter a valid email format (example@domain.com).';
        isValid = false;
    }

    if (!password) {
        errors.password = 'Password is required.';
        isValid = false;
    }

    return { isValid, errors };
}

module.exports = { validateSignup, validateSignin, EMAIL_REGEX, STRONG_PASSWORD_REGEX };
