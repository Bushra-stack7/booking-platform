# Booking React SPA

This project is the React user interface. Laravel is maintained separately in `../backend` and
provides the REST API; application pages and dashboards belong in this SPA, not in Laravel Blade
views.

## Local development

Start the Laravel API on `http://127.0.0.1:8000`, then run:

```sh
npm install
npm run dev
```

With `VITE_API_URL` empty, Vite proxies `/api` and `/sanctum` to the local Laravel server.

## Separate frontend and API origins

Set `VITE_API_URL` to the Laravel API origin before building the SPA. Configure Laravel's
`CORS_ALLOWED_ORIGINS` with the exact SPA origin and `SANCTUM_STATEFUL_DOMAINS` with its host and
port. Sanctum's cookie-based SPA authentication requires the frontend and API to share a site
(commonly sibling subdomains), credentials-enabled CORS, and HTTPS in production.

Run `npm run build` to type-check and create the production assets.
