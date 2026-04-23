document.addEventListener("DOMContentLoaded", () => {
    const supportEmail = "cairocart801@gmail.com";
    const form = document.getElementById("support-form");
    const messageBox = document.getElementById("support-message");
    const copyButton = document.getElementById("copy-support-email");

    const fields = {
        name: document.getElementById("support-name"),
        email: document.getElementById("support-reply-email"),
        subject: document.getElementById("support-subject"),
        orderNumber: document.getElementById("support-order-number"),
        body: document.getElementById("support-body"),
    };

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

    function buildMailtoUrl() {
        const name = fields.name.value.trim();
        const email = fields.email.value.trim();
        const subject = fields.subject.value.trim();
        const orderNumber = fields.orderNumber.value.trim();
        const body = fields.body.value.trim();

        if (!subject) {
            setMessage("error", "Please enter a subject before opening the email draft.");
            return "";
        }

        if (!body) {
            setMessage("error", "Please write a short message before opening the email draft.");
            return "";
        }

        const lines = [
            `Name: ${name || "Not provided"}`,
            `Reply Email: ${email || "Not provided"}`,
            `Order Number: ${orderNumber || "Not provided"}`,
            "",
            body,
        ];

        const params = new URLSearchParams({
            subject,
            body: lines.join("\n"),
        });

        return `mailto:${supportEmail}?${params.toString()}`;
    }

    if (copyButton) {
        copyButton.addEventListener("click", async () => {
            try {
                await navigator.clipboard.writeText(supportEmail);
                setMessage("success", "Cairo Cart support email copied to clipboard.");
            } catch (error) {
                setMessage("error", "Unable to copy the support email from this browser.");
            }
        });
    }

    if (form) {
        form.addEventListener("submit", (event) => {
            event.preventDefault();
            const mailtoUrl = buildMailtoUrl();
            if (!mailtoUrl) {
                return;
            }

            setMessage("success", "Your email draft is opening. Send it from your inbox to contact Cairo Cart.");
            window.location.href = mailtoUrl;
        });
    }
});
