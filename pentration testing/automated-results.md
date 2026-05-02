# Automated Security Check Results

Base URL: `http://127.0.0.1:5001`

| Area | Endpoint | Test Type | Expected | Actual | Status |
|---|---|---|---|---|---|
| App entry | / | Discovery | Root page loads with helpful links and test forms | status=200, landing_text_found=yes | Pass |
| Health | /api/health | Availability | `200` with simple health JSON | status=200, body={"status": "ok"} | Pass |
| Methods | /api/auth/signin | Method handling | Direct `GET` on POST-only routes returns `405` | status=405, body={"message": "Method not allowed."} | Pass |
| Signup | /api/auth/signup | Input validation | Missing or malformed fields return `400` | status=400, message=Invalid email format. | Pass |
| Signup | /api/auth/signup | Account creation | New valid account returns `201` | status=201, message=Account created successfully. Your account is ready. | Pass |
| Signup | /api/auth/signup | Duplicate account handling | Existing email returns `409` without stack trace | status=409, message=An account with this email already exists. | Pass |
| Signin | /api/auth/signin | Input validation | Malformed email returns `400` | status=400, message=Invalid email format. | Pass |
| Signin | /api/auth/signin | Auth failure path | Wrong credentials return `401` without leaking whether the user exists | status=401, message=Invalid email or password. | Pass |
| Signin | /api/auth/signin | Valid credentials | Known good credentials return `200` | status=200, user_email=auto.security.1777483685@example.com | Pass |
| Password reset | /api/auth/password-reset/request | Enumeration resistance | Generic response does not reveal whether the email exists | existing_status=200, missing_status=200, existing_message=If the email exists, password reset instructions were sent., missing_message=If the email exists, password reset instructions were sent. | Pass |
| Profile read | /api/auth/profile | Authorization | Missing or invalid email returns `400`; unrelated user data should not be exposed | status=400, message=Valid email is required. | Pass |
| Profile update | /api/auth/profile/update | Validation | Invalid phone or blank address returns `400` | status=400, message=Phone number must contain only digits and be 8 to 15 characters. | Pass |
| Catalog search | /api/catalog/products?q= | Reflected input | Search terms are treated as plain text and not reflected unsafely | status=200, reflected_payload=no, count=0 | Pass |
| Checkout | /api/checkout/place-order | Validation | Invalid checkout fields are rejected with field-level errors | status=400, field_error_keys=['addressLine1', 'cardNumber', 'cardholderName', 'city', 'country', 'cvv', 'email', 'expiryMonth', 'expiryYear', 'fullName', 'phone', 'postalCode'] | Pass |
| Error handling | All endpoints | Information disclosure | No stack traces, DB errors, or secret values shown to end users | No traceback strings observed in automated responses | Pass |
| Product details | productdetails.html | DOM rendering | URL/query-derived values are displayed safely as text where applicable | Manual/browser-based verification still required. | Skip |
| Cart | cart.html | DOM XSS review | Stored cart values do not break layout or execute as markup | Manual/browser-based verification still required. | Skip |
| Wishlist | wishlist.html | DOM XSS review | Stored wishlist values are rendered safely | Manual/browser-based verification still required. | Skip |
| Order confirmation | checkout-success.html | Stored/DOM XSS review | Order and address fields display as data, not executable markup | Manual/browser-based verification still required. | Skip |
| Track order | track-order.html | Stored/DOM XSS review | Order details render safely | Manual/browser-based verification still required. | Skip |

## Summary

- Passed: `15`
- Failed: `0`
- Skipped: `5`
