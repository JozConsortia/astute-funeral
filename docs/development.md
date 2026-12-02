# Development

- [Prerequisites](#prerequisites)
- [Running locally](#running-locally)
- [Project layout](#project-layout)
- [Tests and checks](#tests-and-checks)
- [Where to change things](#where-to-change-things)
- [Conventions](#conventions)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

- **Java 21 or newer.** Maven is not needed: the project includes the Maven Wrapper (`mvnw`).
- **Node.js 20 or newer.**

## Running locally

Two terminals:

```powershell
# 1. API on http://localhost:8080
cd backend
$env:ADMIN_PASSWORD = "Choose-A-Str0ng!Password"   # only used the very first time, to create the admin
.\mvnw.cmd spring-boot:run
```

```powershell
# 2. Website on http://localhost:5173 (forwards /api to the backend)
cd frontend
npm install
npm run dev
```

- Website: http://localhost:5173. Admin: http://localhost:5173/admin (username `admin`).
- Without `ADMIN_PASSWORD`, a temporary password is printed in the backend log on first start.
- The local database is `backend/data/astute.mv.db` (git ignores it).
- On macOS or Linux use `./mvnw spring-boot:run` and `export ADMIN_PASSWORD=...`.

**A second copy on a test database.** Useful for trying things without touching your data:

```powershell
# backend on 8081 with its own database file
$env:PORT = "8081"; $env:DB_URL = "jdbc:h2:file:./data/test;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE"
.\mvnw.cmd spring-boot:run
# website on 5174 talking to it
$env:BACKEND_URL = "http://localhost:8081"; npx vite --port 5174
```

Two backends must not share one H2 file: it is locked by whichever starts first.

## Project layout

```
astute-funeral/
├── backend/                          Spring Boot API (also serves the built website)
│   ├── config/application.example.yml  Template for local secrets (copy to config/application.yml)
│   ├── src/main/java/za/co/astutefunerals/
│   │   ├── address/                  Address suggestions (Photon or Google)
│   │   ├── admin/                    Sign-in, users, roles, password rules, session checks, recovery
│   │   ├── applications/             Applications: validation, search, stats, Excel export
│   │   ├── config/                   Security, rate limiting, app properties
│   │   ├── domain/                   Option lists and enums
│   │   ├── messages/                 Contact messages, replies, email, staff alerts
│   │   └── web/                      Meta, site routes, sitemap, error handling
│   ├── src/main/resources/application.yml   Settings and plans
│   └── src/test/java/…               Tests
├── frontend/                         React website and admin dashboard
│   ├── public/                       Logo and icons, manifest, server error pages (error/4xx.html, 5xx.html)
│   └── src/                          See Architecture → Frontend
└── docs/                             This documentation
```

## Tests and checks

```powershell
cd backend;  .\mvnw.cmd test        # unit and integration tests (also run by "package")
cd frontend; npm run typecheck      # TypeScript
cd frontend; npm run build          # type-check + production build into the backend's static folder
```

The backend suite covers:

- application validation, including SA ID numbers and plan allowances;
- the Excel export (exact IDs and phone numbers, no formulas);
- the overview filters;
- password rules and the temporary-password flow (add user, forced change, deactivate, delete);
- super admin recovery;
- email replies and new-enquiry alerts, using a stand-in mail server (including that a slow mail server never delays
  the visitor);
- address suggestions, against stand-ins answering like Google and Photon;
- API error handling: bad requests get 4xx, never 500.

## Where to change things

| What | Where |
|---|---|
| Plans, prices, cover, dependant limits | `backend/src/main/resources/application.yml` → `app.plans` |
| Phone numbers, email, address, hours, FSP number | `frontend/src/config/site.ts` (and see [Configuration](configuration.md#business-details-on-the-website)) |
| Page text | `frontend/src/pages/` |
| Privacy notice | `frontend/src/pages/Privacy.tsx` (keep it in step with what the forms collect) |
| Colours and fonts | `frontend/src/styles/styles.css` (tokens at the top); dashboard in `admin.css` |
| Logo and images | `frontend/public/img/`: `logo.png` (gold, for dark backgrounds), `logo-deep.png` (white backgrounds and print), `emblem.png` (header and sidebar mark). Replacements need a **solid** transparent background. |
| Icons | `frontend/src/components/Icon.tsx` |
| Beneficiary relationship choices | `ApplicationForm.tsx` → `BENEFICIARY_RELATIONSHIPS` |
| Error pages | `frontend/src/components/ErrorPage.tsx`; server copies in `frontend/public/error/` |
| Form rules | `ApplicationValidator.java` (server) and `frontend/src/lib/validation.ts` (instant feedback): keep both in step |
| Password rules | `PasswordPolicy.java` and `frontend/src/lib/passwordRules.ts`: keep both in step |
| Option lists (provinces, titles, relationships…) | `backend/…/domain/` |

## Conventions

- **Server is the authority.** Every rule is enforced in the backend; the frontend mirrors rules only for instant
  feedback.
- **Errors** are `{"error": "...", "errors": {"field": "message"}}`. Throw `ValidationException` for field problems
  and `ResponseStatusException` for others; never let a bad request become a 500.
- **Plain CSS with tokens.** Use the `:root` variables (`--gold`, `--heading`, `--text-muted`…) rather than raw
  colours, so dark areas work automatically.
- **Accessible by default.** Labels on every field, visible focus, `aria-live` for status messages, 44px+ tap
  targets, and colour contrast that meets WCAG AA for text.
- **Plain language** in everything a visitor reads; many are grieving or older.
- **Personal information:** no banking details, no ID numbers in emails or logs.

## Troubleshooting

| Problem | Fix |
|---|---|
| Every page on `localhost:5173` shows "Something went wrong" (or old content) after edits | The Vite dev server missed a file change. Stop it (Ctrl+C) and run `npm run dev` again. |
| `detected dubious ownership in repository` from git | The folder is owned by another Windows user. Use `git -c safe.directory='*' …`, or run `git config --global --add safe.directory <path>` once. |
| Sign-in says "Too many attempts" while testing | The limit is 8 per 15 minutes. Wait, or restart the backend (the counter is in memory). |
| `Port 8080 is already in use` | Another backend is still running. Stop it, or use `PORT` for a second one. |
| H2 says the database is locked | Two backends point at the same database file. Give the second its own `DB_URL`. |
| No address suggestions | Photon may be down or rate-limited; check the log for `Address suggestions unavailable`. People can still type addresses. |
| "Send email" button missing | Email isn't fully configured (`MAIL_FROM` plus SMTP host, username and password). |
