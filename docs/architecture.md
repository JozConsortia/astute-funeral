# Architecture

- [Overview](#overview)
- [Backend](#backend)
- [Frontend](#frontend)
- [Data model](#data-model)
- [Security](#security)
- [Supporting features](#supporting-features)
- [Design decisions](#design-decisions)

---

## Overview

```
                 Browser (public website + admin dashboard: one React app)
                        │  pages: /, /apply, /admin, …        │  data: /api/… (JSON, cookie session, CSRF header)
                        ▼                                      ▼
 ┌─────────────────────────────── Spring Boot (one .jar) ───────────────────────────────┐
 │  SiteController ─ serves index.html for site routes, robots.txt, sitemap.xml          │
 │  Security filter chain ─ session, CSRF, roles, AdminSessionFilter, RateLimitFilter    │
 │  REST controllers ─ applications · messages · admin/users · address · meta            │
 │  Services ─ validation, search, stats, Excel, email, staff alerts, address search     │
 │  JPA / Hibernate ─────────────────────────────┐                                       │
 └──────────────────────────────────────────────┼───────────────────────────────────────┘
                                                 ▼
                             H2 file (default) or PostgreSQL / Supabase
     Optional outside services: SMTP mailbox · Photon (OpenStreetMap) or Google Places
```

- **Production:** `npm run build` writes the React app into `backend/src/main/resources/static`, and the Spring Boot
  jar serves both the app and the API from one address.
- **Development:** Vite serves the React app on port 5173 with hot reload, and forwards `/api`, `/robots.txt` and
  `/sitemap.xml` to the backend on port 8080.

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router 7; plain CSS with design tokens, no UI framework |
| Backend | Spring Boot 4 (Java 21): Web MVC, Security, Data JPA, Validation, Mail; Apache POI for Excel |
| Database | H2 file database by default; PostgreSQL/Supabase in production |
| Tests | JUnit 5, Spring Boot Test, MockMvc, MockRestServiceServer |

## Backend

Package `za.co.astutefunerals`:

| Package | Responsibility |
|---|---|
| `applications` | Policy applications: `ApplicationValidator` (all field rules, SA ID check digit, plan allowances), `ApplicationService` (submit, reference numbers, search, stats, review, delete), `ApplicationController`, `ExcelExporter`, entity classes |
| `messages` | Contact messages and call-back requests, replies (`ContactController`), email (`MailService`), new-enquiry alerts (`StaffAlerts`) |
| `admin` | Admin accounts and roles, sign-in and profile (`AuthController`), team management (`UserController`), `PasswordPolicy`, `AdminSessionFilter`, `AdminSeeder` (first admin and recovery) |
| `address` | Address suggestions: `AddressSearch` chooses `GooglePlaces` (with a key) or `PhotonSearch` (free), `AddressController` |
| `config` | `SecurityConfig`, `RateLimitFilter`, `AppProperties` (site URL, admin, plans) |
| `domain` | Shared option lists and enums: provinces, titles, statuses, relationships, payment methods |
| `web` | `MetaController` (plans and option lists for the frontend), `SiteController`, `ApiExceptionHandler` |

**Request handling.** Controllers validate input themselves and throw `ValidationException` (field → message map),
which `ApiExceptionHandler` turns into `422 {"error", "errors"}`. Every other error also becomes
`{"error": "...", "errors": {}}` with the right status. A malformed request is a 4xx, never a 500. Unknown non-API
addresses get the React app, which shows its own 404 page. Errors outside the app use the static pages
`static/error/4xx.html` and `5xx.html`.

**Plans** come from configuration (`app.plans`) and reach the frontend through `/api/meta`, so prices live in one
place. Applications store a snapshot of the plan (name, cover, premium) as it was when submitted.

## Frontend

```
frontend/src/
├── main.tsx              ErrorBoundary → BrowserRouter → MetaProvider → App
├── App.tsx               Routes; admin pages are lazy-loaded so public visitors never download them
├── pages/                Public pages: Home, GetCovered, Apply, About, Contact, Privacy, NotFound
├── admin/                Dashboard: AdminLayout (session check, sidebar, toasts), Overview, Applications,
│                         ApplicationDetail, Capture, Messages, Users, Settings, Login, FirstPassword, AdminNotFound
├── components/           Layout (header, footer, floating 24/7 button), ApplicationForm (shared by Apply and
│                         Capture), AddressSearch, ErrorPage, ErrorBoundary, Unavailable, Field, Icon, Seo, …
├── lib/                  api.ts (fetch + CSRF), meta.tsx (plans/options context), validation.ts, format.ts
├── config/site.ts        Business details shown on the site
└── styles/               styles.css (design tokens + website), admin.css (dashboard)
```

- **One application form.** `ApplicationForm` serves both the public Apply page and the admin Capture page
  (`mode: 'public' | 'admin'`). It validates each step on the client, mirroring `ApplicationValidator` so people get
  instant feedback; the server always re-validates. Answers are kept in `sessionStorage` until submit, sign-out or
  the tab closes.
- **API calls** go through `lib/api.ts`, which sends the CSRF token, retries once on a stale token, signals an
  expired admin session (the layout redirects to sign-in and returns afterwards), and raises `ApiError` with field
  errors.
- **Resilience.** `ErrorBoundary` replaces a crashed page with the error page and phone numbers. `MetaProvider`
  retries `/api/meta` for about 20 seconds, then shows a "couldn't load" notice with the office number.
- **Styling.** CSS custom properties in `:root` (gold, black, cream, text colours, fonts, radii). Dark areas (header,
  footer, sidebar) swap the tokens instead of duplicating rules. Fonts: Cinzel (headings), Great Vibes (script),
  Inter (text).

## Data model

| Table | Holds |
|---|---|
| `applications` | Reference, plan snapshot, main member's details, beneficiary (embedded columns), payment method and debit day, status, internal notes, source (website or captured) and who captured or last updated it, timestamps |
| `application_dependants` | Family members of an application: relationship, names, ID number, date of birth |
| `messages` | Contact messages and call-back requests: name, email, phone, subject, message, read flag, time |
| `message_replies` | Replies to a message: body, channel (email, email app, WhatsApp, phone), sent by, time |
| `admins` | Team accounts: username, BCrypt password hash, name, email, role, active flag, must-change-password flag, last sign-in |

Banking details are deliberately **not** stored. Consultants complete the debit or stop order mandate by phone.

## Security

| Concern | How it's handled |
|---|---|
| Passwords | BCrypt (Spring's delegating encoder). `PasswordPolicy` requires 10+ characters with upper, lower, digit and special; checked on the server, mirrored in `lib/passwordRules.ts` for the live checklist. Generated temporary passwords must be replaced at first sign-in. |
| Sessions | Server-side session, HttpOnly `SameSite=Strict` cookie, new session id at sign-in, 8-hour timeout, `COOKIE_SECURE` in production |
| CSRF | Spring Security's single-page-app CSRF: the `XSRF-TOKEN` cookie is echoed in the `X-XSRF-TOKEN` header on every change. Public form posts are protected too. |
| Authorisation | `/api/admin/users/**` needs `SUPER_ADMIN`; `/api/admin/**` needs `ADMIN` (super admins have both). `AdminSessionFilter` re-checks the account on every admin request, so deactivation and role changes apply at once, and an account with a temporary password can only change it. |
| Abuse | `RateLimitFilter` (per visitor address): sign-in 8 per 15 min, applications 10/h, contact 5/h, address suggestions 150/h, address details 40/h. Honeypot fields on public forms. |
| Input | Full server-side validation of every field (names, SA ID check digit, phones, email, dates, plan allowances); sizes capped |
| Headers | Content Security Policy (`self` plus Google Fonts), `frame-ancestors 'none'`, `X-Frame-Options: DENY`, strict referrer policy |
| Excel export | ID and phone numbers written as text; cells can't run as formulas |
| Personal information | No banking details collected; alert emails exclude ID numbers; address lookups send only the typed address; privacy notice at `/privacy` |

## Supporting features

- **Email** (`MailService`): replies sent from the business mailbox when SMTP is configured, with the original
  message quoted. `StaffAlerts` emails new call-backs, messages and online applications on a background virtual
  thread.
- **Address suggestions** (`address` package): calls go through the server (keys stay secret, rate limited). Google
  uses session tokens so typing and the pick are billed once. Photon results are filtered to South African streets,
  houses and suburbs, keep the typed house number, and drop ward and council names.
- **Excel export** (`ExcelExporter`, Apache POI): the filtered list with all details.
- **SEO**: `Seo` component sets title, description and canonical link per page. `/sitemap.xml` and `/robots.txt` come
  from `SiteController`. Admin pages are `noindex`.
- **Printing**: an application prints on a letterhead (`@media print` in `admin.css`).
- **Super admin recovery**: `ADMIN_RESET=true` at start-up (see [Deployment](deployment.md#recovering-a-locked-out-super-admin)).

## Design decisions

- **One deployable.** A single jar serving the app and the API keeps hosting simple and avoids cross-origin cookies.
- **No banking details online.** This reduces risk and POPIA exposure; consultants handle mandates by phone.
- **Plans in configuration.** Prices change without code changes, and applications keep the terms they were
  submitted under.
- **Validation on both sides.** Instant feedback in the browser; the server is the authority.
- **Built for phones and older visitors.** Large tap targets, plain language, the 24/7 number on every page
  (including error pages), and form answers that survive a refresh.
- **Optional outside services.** Email and address suggestions switch on through configuration, and the site works
  fully without them.
