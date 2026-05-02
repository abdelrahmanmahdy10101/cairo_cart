// ============================================================
// Support Logic – Mailto Builder (Pure Functions)
// ============================================================

/**
 * Builds a mailto URL for the support form.
 * @param {object} fields - { name, email, subject, orderNumber, body }
 * @param {string} supportEmail - The support email address
 * @returns {{ url: string, error: string }}
 */
function buildMailtoUrl(fields, supportEmail) {
    const name = (fields.name || "").trim();
    const email = (fields.email || "").trim();
    const subject = (fields.subject || "").trim();
    const orderNumber = (fields.orderNumber || "").trim();
    const body = (fields.body || "").trim();

    if (!subject) {
        return { url: "", error: "Please enter a subject before opening the email draft." };
    }

    if (!body) {
        return { url: "", error: "Please write a short message before opening the email draft." };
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

    return { url: `mailto:${supportEmail}?${params.toString()}`, error: "" };
}

module.exports = { buildMailtoUrl };
