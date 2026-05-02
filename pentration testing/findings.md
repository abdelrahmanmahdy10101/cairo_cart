# Preliminary Findings

These findings come from source review and should be validated in the running app.

## 1. Likely Stored or DOM XSS Risk In Order Views

Why it matters:
- Checkout values such as shipping name and address are accepted as strings.
- Later, order data is inserted into page markup using `innerHTML`.

Relevant files:
- `backend/auth_api/views.py`
- `order-success.js`
- `track-order.js`

Risk summary:
- If attacker-controlled order data reaches these pages unsanitized, it may become stored or DOM XSS.

## 2. DOM Rendering Risks In Cart and Wishlist

Why it matters:
- Cart and wishlist pages build HTML using template strings and `innerHTML`.
- Stored values like item name, image, category, and brand flow into those templates.

Relevant files:
- `cart.html`
- `wishlist.html`
- `shop.html`

Risk summary:
- If any of those values become attacker-controlled through storage, API responses, or tampered requests, the DOM may be exposed.

## 3. Login Path Is Not A Strong SQL Injection Candidate

Why it matters:
- The backend uses MongoDB, not SQL.
- Login input is converted to strings and the email must pass server-side format validation.

Relevant files:
- `backend/config/settings.py`
- `backend/auth_api/views.py`

Risk summary:
- Classic SQL error signatures are not expected here.
- More realistic checks are auth logic, validation quality, enumeration resistance, and NoSQL-safe handling.

## 4. Catalog Search Looks Safer Than The DOM Sinks

Why it matters:
- Catalog search escapes the query before using it in a regex filter.
- Search text shown in the UI is assigned with `textContent`.

Relevant files:
- `backend/auth_api/views.py`
- `shop.html`

Risk summary:
- Search endpoints are less likely to yield reflected XSS than the order/cart/wishlist rendering paths.

## 5. Positive Hardening Already Present

Observed controls:
- Input validation on auth and checkout
- Generic response for password reset request flow
- Proper `401`, `400`, `405`, and `409` handling in common cases
- Root landing page for easier testing instead of a `404` on `/`

## Follow-Up Recommendation

Prioritize review and remediation of `innerHTML` sinks in:
- `order-success.js`
- `track-order.js`
- `cart.html`
- `wishlist.html`
- `shop.html`
