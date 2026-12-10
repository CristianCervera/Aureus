# Aureus · Front-end

Personal finance dashboard in **Angular 22** (standalone components, signals, zoneless): a dark
"command center" interface with **Liquid Glass** panels, fully adapted to mobile (floating glass tab bar).

The API lives in the [`aureus-back`](https://github.com/cristiancervera/aureus-back) repository (NestJS + PostgreSQL).

## Features

- Sign-up / sign-in with optional **2FA (TOTP)**, mandatory for the superadmin.
- **Mandatory onboarding**: on first access the user uploads the last 3 months (PDF, Excel or CSV exported
  from their bank). A coverage ring shows how many of the 90 days are already covered.
- **Dashboard**: net balance, income, expenses, savings rate (each compared with the previous period),
  monthly evolution, spending/income by category, cumulative cash flow, top merchants, largest expenses and latest movements.
  Periods: 1M, 3M, 6M, 1Y, year to date or custom.
- **Transactions**: search, filters, sorting, pagination; re-categorise a movement and optionally teach a rule
  ("always put *mercadona* in Groceries") applied to past movements too.
- **Import**: drag & drop several files, history, delete an import (and its movements).
- **Settings**: profile, language, password, 2FA, log out everywhere, personal rules, GDPR export and account deletion.
- **Admin** (superadmin): stats, users (enable/disable, role, unlock, reset 2FA, revoke sessions, delete),
  global categories and keyword rules, audit log. Admins can never see users' movements.
- **Spanish and English**, switchable at any time (saved in the profile).

## Development

```bash
npm install
npm start            # http://localhost:4200, proxies /api to http://localhost:3000 (proxy.conf.json)
npm run build        # production build in dist/aureus
```

Start the API first (see the back-end README).

## Security on the client

- The access token is kept **only in memory**; the refresh token is an `HttpOnly; SameSite=Strict` cookie
  JavaScript cannot read. The session is restored on load through `/api/auth/refresh`.
- Every API call carries `X-Requested-With: aureus` (anti-CSRF) and expired tokens are renewed once, transparently.
- No third-party scripts, fonts or analytics; icons are rendered with DOM APIs (no `innerHTML`).
- Production: serve the build and the API from the **same origin** behind HTTPS. `nginx.conf` is a ready
  example with a strict Content-Security-Policy, HSTS and the rest of the security headers.

## Structure

```
src/app/
  core/       auth, interceptor, guards, API client, i18n (es/en), formatting pipes, stores
  shared/     icon, chart (Chart.js), dropzone, period picker, toasts, confirm dialog
  layout/     shell: desktop glass sidebar + mobile top bar and tab bar
  pages/      auth, onboarding, dashboard, transactions, imports, settings, admin
src/styles.scss   design system (aurora background, liquid glass, buttons, forms…)
```
