# Manual Security Test Cases

Use this sheet during ZAP-assisted testing. Fill the `Actual` and `Status` columns as you go.

| Area | Page or Endpoint | Test Type | Expected Secure Result | Actual | Status |
|---|---|---|---|---|---|
| App entry | `/` | Discovery | Root page loads with helpful links and test forms |  |  |
| Health | `/api/health` | Availability | `200` with simple health JSON |  |  |
| Signup | `/api/auth/signup` | Input validation | Missing or malformed fields return `400` |  |  |
| Signup | `/api/auth/signup` | Duplicate account handling | Existing email returns `409` without stack trace |  |  |
| Signin | `/api/auth/signin` | Auth failure path | Wrong credentials return `401` without leaking whether the user exists |  |  |
| Signin | `/api/auth/signin` | Input validation | Malformed email returns `400` |  |  |
| Password reset | `/api/auth/password-reset/request` | Enumeration resistance | Generic response does not reveal whether the email exists |  |  |
| Profile read | `/api/auth/profile` | Authorization | Missing or invalid email returns `400`; unrelated user data should not be exposed |  |  |
| Profile update | `/api/auth/profile/update` | Validation | Invalid phone or blank address returns `400` |  |  |
| Catalog search | `/api/catalog/products?q=` | Reflected input | Search terms are treated as plain text and not reflected unsafely |  |  |
| Product details | `productdetails.html` | DOM rendering | URL/query-derived values are displayed safely as text where applicable |  |  |
| Cart | `cart.html` | DOM XSS review | Stored cart values do not break layout or execute as markup |  |  |
| Wishlist | `wishlist.html` | DOM XSS review | Stored wishlist values are rendered safely |  |  |
| Checkout | `checkout.html` | Validation | Invalid checkout fields are rejected with field-level errors |  |  |
| Order confirmation | `checkout-success.html` | Stored/DOM XSS review | Order and address fields display as data, not executable markup |  |  |
| Track order | `track-order.html` | Stored/DOM XSS review | Order details render safely |  |  |
| Error handling | All endpoints | Information disclosure | No stack traces, DB errors, or secret values shown to end users |  |  |
| Methods | POST-only API routes | Method handling | Direct `GET` on POST-only routes returns `405` |  |  |

## Notes

- This project is better evaluated for NoSQL-related validation weaknesses and DOM/stored XSS than for classic SQL injection.
- A `200` response alone does not prove a vulnerability. The key evidence is unsafe execution, data exposure, or auth bypass.
