# ZAP Workflow

## Goal

Use ZAP to observe, proxy, and validate the security behavior of the local project without relying on unsafe exploit automation.

## Start URLs

- Backend/API landing page: `http://127.0.0.1:5001/`
- Frontend login page: `http://127.0.0.1:5500/login.html` if you are serving the static frontend locally

## Suggested Flow

1. Start the Django backend:
   - `cd backend`
   - `python manage.py runserver 5001`
2. Configure the browser to use the ZAP proxy.
3. Browse to `http://127.0.0.1:5001/`.
4. Trigger the built-in signup and signin forms from the landing page so ZAP captures real `POST` requests.
5. If you are testing the user flow, browse the frontend pages through ZAP as well.
6. Review:
   - Request methods
   - Response codes
   - Reflected input
   - Error disclosure
   - DOM updates after API responses

## What Good Looks Like

- `GET /` returns `200`
- `GET /favicon.ico` returns `204`
- `GET /api/health` returns `200`
- Invalid credentials return `401`
- Invalid input returns `400`
- POST-only routes return `405` when opened directly in the browser
- Search-like input is rendered as text, not executed as HTML or script

## High-Risk Areas To Watch

- Checkout and order-confirmation pages that render response data into `innerHTML`
- Wishlist/cart rendering paths that mix stored values with HTML templates
- Any route that returns user profile or order data without a strong ownership check

## Evidence To Capture

- Request URL
- Method
- Status code
- Response body summary
- Screenshot of browser behavior
- Whether the input was stored, reflected, or rendered into the DOM
