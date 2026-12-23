# Astute Funerals — *Class in Dignity*

A complete website and back-office system for **Astute Funerals**, a funeral services and funeral cover provider in
Danville, Pretoria, serving families across Gauteng. Families can compare plans, apply for cover online and get help 24/7. Staff manage applications,
answer messages and run the team from one secure admin dashboard.

![Java 21](https://img.shields.io/badge/Java-21-b07219)
![Spring Boot 4](https://img.shields.io/badge/Spring%20Boot-4.1-6db33f)
![React 19](https://img.shields.io/badge/React-19-61dafb)
![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178c6)
![Vite](https://img.shields.io/badge/Vite-6-646cff)

---

## Live site

| | Address |
|---|---|
| **Website** | https://astute-funerals.onrender.com |
| **Admin dashboard** | https://astute-funerals.onrender.com/admin |

Hosted on **Render** (Docker, Frankfurt) with the database on **Supabase** (PostgreSQL). Every push to `main`
redeploys the site automatically. See [Deploying on Render and Supabase](#deploying-on-render-and-supabase).

---

## Documentation

| Guide | For |
|---|---|
| [Staff user guide](docs/user-guide.md) | Office staff and managers using the admin dashboard |
| [Configuration](docs/configuration.md) | Every setting: database, email and alerts, address search, admin account, plans, business details |
| [Deployment and operations](docs/deployment.md) | Building, going live, HTTPS, backups, updates, recovering a locked-out super admin |
| [Architecture](docs/architecture.md) | How the system is built: components, data model, security, design decisions |
| [Development](docs/development.md) | Running locally, project layout, tests, where to change things, troubleshooting |
| [API reference](docs/api.md) | Every endpoint with request and response formats |

---

## Contents

- [What it does](#what-it-does)
- [Tech stack](#tech-stack)
- [Quick start](#quick-start)
- [Project structure](#project-structure)
- [Configuration](#configuration)
- [Deploying to production](#deploying-to-production)
  - [Deploying on Render and Supabase](#deploying-on-render-and-supabase)
- [Admin guide](#admin-guide)
- [Security and privacy](#security-and-privacy)
- [API reference](#api-reference)
- [Testing](#testing)
- [Where to change things](#where-to-change-things)

---

## What it does

### Public website

Black-and-gold branding on a clean white page, built to be simple for grieving families and older visitors.

| Page | What visitors can do |
|---|---|
| **Home** `/` | Two clear choices, side by side: **Opt for a burial service** (we and our partners arrange the whole funeral; 24/7 call button and a step-by-step "what to do next" guide) **or** **Opt for a cash benefit** (a cash payout for the family, plans from R50 a month). Ask for a call back with just a name and number. |
| **Get covered** `/get-covered` | Compare the Single, Family and Extended Family plans, see how cover works, read the FAQ. |
| **Apply** `/apply` | A four-step online application: plan → main member → family and beneficiary → confirm. `/apply?plan=family` preselects a plan. The applicant ticks **Burial service** or **Cash benefit**, and an **email address is required**. The signature box is left **blank**: the applicant signs the printed application by hand (see [Signing by hand](#signing-by-hand)). An SA ID number fills in the date of birth and gender, a mistyped ID is flagged at once, answers survive a page refresh, and the last step shows everything with **Change** links. Address suggestions as you type (see [Address suggestions](#address-suggestions)). After submitting: copy the reference or send it by WhatsApp. |
| **About** `/about` | Mission, values and the benefits a policy can pay for. |
| **Contact** `/contact` | One-tap tiles to call, WhatsApp, email or get directions, plus a pop-up message form. |
| **Privacy notice** `/privacy` | How personal information is collected, used and protected (POPIA). Linked from the footer and every form. |

Every page has a floating 24/7 emergency call button and works on phones. If a page fails, visitors see the emergency
and office numbers instead of a blank screen, and if the server can't be reached the forms say so and give the office
number.

### Admin dashboard `/admin`

| Section | Purpose |
|---|---|
| **Overview** | Eight equal tiles (total, new, in review, approved, declined, this month, approved premiums, messages awaiting reply). Each tile opens the matching filtered list. |
| **Applications** | Search and filter by status, plan and date; open, review, approve, decline or delete; **Download application** as a PDF and **Upload signed application** (PDF or photo); **Print** on a logo letterhead; **Export to Excel**. |
| **Capture applicant** | Staff fill in the same application form for walk-in or telephone clients. |
| **Messages** | Contact-form messages and call-back requests, with quick-reply templates and replies by email, WhatsApp or phone. |
| **Users** *(super admins)* | Add team members, change roles, reset passwords, deactivate or delete accounts. |
| **My account** | Update your name and email, and change your password. |

### Signing by hand

Applications are signed on paper, not on screen:

1. The applicant (or a staff member capturing them) completes the form and ticks **Burial service** or **Cash
   benefit**. The signature box stays blank.
2. In **Applications**, staff open it and choose **Download application**: a PDF with the letterhead, every detail,
   the ticked benefit option, the declaration and a blank signature block (*Signature of main member*, *Date*,
   *Full name*, *Place signed*).
3. Staff email the PDF to the applicant, who signs it by hand and sends it back.
4. Staff choose **Upload signed application** and upload the signed copy as a PDF (up to 8 MB) or a photo. Until
   then the application shows **Signature outstanding**.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router 7. Plain CSS with design tokens, no UI framework. |
| Backend | Spring Boot 4 (Java 21), Spring Security, Spring Data JPA / Hibernate, Spring Mail, Apache POI (Excel), Apache PDFBox (application PDFs). |
| Database | H2 file database by default (no database server to install). PostgreSQL or Supabase in production. |
| Build | Maven Wrapper (no Maven install needed) and npm. In production one jar serves the website and the API. |

---

## Quick start

**You need:** Java 21 or newer, and Node.js 20 or newer.

Open two terminals.

```powershell
# Terminal 1 - API on http://localhost:8080
cd backend
$env:ADMIN_PASSWORD = "Choose-A-Str0ng!Password"   # only used the very first time, to create the admin
.\mvnw.cmd spring-boot:run
```

```powershell
# Terminal 2 - website on http://localhost:5173 (passes /api calls through to the backend)
cd frontend
npm install
npm run dev
```

- **Website:** http://localhost:5173
- **Admin:** http://localhost:5173/admin. Sign in with username `admin` and the password above.

If you don't set `ADMIN_PASSWORD`, a **temporary** password is generated and printed in the backend log on first start.
You'll be asked to choose your own password when you first sign in.

> On macOS or Linux use `./mvnw spring-boot:run` and `export ADMIN_PASSWORD=...`.

---

## Project structure

```
astute-funeral/
├── backend/                          Spring Boot API (also serves the built website in production)
│   ├── config/
│   │   └── application.example.yml   Template for local secrets (mail password). Copy to application.yml.
│   ├── data/                         H2 database file (created on first run, ignored by git)
│   └── src/main/java/za/co/astutefunerals/
│       ├── admin/                    Sign-in, users, roles, password rules, session checks
│       ├── applications/             Policy applications, validation, search, Excel export
│       ├── messages/                 Contact messages, call-backs, replies, email sending
│       ├── config/                   Security, rate limiting, app settings (plans live in application.yml)
│       └── web/                      Error handling, metadata, sitemap and robots.txt
└── frontend/                         React website and admin dashboard
    ├── public/img/                   Logo, icons, social sharing image
    └── src/
        ├── pages/                    Public pages
        ├── admin/                    Admin dashboard screens
        ├── components/               Shared pieces (layout, forms, icons, application form)
        ├── config/site.ts            Business details: phone numbers, address, hours, FSP number
        └── styles/                   styles.css (website + design tokens), admin.css (dashboard)
```

---

## Configuration

All settings have safe defaults for local development. Set them as environment variables, or put them in
`backend/config/application.yml`. Spring Boot reads that file automatically, and **git ignores it**, so secrets stay on
the machine.

| Setting | Purpose |
|---|---|
| `SITE_URL` | Public address, e.g. `https://www.astutefunerals.co.za` (used for the sitemap and canonical links) |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | First super admin account. Only used when no admin exists yet. |
| `DB_URL` / `DB_USERNAME` / `DB_PASSWORD` | Database. Defaults to the H2 file in `backend/data/`. |
| `COOKIE_SECURE=true` | Required when the site is served over HTTPS |
| `PORT` | HTTP port (default `8080`) |
| `MAIL_FROM` and `SPRING_MAIL_*` | Lets the server email replies itself (see below) |
| `MAIL_ALERTS_TO` / `MAIL_ALERTS` | Where new-enquiry alerts go (default: the `MAIL_FROM` address) / `false` to switch them off |
| `GOOGLE_PLACES_API_KEY` | Uses Google for address suggestions instead of the free service (see below) |
| `ADDRESS_SEARCH_PHOTON` | `false` switches off the free address suggestions |

### Sending email replies

By default, replying by email opens the admin's own email program. To have the **server send replies straight to the
person's inbox** from the business address:

1. Copy [`backend/config/application.example.yml`](backend/config/application.example.yml) to
   `backend/config/application.yml`.
2. Fill in the mailbox password and save.
3. Restart the backend.

A **Send email** button then appears in Messages. The person receives your reply with their original message quoted
underneath, and their answers come back to the same mailbox. The button stays hidden until the password is filled in.

**Alerts:** once email works, the server also emails the business mailbox about every **call-back request, message and
online application**, so nothing waits until someone opens the dashboard. Each alert says who to call and links to the
dashboard (sign-in returns you to that page). ID numbers are left out of the email. Send alerts to a different address
with `alerts-to` / `MAIL_ALERTS_TO`, or turn them off with `MAIL_ALERTS=false`.

The same settings as environment variables:

| Variable | Example |
|---|---|
| `MAIL_FROM` | `Astute Funerals <astutefunerals@morokagroup.co.za>` |
| `SPRING_MAIL_HOST` / `SPRING_MAIL_PORT` | `mail.morokagroup.co.za` / `587` |
| `SPRING_MAIL_USERNAME` / `SPRING_MAIL_PASSWORD` | the mailbox login |
| `SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH` / `SPRING_MAIL_PROPERTIES_MAIL_SMTP_STARTTLS_ENABLE` | `true` / `true` |

### Address suggestions

As people type in the **Street address** box, the form suggests real South African streets. Picking one fills in the
street and suburb, town, province and postal code. Typing an address in full always still works.

**Free, on by default.** Suggestions come from [Photon](https://photon.komoot.io), a free service run by komoot using
OpenStreetMap maps. There is no account, no key and no cost, but only fair use is allowed and there is no guarantee it
stays up. If it is down, the box simply works as a normal text box.

What to expect from the free maps:
- Most street names are there, township streets and sections included (Soweto, Mamelodi, Khayelitsha Site C, and so on).
- Few **house or stand numbers** are there, so the number the person typed is kept when they pick their street.
- The town or postal code is **sometimes wrong**, so the form asks people to check what was filled in.
- Ward and council names ("Tshwane Ward 6", "Emfuleni Local Municipality") are left out of addresses.

To switch suggestions off completely, set `ADDRESS_SEARCH_PHOTON=false` (or `app.address-search.photon: false`).

**Google (optional, paid, better coverage).** With a Google key, Google is used instead of the free service:

1. In [Google Cloud](https://console.cloud.google.com/), create a project with billing (a card is required), enable
   **Places API (New)**, and create an API key.
2. Restrict the key to **Places API (New)**. If your server has a fixed IP address, also restrict the key to that IP.
3. Set a **daily quota** on the API as a spending cap.
4. Put the key in `backend/config/application.yml` under `app.address-search.google-api-key` (see the example file),
   or set `GOOGLE_PLACES_API_KEY`. Restart the backend.

Check Google's current pricing for Places API (New) first. One address search (all the typing plus the final pick)
is billed as one Google session.

Either way:
- Lookups go through this server; any key stays on the server.
- The server waits for a pause in typing and limits lookups per visitor.
- Only the typed address leaves the server, never names or ID numbers. The privacy notice names whichever service is
  in use.

### Where the data lives

With the default settings, **everything is stored in one file**: `backend/data/astute.mv.db`. That includes
applications, messages, replies and admin accounts. Nothing else needs to be installed.

- **Back it up** by copying that file somewhere safe while the backend is stopped.
- It is **not** uploaded to GitHub, because it contains personal information.
- It can't be opened in Excel. Use **Applications → Export to Excel** in the dashboard instead.

---

## Deploying to production

The React build is written into Spring Boot's static folder, so **one jar serves the whole site**:

```powershell
cd frontend
npm run build                 # set VITE_SITE_URL in frontend/.env.production to your domain first
cd ..\backend
.\mvnw.cmd -B package
java -jar target\astute-funerals-0.0.1-SNAPSHOT.jar
```

Production checklist:

- [ ] Serve the site over **HTTPS** (Nginx, Caddy or your host's HTTPS) and set `COOKIE_SECURE=true`.
- [ ] Set `SITE_URL` and `VITE_SITE_URL` to the real domain.
- [ ] Set up **regular backups** of the database.
- [ ] Fill in email settings if you want replies sent from the server.
- [ ] Fill in `fspNumber` in [`frontend/src/config/site.ts`](frontend/src/config/site.ts). The "Authorised Financial
      Services Provider" line in the footer and on printed applications stays hidden until you do.
- [ ] Submit `https://your-domain/sitemap.xml` in Google Search Console.

### Using Supabase (PostgreSQL)

Turn on the `supabase` profile and use the **Session pooler** connection details from your Supabase project
(**Connect** button in the dashboard):

```
SPRING_PROFILES_ACTIVE=supabase
DB_URL=jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require
DB_USERNAME=postgres.<your-project-ref>
DB_PASSWORD=<your database password>
```

The profile ([application-supabase.yml](backend/src/main/resources/application-supabase.yml)) keeps a small connection
pool and stores all tables in their own `astute` schema. **Do not move them to `public`:** Supabase publishes the
`public` schema through its REST API, which would expose applicants' personal information. Use the session pooler
(port 5432), not the transaction pooler (port 6543).

### Deploying on Render and Supabase

This is how the live site runs. The repository has a [`Dockerfile`](Dockerfile) and a Render Blueprint
([`render.yaml`](render.yaml)) that create one web service serving the website, the admin dashboard and the API.

1. **Supabase:** create a project. Under **Connect → Session pooler**, note the host, the user
   (`postgres.<project-ref>`) and your database password.
2. **Render:** **New → Blueprint**, pick this repository, then fill in:

   | Setting | Value |
   |---|---|
   | `DB_URL` | `jdbc:postgresql://aws-0-<region>.pooler.supabase.com:5432/postgres?sslmode=require` |
   | `DB_USERNAME` | `postgres.<project-ref>` |
   | `DB_PASSWORD` | the Supabase database password |
   | `ADMIN_PASSWORD` | password for the first `admin` login (change it at first sign-in) |
   | `SITE_URL`, `VITE_SITE_URL` | the public address, e.g. `https://astute-funerals.onrender.com` |

   `SPRING_PROFILES_ACTIVE=supabase` and `COOKIE_SECURE=true` are already set by the Blueprint.
3. Wait for **Live**, sign in at `/admin` and add your team under **Users**.

Things that commonly go wrong:

- **"The connection attempt failed" (SQLState 08001):** `DB_URL` uses the *Direct connection* host
  (`db.<ref>.supabase.co`). That host is IPv6-only and Render cannot reach it. Use the **Session pooler** host.
- `DB_URL` must start with `jdbc:postgresql://` and must not contain the username or password: those go in
  `DB_USERNAME` and `DB_PASSWORD`.
- **"Tenant or user not found":** the username is missing the `.<project-ref>` part, or the `aws-0`/`aws-1` host does
  not match the one Supabase shows.

Optional, in Render → **Environment**: email alerts (`SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`,
`SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `MAIL_FROM`, `MAIL_ALERTS_TO`) and a custom domain
(**Settings → Custom Domains**, then update `SITE_URL` and `VITE_SITE_URL`). Upgrade Supabase to Pro for daily backups
before real client data comes in. More detail: [docs/deployment.md](docs/deployment.md).

---

## Admin guide

The full staff guide is in [docs/user-guide.md](docs/user-guide.md). The essentials:

### Roles

| Role | Can do |
|---|---|
| **Admin** | Review and approve applications, capture applicants, read and reply to messages, edit own details and password |
| **Super admin** | Everything an admin can do, plus **Users**: add people, change roles, reset passwords, deactivate and delete accounts |

- The first account is a super admin.
- There must always be at least one active super admin.
- Nobody can demote, deactivate or delete themselves.

### Adding a team member

1. **Users → + Add user.** Enter their name, a username and their role.
2. The system creates a **temporary password** and shows it **once**, with a button to copy the sign-in details. Give
   them to the person in person or by phone.
3. When they first sign in, they must choose their **own** password before they can use anything else.

**Reset password** works the same way: a new temporary password is shown once, and the old one stops working at once.

### Password rules

At least **10 characters** with an **uppercase letter**, a **lowercase letter**, a **number** and a **special
character** (e.g. `! @ # ?`). The rules are checked on the server, and a live checklist shows progress while typing.

### Deactivating or deleting someone

- **Deactivate** signs the person out on their next click and blocks sign-in until you choose **Activate**. Their
  history is kept.
- **Delete** removes the account permanently. Replies and applications they handled keep their name.

### Replying to messages

Open **Messages**, pick a quick-reply template or write your own, then choose how to send it:

| Button | What happens |
|---|---|
| **Send email** *(when email is set up)* | The server emails the reply straight to the person's inbox. |
| **Email name@…** | Opens your own email program with the reply ready. Press send there. |
| **WhatsApp** | Opens WhatsApp with the reply ready. Press send there. |
| **Call** / **Log a phone call** | Phones the person, or records that you spoke to them. |

Every reply is saved under the message with the sender's name and time, so the team can see who answered.

---

## Security and privacy

- **Passwords:** BCrypt hashing, strong-password rules enforced on the server, and generated temporary passwords that
  must be replaced on first sign-in.
- **Sessions:** HttpOnly, `SameSite=Strict` cookie, a new session id on sign-in, and CSRF protection (cookie + header).
  Every admin request is re-checked, so deactivated users and role changes take effect immediately.
- **Abuse protection:** rate limits on sign-in and the public forms, plus honeypot spam traps.
- **Validation:** every form is fully validated on the server, including SA ID number check digits.
- **Headers:** Content Security Policy and other security headers.
- **Excel export:** ID and phone numbers are stored as text, so no digits or leading zeros are lost, and cells can
  never run as formulas.
- **Data minimisation:** banking details are deliberately **not** collected online. Consultants complete the debit or
  stop order mandate by phone, in line with POPIA.
- **Secrets stay local:** the database file and `backend/config/application.yml` are ignored by git.

---

## API reference

See [docs/api.md](docs/api.md) for every endpoint, request bodies, and the error format. In short: public
`/api/meta`, `/api/applications`, `/api/contact` and `/api/address/*`; everything under `/api/admin/` needs a signed-in
session, and `/api/admin/users` needs a super admin. Changes need the CSRF token (`XSRF-TOKEN` cookie echoed as
`X-XSRF-TOKEN`).

---

## Testing

```powershell
cd backend;  .\mvnw.cmd test        # unit and integration tests
cd frontend; npm run typecheck      # TypeScript
```

The backend suite covers:
- application validation, including SA ID numbers;
- the Excel export (exact IDs and phone numbers, no formulas);
- the overview filters;
- password rules;
- the full temporary-password flow (add user → forced change → deactivate → delete);
- email replies, using a stand-in mail server;
- email alerts for call-back requests and online applications (and that ID numbers stay out of them, and that a slow
  mail server never keeps the visitor waiting);
- address suggestions: Google against a stand-in that answers like Google (requests, session tokens, filling in the
  form), and the free service against real answers for township addresses (kept house numbers, no ward or council
  names).

---

## Where to change things

| What | File |
|---|---|
| Plans, prices, cover amounts, dependant limits | [`backend/src/main/resources/application.yml`](backend/src/main/resources/application.yml) → `app.plans` |
| Phone numbers, email, address, hours, FSP number | [`frontend/src/config/site.ts`](frontend/src/config/site.ts) and the structured data in [`frontend/index.html`](frontend/index.html) |
| Page text | [`frontend/src/pages/`](frontend/src/pages/) |
| Privacy notice (have it reviewed; update it if the forms change) | [`frontend/src/pages/Privacy.tsx`](frontend/src/pages/Privacy.tsx) |
| Beneficiary relationship choices (the list before "Other") | [`ApplicationForm.tsx`](frontend/src/components/ApplicationForm.tsx) → `BENEFICIARY_RELATIONSHIPS` |
| Colours and fonts | [`frontend/src/styles/styles.css`](frontend/src/styles/styles.css) (tokens at the top); dashboard in `admin.css` |
| Icons | [`frontend/src/components/Icon.tsx`](frontend/src/components/Icon.tsx) |
| Logo and images | [`frontend/public/img/`](frontend/public/img/): `logo.png` (bright gold, for black backgrounds), `logo-deep.png` (deep gold, for white backgrounds and printouts), `emblem.png` (the mark in the header and admin sidebar). Replacements need a **solid** transparent background; a logo cut out of black by brightness turns pale and see-through on white. |
| Form rules | [`ApplicationValidator.java`](backend/src/main/java/za/co/astutefunerals/applications/ApplicationValidator.java) (server) and [`validation.ts`](frontend/src/lib/validation.ts) (instant feedback) |
| Password rules | [`PasswordPolicy.java`](backend/src/main/java/za/co/astutefunerals/admin/PasswordPolicy.java) and [`passwordRules.ts`](frontend/src/lib/passwordRules.ts) (keep the two in step) |

---

<p align="center"><em>Astute Funerals — Class in Dignity</em></p>
