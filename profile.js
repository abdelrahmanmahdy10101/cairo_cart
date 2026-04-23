document.addEventListener("DOMContentLoaded", () => {
    const profileEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.profileEndpoint) ||
        "http://localhost:5001/api/auth/profile";
    const profileUpdateEndpoint =
        (window.AUTH_CONFIG && window.AUTH_CONFIG.profileUpdateEndpoint) ||
        "http://localhost:5001/api/auth/profile/update";

    const form = document.getElementById("profile-form");
    const saveBtn = document.getElementById("save-profile-btn");
    const messageBox = document.getElementById("profile-message");
    const emailInput = document.getElementById("profile-email");
    const fullNameInput = document.getElementById("profile-fullname");
    const phoneInput = document.getElementById("profile-phone");
    const addressInput = document.getElementById("profile-address");

    const errors = {
        fullName: document.getElementById("profile-fullname-error"),
        phone: document.getElementById("profile-phone-error"),
        address: document.getElementById("profile-address-error"),
    };

    const PHONE_REGEX = /^\d{8,15}$/;

    function getAuthUser() {
        const raw = localStorage.getItem("authUser") || sessionStorage.getItem("authUser");
        if (!raw) {
            return null;
        }
        try {
            return JSON.parse(raw);
        } catch {
            localStorage.removeItem("authUser");
            sessionStorage.removeItem("authUser");
            return null;
        }
    }

    function setAuthUser(user) {
        const existingLocal = localStorage.getItem("authUser");
        const existingSession = sessionStorage.getItem("authUser");
        if (existingLocal) {
            localStorage.setItem("authUser", JSON.stringify(user));
            return;
        }
        if (existingSession) {
            sessionStorage.setItem("authUser", JSON.stringify(user));
            return;
        }
        sessionStorage.setItem("authUser", JSON.stringify(user));
    }

    function setMessage(type, text) {
        messageBox.textContent = text;
        messageBox.classList.remove(
            "hidden",
            "bg-red-100",
            "text-red-700",
            "bg-green-100",
            "text-green-700"
        );
        if (type === "error") {
            messageBox.classList.add("bg-red-100", "text-red-700");
        } else {
            messageBox.classList.add("bg-green-100", "text-green-700");
        }
    }

    function clearMessage() {
        messageBox.textContent = "";
        messageBox.classList.add("hidden");
        messageBox.classList.remove("bg-red-100", "text-red-700", "bg-green-100", "text-green-700");
    }

    function setFieldError(field, text) {
        const err = errors[field];
        if (!err) {
            return;
        }
        if (!text) {
            err.textContent = "";
            err.classList.add("hidden");
            return;
        }
        err.textContent = text;
        err.classList.remove("hidden");
    }

    function clearFieldErrors() {
        setFieldError("fullName", "");
        setFieldError("phone", "");
        setFieldError("address", "");
    }

    function validateForm() {
        clearFieldErrors();
        const fullName = fullNameInput.value.trim();
        const phone = phoneInput.value.trim();
        const address = addressInput.value.trim();

        let valid = true;

        if (!fullName) {
            setFieldError("fullName", "Full name is required.");
            valid = false;
        }
        if (!phone) {
            setFieldError("phone", "Phone number is required.");
            valid = false;
        } else if (!PHONE_REGEX.test(phone)) {
            setFieldError("phone", "Phone must contain only digits and be 8 to 15 numbers.");
            valid = false;
        }
        if (!address) {
            setFieldError("address", "Address is required.");
            valid = false;
        }

        return valid;
    }

    async function loadProfile(email) {
        const response = await fetch(`${profileEndpoint}?email=${encodeURIComponent(email)}`);
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(body.message || "Unable to load profile.");
        }
        return body.user;
    }

    async function saveProfile(payload) {
        const response = await fetch(profileUpdateEndpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
        });
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
            throw new Error(body.message || "Unable to save profile.");
        }
        return body;
    }

    const authUser = getAuthUser();
    if (!authUser || !authUser.email) {
        window.location.href = "login.html";
        return;
    }

    emailInput.value = authUser.email;
    fullNameInput.value = authUser.fullName || "";

    loadProfile(authUser.email)
        .then((user) => {
            fullNameInput.value = user.fullName || "";
            phoneInput.value = user.phone || "";
            addressInput.value = user.address || "";
        })
        .catch((error) => {
            setMessage("error", error.message || "Unable to load profile details.");
        });

    form.addEventListener("submit", async (event) => {
        event.preventDefault();
        clearMessage();

        if (!validateForm()) {
            setMessage("error", "Please fix the highlighted fields before saving.");
            return;
        }

        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";

        try {
            const payload = {
                email: emailInput.value.trim().toLowerCase(),
                fullName: fullNameInput.value.trim(),
                phone: phoneInput.value.trim(),
                address: addressInput.value.trim(),
            };
            const result = await saveProfile(payload);
            setMessage("success", result.message || "Profile updated successfully.");
            if (result.user) {
                setAuthUser(result.user);
            }
        } catch (error) {
            setMessage("error", error.message || "Unable to save profile.");
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = "Save Changes";
        }
    });
});
