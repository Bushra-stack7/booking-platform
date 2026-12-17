# Booking API

The backend is the Laravel JSON API for the Booking React application. It provides public discovery and availability endpoints, Sanctum session authentication, and client, business-owner, and administrator API routes under `/api/v1`.

For complete project setup, database-safety guidance, frontend commands, and verification instructions, see the [project README](../README.md).

## Backend development

From this directory, install PHP dependencies, configure `.env` with a local database you have verified, and apply migrations only to that intended development database:

```powershell
composer install
if (-not (Test-Path .env)) {
    Copy-Item .env.example .env
} else {
    Write-Output ".env already exists; leaving it unchanged."
};
php artisan key:generate
php artisan migrate
php artisan serve --host=127.0.0.1 --port=8000
```

Set a private local-only `DEMO_ACCOUNT_PASSWORD` value in `.env` before running `php artisan db:seed`. The seeder fails before writing data when the value is missing, refuses to run outside local/testing environments, and does not replace existing demo-account passwords. Review `DatabaseSeeder.php` and use it only with disposable local data.

For backend tests, follow the guarded PowerShell command in the root README, which targets only the isolated `booking-test` database. `RefreshDatabase` recreates the selected schema; never point the test suite at `booking` or another database containing data to preserve. The PHPUnit configuration's SQLite default is not the MySQL verification path.

## Production deployment

Set deployment-specific values through the hosting platform's environment or secret manager; do not commit production credentials. Before accepting production traffic:

- Set `APP_ENV=production` and `APP_DEBUG=false`.
- Serve the application over HTTPS, enable HSTS at the TLS-terminating edge, and set `SESSION_SECURE_COOKIE=true`. The session cookie defaults to secure in production while remaining usable over local HTTP.
- Keep `SESSION_HTTP_ONLY=true`. Use `SESSION_SAME_SITE=lax` for a same-site SPA/API deployment; cross-site cookie deployments require `SESSION_SAME_SITE=none` together with HTTPS and secure cookies.
- Set `CORS_ALLOWED_ORIGINS` to the exact HTTPS frontend origin(s) and `SANCTUM_STATEFUL_DOMAINS` to the corresponding frontend host(s), including ports where applicable. Do not use wildcard origins with credentialed requests.
- Configure a production mail transport and sender for password reset messages; `MAIL_MAILER=log` is for local development only.
