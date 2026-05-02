// ============================================================
// OTP & Reset Password Logic (Pure Functions)
// ============================================================

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

/**
 * Validates the email for the password reset request step.
 * @param {string} email
 * @returns {{ isValid: boolean, error: string }}
 */
function validateResetEmail(email) {
    if (!email || typeof email !== 'string' || !email.trim()) {
        return { isValid: false, error: "Please enter a valid email address." };
    }
    if (!EMAIL_REGEX.test(email.trim())) {
        return { isValid: false, error: "Please enter a valid email address." };
    }
    return { isValid: true, error: "" };
}

/**
 * Validates the OTP verification step.
 * @param {string} email
 * @param {string} otp
 * @returns {{ isValid: boolean, error: string }}
 */
function validateOtp(email, otp) {
    if (!email || !EMAIL_REGEX.test(email.trim())) {
        return { isValid: false, error: "Please request a reset code using a valid email first." };
    }
    if (!otp || typeof otp !== 'string' || !otp.trim()) {
        return { isValid: false, error: "Please enter the OTP." };
    }
    return { isValid: true, error: "" };
}

/**
 * Validates the new password and confirmation for the final reset step.
 * @param {string} password
 * @param {string} confirmPassword
 * @param {boolean} otpVerified - Whether OTP has been verified first
 * @returns {{ isValid: boolean, error: string }}
 */
function validateNewPassword(password, confirmPassword, otpVerified) {
    if (!otpVerified) {
        return { isValid: false, error: "Please verify OTP before setting a new password." };
    }
    if (!password || !STRONG_PASSWORD_REGEX.test(password)) {
        return {
            isValid: false,
            error: "Password must be at least 8 characters and include uppercase, lowercase, number, and special character."
        };
    }
    if (password !== confirmPassword) {
        return { isValid: false, error: "Password confirmation does not match." };
    }
    return { isValid: true, error: "" };
}

module.exports = { validateResetEmail, validateOtp, validateNewPassword, EMAIL_REGEX, STRONG_PASSWORD_REGEX };
