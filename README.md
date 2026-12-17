# Booking

Booking is a service-booking application for discovering businesses and reserving appointments. The repository contains a Laravel JSON API and a separate React single-page application.

## Roles and features

- **Client:** discovers approved businesses and services, manages appointments, and requests cancellations or rescheduling.
- **Business Owner:** manages businesses, services, working hours, time off, and appointment status.
- **Administrator:** manages categories, businesses, users, and appointments, including business moderation.

The API includes service availability, appointment conflict checks, session authentication, and guarded appointment status transitions.

## Architecture

- [`backend/`](./backend/) contains the Laravel API, with routes under `/api/v1`, Sanctum session authentication, migrations, seeders, and tests.
- [`frontend/`](./frontend/) contains the React single-page application, built with TypeScript and Vite.
- The applications run separately. In local development, Vite proxies `/api` and `/sanctum` to `http://127.0.0.1:8000` when `VITE_API_URL` is empty.

## Technology

- **Backend:** PHP `^8.3`, Laravel `13.45.0`, Laravel Sanctum `4.5.0`, and MySQL.
- **Frontend:** React `19.3.1`, React Router `7.18.7`, TypeScript `7.0.2`, Vite `8.4.1`, TanStack Query `5.108.4`, Axios `1.22.0`, and Zod `4.6.7`.
- **Testing and quality:** PHPUnit `12.5.45`, Vitest `5.1.2`, Testing Library `16.3.3`, Oxlint `1.96.0`, and Laravel Pint `1.32.3`.

These are the locked versions in [`backend/composer.lock`](./backend/composer.lock) and [`frontend/package-lock.json`](./frontend/package-lock.json). The manifests define compatible version ranges. The backend uses Laravel's MySQL connection; its manifests do not specify a minimum MySQL server version.

## Prerequisites

- PHP 8.3 or later and Composer.
- A local MySQL server. MySQL 8.x is recommended; the project does not declare a minimum server version.
- Node.js `^22.12.0`, `^24.0.0`, or `>=26.0.0`. This satisfies the locked Vitest and Vite Node.js requirements.
- npm, included with the Node.js installation.

## Local setup (Windows PowerShell)

Run these steps from the repository root. Use a new, empty local database; do not run migrations or demo seeding against a database containing data you need to preserve.

1. Create a local MySQL database. The MySQL client prompts for the password without putting it in the command:

   ```powershell
   mysql --user=root --password --execute="CREATE DATABASE booking_platform CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   ```

2. Install the backend dependencies:

   ```powershell
   Set-Location backend
   composer install
   ```

3. Create `backend/.env` from the example without overwriting an existing file:

   ```powershell
   if (-not (Test-Path .env)) {
       Copy-Item .env.example .env
   } else {
       Write-Output ".env already exists; leaving it unchanged."
   }
   ```

4. Generate the Laravel application key:

   ```powershell
   php artisan key:generate
   ```

5. Edit `backend/.env` locally. Set `APP_ENV=local`, `DB_CONNECTION=mysql`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_DATABASE=booking_platform`, and the credentials for your local MySQL user. Keep `.env` private and out of Git.

6. After step 2, remain in the `backend/` directory and confirm the effective migration target before applying migrations. The temporary `DB_URL` override prevents a URL in local configuration from redirecting the connection:

   ```powershell
   $env:DB_URL = ""
   $target = php artisan tinker --execute="echo config('database.default').'|'.config('database.connections.mysql.host').'|'.DB::connection()->getDatabaseName();"
   if ($LASTEXITCODE -ne 0 -or $target.Trim() -ne "mysql|127.0.0.1|booking_platform") {
       throw "Refusing to migrate: expected the local booking_platform database."
   }
   php artisan migrate
   ```

   If the check fails, stop and correct the local configuration before continuing. These migrations create the application schema in the named database.

7. Set a private demo-account password in `backend/.env`:

   ```dotenv
   DEMO_ACCOUNT_PASSWORD=<private local value with at least 12 UTF-8 characters>
   ```

   The seeder requires a non-empty UTF-8 password of at least 12 characters. It rejects invalid UTF-8, control characters, and leading or trailing characters removed by PHP's `trim()`. Do not use a real account password or commit `.env`.

8. Run demo seeding only against the disposable local database verified above:

   ```powershell
   php artisan db:seed
   ```

   The seeder requires the runtime and configured environments to agree and be exactly `local` or `testing`; it refuses production, staging, and other environments. Never seed production or a database containing important data. Reruns use stable demo identifiers for categories, users, businesses, and services, preserve existing demo-user passwords, and check each reserved business's intended owner. Demo appointments are created only when the appointments table is empty, so this is not a general database reset or data-repair command.

9. In a separate PowerShell terminal opened at the repository root, install the frontend dependencies from the lockfile:

   ```powershell
   Set-Location frontend
   npm ci
   ```

10. Start the frontend:

    ```powershell
    npm run dev
    ```

11. In another terminal opened at the repository root, start the Laravel API:

    ```powershell
    Set-Location backend
    php artisan serve --host=127.0.0.1 --port=8000
    ```

Open the Vite URL shown in its terminal, normally `http://localhost:5173`. For separate frontend and API origins, set `VITE_API_URL` in `frontend/.env` and configure `CORS_ALLOWED_ORIGINS` and `SANCTUM_STATEFUL_DOMAINS` in `backend/.env` for the exact frontend origin and host.

## Verification

### Laravel tests and formatting

[`backend/phpunit.xml`](./backend/phpunit.xml) configures `DB_CONNECTION=sqlite`, `DB_DATABASE=:memory:`, and an empty `DB_URL`. For an explicit in-memory test run, open a fresh PowerShell terminal, change to [`backend/`](./backend/), and set the test environment before running the commands. This avoids inheriting a development MySQL target:

```powershell
$env:APP_ENV = "testing"
$env:DB_CONNECTION = "sqlite"
$env:DB_DATABASE = ":memory:"
$env:DB_URL = ""
$target = php artisan tinker --execute="echo config('database.default').'|'.config('database.connections.sqlite.database').'|'.(empty(config('database.connections.sqlite.url')) ? 'no-url' : 'url-set');"
if ($LASTEXITCODE -ne 0 -or $target.Trim() -ne "sqlite|:memory:|no-url") {
    throw "Refusing to run tests: expected isolated SQLite :memory: storage."
}
php artisan test
vendor\bin\pint --test
```

Laravel's `RefreshDatabase` trait manages the test schema. Do not configure this test run to use a development or data-bearing database.

If MySQL-specific test coverage is needed, use a separate, disposable, empty database such as `booking_test` and a fresh PowerShell terminal. The test process can recreate its schema; never use the development database. Set the test connection explicitly and verify the resolved host and database before invoking PHPUnit:

```powershell
$env:APP_ENV = "testing"
$env:DB_CONNECTION = "mysql"
$env:DB_URL = ""
$env:DB_HOST = "127.0.0.1"
$env:DB_PORT = "3306"
$env:DB_DATABASE = "booking_test"
$target = php artisan tinker --execute="echo config('database.default').'|'.config('database.connections.mysql.host').'|'.DB::connection()->getDatabaseName();"
if ($LASTEXITCODE -ne 0 -or $target.Trim() -ne "mysql|127.0.0.1|booking_test") {
    throw "Refusing to run tests: expected the isolated local booking_test database."
}
php artisan test
```

The guard must pass before tests run. Close the temporary terminal when finished to discard these process-level database settings.

### Frontend

From [`frontend/`](./frontend/):

```powershell
npx tsc -b
npm test
npm run lint
npm run build
```

## Production deployment

Use the hosting platform or a secret manager for production configuration. Never commit production credentials or `.env`.

- Set `APP_ENV=production`, `APP_DEBUG=false`, `APP_URL` to the HTTPS API origin, and `FRONTEND_URL` to the HTTPS SPA origin.
- Set a strong, unique `APP_KEY` through secret management.
- Configure production MySQL credentials with least-privilege access and restricted network reachability.
- Serve the API and frontend over HTTPS; enable HSTS at the TLS termination point.
- Set `SESSION_SECURE_COOKIE=true` and `SESSION_HTTP_ONLY=true`. Use `SESSION_SAME_SITE=lax` for same-site deployments; cross-site cookie deployments require `none`, HTTPS, and secure cookies.
- Set `CORS_ALLOWED_ORIGINS` to the exact HTTPS frontend origin or origins, and `SANCTUM_STATEFUL_DOMAINS` to the corresponding frontend host or hosts, including non-default ports. Do not use wildcard origins with credentialed requests.
- Configure a production mail transport and sender instead of `MAIL_MAILER=log`.
- Do not configure or use `DEMO_ACCOUNT_PASSWORD` for production seeding; the seeder refuses to run outside local and testing environments.
- Review the [Laravel 13 deployment checklist](https://laravel.com/docs/13.x/deployment), plan backups and migrations, and serve the frontend production build. This project has not been verified on any particular hosting infrastructure.
