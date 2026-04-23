document.addEventListener("DOMContentLoaded", () => {
    const requestEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.resetRequestEndpoint) ||
        "http://localhost:5001/api/auth/password-reset/request";
    const verifyEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.resetVerifyEndpoint) ||
        "http://localhost:5001/api/auth/password-reset/verify-otp";
    const confirmEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.resetConfirmEndpoint) ||
        "http://localhost:5001/api/auth/password-reset/confirm";

    const requestEmail = document.getElementById("request-email");
    const otpEmail = document.getElementById("otp-email");
    const otpCode = document.getElementById("otp-code");
    const newPassword = document.getElementById("new-password");
    const confirmPassword = document.getElementById("confirm-password");
    const requestBtn = document.getElementById("request-btn");
    const verifyBtn = document.getElementById("verify-btn");
    const resetBtn = document.getElementById("reset-btn");
    const stepOtp = document.getElementById("step-otp");
    const stepReset = document.getElementById("step-reset");
    const resetMessage = document.getElementById("reset-message");

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/;

    let otpVerified = false;

    function setMessage(type, message) {
        resetMessage.textContent = message;
        resetMessage.classList.remove(
            "hidden",
            "bg-red-100",
            "text-red-700",
            "bg-green-100",
            "text-green-700"
        );
        if (type === "error") {
            resetMessage.classList.add("bg-red-100", "text-red-700");
        } else {
            resetMessage.classList.add("bg-green-100", "text-green-700");
        }
    }

    function clearMessage() {
        resetMessage.textContent = "";
        resetMessage.classList.add("hidden");
        resetMessage.classList.remove("bg-red-100", "text-red-700", "bg-green-100", "text-green-700");
    }

    function enableSection(sectionElement) {
        sectionElement.classList.remove("opacity-60", "pointer-events-none");
    }

    async function postJson(url, payload) {
        const response = await fetch(url, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });
        const responseBody = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(responseBody.message || "Request failed.");
        }
        return responseBody;
    }

    requestBtn.addEventListener("click", async () => {
        clearMessage();
        const email = requestEmail.value.trim().toLowerCase();
        if (!email || !EMAIL_REGEX.test(email)) {
            setMessage("error", "Please enter a valid email address.");
            return;
        }

        requestBtn.disabled = true;
        requestBtn.textContent = "Sending...";

        try {
            const result = await postJson(requestEndpoint, { email });
            otpEmail.value = email;
            enableSection(stepOtp);
            setMessage("success", result.message || "If the email exists, reset instructions were sent.");
        } catch (error) {
            setMessage("error", error.message || "Unable to process request right now.");
        } finally {
            requestBtn.disabled = false;
            requestBtn.textContent = "Send Reset Instructions";
        }
    });

    verifyBtn.addEventListener("click", async () => {
        clearMessage();
        const email = otpEmail.value.trim().toLowerCase();
        const otp = otpCode.value.trim();

        if (!email || !EMAIL_REGEX.test(email)) {
            setMessage("error", "Please request a reset code using a valid email first.");
            return;
        }
        if (!otp) {
            setMessage("error", "Please enter the OTP.");
            return;
        }

        verifyBtn.disabled = true;
        verifyBtn.textContent = "Verifying...";

        try {
            const result = await postJson(verifyEndpoint, { email, otp });
            otpVerified = true;
            enableSection(stepReset);
            setMessage("success", result.message || "OTP verified. You can now set a new password.");
        } catch (error) {
            otpVerified = false;
            setMessage("error", error.message || "Invalid or expired OTP.");
        } finally {
            verifyBtn.disabled = false;
            verifyBtn.textContent = "Verify OTP";
        }
    });

    resetBtn.addEventListener("click", async () => {
        clearMessage();
        const email = otpEmail.value.trim().toLowerCase();
        const otp = otpCode.value.trim();
        const password = newPassword.value;
        const passwordConfirm = confirmPassword.value;

        if (!otpVerified) {
            setMessage("error", "Please verify OTP before setting a new password.");
            return;
        }
        if (!password || !STRONG_PASSWORD_REGEX.test(password)) {
            setMessage(
                "error",
                "Password must be at least 8 characters and include uppercase, lowercase, number, and special character."
            );
            return;
        }
        if (password !== passwordConfirm) {
            setMessage("error", "Password confirmation does not match.");
            return;
        }

        resetBtn.disabled = true;
        resetBtn.textContent = "Updating...";

        try {
            const result = await postJson(confirmEndpoint, {
                email,
                otp,
                newPassword: password,
            });
            setMessage("success", result.message || "Password reset successful. You can now sign in.");
            setTimeout(() => {
                window.location.href = "login.html";
            }, 1200);
        } catch (error) {
            setMessage("error", error.message || "Unable to reset password right now.");
        } finally {
            resetBtn.disabled = false;
            resetBtn.textContent = "Update Password";
        }
    });

    const emailFromQuery = new URLSearchParams(window.location.search).get("email");
    if (emailFromQuery && EMAIL_REGEX.test(emailFromQuery)) {
        requestEmail.value = emailFromQuery;
        otpEmail.value = emailFromQuery;
        enableSection(stepOtp);
    }
});
