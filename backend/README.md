# Django + MongoDB Backend

This backend now runs on Django and exposes:

- `GET /api/health`
- `GET /api/catalog/categories`
- `GET /api/catalog/products`
- `POST /api/auth/signup`
- `POST /api/auth/signin`
- `POST /api/auth/password-reset/request`
- `POST /api/auth/password-reset/verify-otp`
- `POST /api/auth/password-reset/confirm`

## Run

1. Open terminal in `backend/`
2. Install dependencies:
   - `pip install -r requirements.txt`
3. Start server on port `5001`:
   - `python manage.py runserver 5001`

## Environment

Use `.env` values:

- `MONGODB_URI`
- `MONGODB_DB`
- `DJANGO_ALLOWED_HOSTS`
- `PORT` (informational; run command currently controls port)
- `RESET_OTP_TTL_MINUTES`
- `RESET_LINK_BASE`
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASSWORD`
- `SMTP_USE_TLS`
- `FROM_EMAIL`
